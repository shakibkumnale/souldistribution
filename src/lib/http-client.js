/**
 * Centralized HTTP/API client with:
 * - Request timeouts + merged AbortController signal support
 * - Offline fast-fail detection
 * - In-flight GET request deduplication
 * - Bounded exponential backoff + jitter retry ONLY for idempotent requests
 *   (GET/HEAD/OPTIONS or explicit `idempotent: true`). Non-idempotent mutations
 *   (POST/PUT/PATCH/DELETE) are NEVER auto-retried.
 * - Safe JSON parsing & optional response schema validator
 * - Standardized ApiError with user-friendly messages and zero secret leakage
 * - Expired-session / auth-error event emission (`sd:auth-expired`)
 */

import { isAbortError, reportError, scrubSensitiveText } from './error-reporter.js';

const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_BASE_DELAY_MS = 350;
const MAX_RETRY_DELAY_MS = 4_000;

const IDEMPOTENT_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const RETRYABLE_STATUSES = new Set([408, 429, 502, 503, 504]);

const inFlightRequests = new Map();

export class ApiError extends Error {
  constructor(message, opts = {}) {
    super(message || 'Request failed');
    this.name = 'ApiError';
    this.status = opts.status ?? null;
    this.code = opts.code || 'API_ERROR';
    this.isNetwork = Boolean(opts.isNetwork);
    this.isTimeout = Boolean(opts.isTimeout);
    this.isOffline = Boolean(opts.isOffline);
    this.isAuth = Boolean(opts.isAuth);
    this.isForbidden = Boolean(opts.isForbidden);
    this.isValidation = Boolean(opts.isValidation);
    this.isAborted = Boolean(opts.isAborted);
    this.isRetryable = Boolean(opts.isRetryable);
    this.userMessage = opts.userMessage || 'Unable to complete the request. Please try again.';
    this.details = opts.details ?? null;
    this.url = opts.url ? scrubSensitiveText(opts.url) : undefined;
    this.method = opts.method || undefined;
    if (opts.cause) {
      this.cause = opts.cause;
    }
  }
}

export function isOnline() {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export function safeJsonParse(rawText) {
  if (!rawText || !rawText.trim()) return { ok: true, data: null };
  try {
    return { ok: true, data: JSON.parse(rawText) };
  } catch (error) {
    return { ok: false, error };
  }
}

function defaultUserMessageForStatus(status, serverMessage) {
  if (serverMessage && typeof serverMessage === 'string' && serverMessage.length <= 160) {
    // Only surface clean non-stack server messages.
    if (!/\n|\bat\s+\w|mongodb|stack|syntaxerror|typeerror/i.test(serverMessage)) {
      return serverMessage;
    }
  }
  switch (status) {
    case 400:
    case 422:
      return 'Please check the information you entered and try again.';
    case 401:
      return 'Your session has expired. Please sign in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested item could not be found.';
    case 408:
      return 'The request timed out. Please try again.';
    case 409:
      return 'This action conflicts with the latest data. Refresh and try again.';
    case 429:
      return 'Too many requests right now. Please wait a moment and try again.';
    case 502:
    case 503:
    case 504:
      return 'The service is temporarily unavailable. Please try again shortly.';
    default:
      if (status >= 500) {
        return 'Our server ran into an issue. Please try again shortly.';
      }
      return 'Unable to complete the request. Please try again.';
  }
}

function parseRetryAfterMs(response) {
  try {
    const header = response?.headers?.get?.('retry-after');
    if (!header) return null;
    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds >= 0) {
      return Math.min(seconds * 1000, MAX_RETRY_DELAY_MS);
    }
    const dateMs = Date.parse(header);
    if (Number.isFinite(dateMs)) {
      return Math.max(0, Math.min(dateMs - Date.now(), MAX_RETRY_DELAY_MS));
    }
  } catch {
    // Ignore malformed Retry-After header.
  }
  return null;
}

function computeBackoffMs(attempt, baseDelayMs = DEFAULT_BASE_DELAY_MS, retryAfterMs = null) {
  if (retryAfterMs !== null) return retryAfterMs;
  const exp = Math.min(baseDelayMs * Math.pow(2, attempt), MAX_RETRY_DELAY_MS);
  const jitter = Math.floor(Math.random() * 120);
  return Math.min(exp + jitter, MAX_RETRY_DELAY_MS);
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ApiError('Request aborted', { code: 'ABORTED', isAborted: true }));
      return;
    }
    const timer = setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new ApiError('Request aborted', { code: 'ABORTED', isAborted: true }));
    };
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
  });
}

function createLinkedController(externalSignal, timeoutMs) {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  let timer = null;
  if (timeoutMs > 0 && Number.isFinite(timeoutMs)) {
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort(new Error('Request timeout'));
    }, timeoutMs);
  }

  const cleanup = () => {
    if (timer) clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  };

  return {
    signal: controller.signal,
    wasTimedOut: () => timedOut,
    cleanup,
  };
}

function dispatchAuthExpired(status, url) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent('sd:auth-expired', {
        detail: { status, url: scrubSensitiveText(url) },
      })
    );
  } catch {
    // Never break request flow if CustomEvent fails.
  }
}

function buildDedupeKey(method, url, headers) {
  const accept = headers?.Accept || headers?.accept || '';
  return `${method}:${url}:${accept}`;
}

/**
 * Perform a resilient JSON API request.
 *
 * @param {string} url
 * @param {Object} [options]
 * @param {string} [options.method='GET']
 * @param {Object} [options.headers]
 * @param {any} [options.body]
 * @param {number} [options.timeoutMs=15000]
 * @param {AbortSignal} [options.signal]
 * @param {boolean} [options.idempotent] - Explicit override for retry safety
 * @param {number} [options.retries] - Max retries (applied ONLY when idempotent)
 * @param {number} [options.baseDelayMs=350]
 * @param {boolean} [options.dedupe=true] - Dedupe concurrent identical GETs
 * @param {boolean} [options.emitAuthEvent=true]
 * @param {boolean} [options.reportErrors=true]
 * @param {boolean} [options.allowEmpty=true]
 * @param {(data: any) => boolean|{ok:boolean,message?:string}} [options.validate]
 * @param {typeof fetch} [options.fetchImpl] - Dependency injection for testing
 */
export async function requestJson(url, options = {}) {
  const {
    method: rawMethod = 'GET',
    headers: rawHeaders,
    body,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal: externalSignal,
    idempotent,
    retries,
    baseDelayMs = DEFAULT_BASE_DELAY_MS,
    dedupe = true,
    emitAuthEvent = true,
    reportErrors = true,
    allowEmpty = true,
    validate,
    fetchImpl = typeof fetch === 'function' ? fetch : null,
    ...restFetchOptions
  } = options;

  const method = String(rawMethod || 'GET').toUpperCase();
  const isSafeToRetry = typeof idempotent === 'boolean' ? idempotent : IDEMPOTENT_METHODS.has(method);
  const maxRetries = isSafeToRetry
    ? Math.max(0, Math.min(typeof retries === 'number' ? retries : DEFAULT_MAX_RETRIES, 4))
    : 0;

  if (!fetchImpl) {
    throw new ApiError('Fetch API unavailable in this environment', {
      code: 'FETCH_UNAVAILABLE',
      url,
      method,
    });
  }

  if (!isOnline()) {
    const offlineError = new ApiError('Device is offline', {
      code: 'OFFLINE',
      isNetwork: true,
      isOffline: true,
      isRetryable: false,
      userMessage: 'You appear to be offline. Check your connection and try again.',
      url,
      method,
    });
    if (reportErrors) {
      reportError(offlineError, { source: 'http-client', meta: { method, url } });
    }
    throw offlineError;
  }

  const headers = {
    Accept: 'application/json',
    ...(body !== undefined && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
    ...(rawHeaders || {}),
  };

  // Dedupe concurrent identical GET/HEAD requests unless caller passed a custom abort signal.
  const canDedupe = dedupe && IDEMPOTENT_METHODS.has(method) && !externalSignal;
  const dedupeKey = canDedupe ? buildDedupeKey(method, url, headers) : null;
  if (dedupeKey && inFlightRequests.has(dedupeKey)) {
    return inFlightRequests.get(dedupeKey);
  }

  const run = async () => {
    let attempt = 0;

    while (true) {
      const linked = createLinkedController(externalSignal, timeoutMs);
      try {
        const response = await fetchImpl(url, {
          ...restFetchOptions,
          method,
          headers,
          body,
          signal: linked.signal,
        });

        const status = response.status;

        if (!response.ok) {
          let rawErrorText = '';
          try {
            rawErrorText = await response.text();
          } catch {
            // Response stream unreadable; fall back to status text.
          }

          const parsedErr = safeJsonParse(rawErrorText);
          const payloadErr = parsedErr.ok && parsedErr.data && typeof parsedErr.data === 'object'
            ? parsedErr.data
            : null;
          const serverMessage =
            payloadErr?.error?.message ||
            (typeof payloadErr?.error === 'string' ? payloadErr.error : null) ||
            payloadErr?.message ||
            null;

          const retryable = isSafeToRetry && RETRYABLE_STATUSES.has(status) && attempt < maxRetries;
          if (retryable) {
            const retryAfterMs = parseRetryAfterMs(response);
            const delayMs = computeBackoffMs(attempt, baseDelayMs, retryAfterMs);
            attempt += 1;
            linked.cleanup();
            await sleep(delayMs, externalSignal);
            continue;
          }

          const isAuth = status === 401;
          const isForbidden = status === 403;
          const isValidation = status === 400 || status === 422;

          if (isAuth && emitAuthEvent) {
            dispatchAuthExpired(status, url);
          }

          const apiError = new ApiError(
            serverMessage || `API request failed (${status})`,
            {
              status,
              code: isAuth
                ? 'UNAUTHORIZED'
                : isForbidden
                  ? 'FORBIDDEN'
                  : isValidation
                    ? 'VALIDATION_ERROR'
                    : status === 404
                      ? 'NOT_FOUND'
                      : status === 429
                        ? 'RATE_LIMITED'
                        : status >= 500
                          ? 'SERVER_ERROR'
                          : 'HTTP_ERROR',
              isAuth,
              isForbidden,
              isValidation,
              isRetryable: RETRYABLE_STATUSES.has(status),
              userMessage: defaultUserMessageForStatus(status, serverMessage),
              details: payloadErr?.details || null,
              url,
              method,
            }
          );

          if (reportErrors && !isAuth) {
            reportError(apiError, {
              source: 'http-client',
              meta: { method, url, status, code: apiError.code },
            });
          }
          throw apiError;
        }

        // 204 No Content
        if (status === 204) {
          return allowEmpty ? null : {};
        }

        const rawText = await response.text();
        if (!rawText || !rawText.trim()) {
          if (allowEmpty) return null;
          throw new ApiError('Server returned an empty response', {
            status,
            code: 'EMPTY_RESPONSE',
            userMessage: 'The server returned an unexpected empty response.',
            url,
            method,
          });
        }

        const parsed = safeJsonParse(rawText);
        if (!parsed.ok) {
          const parseErr = new ApiError('Invalid JSON response from server', {
            status,
            code: 'INVALID_JSON',
            userMessage: 'Received an unexpected response from the server. Please try again.',
            url,
            method,
            cause: parsed.error,
          });
          if (reportErrors) {
            reportError(parseErr, { source: 'http-client', meta: { method, url, status } });
          }
          throw parseErr;
        }

        const data = parsed.data;

        if (typeof validate === 'function') {
          const result = validate(data);
          const valid = typeof result === 'boolean' ? result : Boolean(result?.ok);
          if (!valid) {
            const validationErr = new ApiError(
              (typeof result === 'object' && result?.message) || 'Unexpected response format',
              {
                status,
                code: 'INVALID_PAYLOAD',
                isValidation: true,
                userMessage: 'The server sent incomplete data. Please refresh and try again.',
                url,
                method,
              }
            );
            if (reportErrors) {
              reportError(validationErr, { source: 'http-client', meta: { method, url, status } });
            }
            throw validationErr;
          }
        }

        return data;
      } catch (error) {
        if (error instanceof ApiError) {
          throw error;
        }

        // Explicit timeout via linked controller.
        if (linked.wasTimedOut()) {
          if (isSafeToRetry && attempt < maxRetries) {
            const delayMs = computeBackoffMs(attempt, baseDelayMs);
            attempt += 1;
            linked.cleanup();
            await sleep(delayMs, externalSignal);
            continue;
          }
          const timeoutErr = new ApiError(`Request timed out after ${timeoutMs}ms`, {
            code: 'TIMEOUT',
            isTimeout: true,
            isNetwork: true,
            isRetryable: isSafeToRetry,
            userMessage: 'The request took too long to respond. Please try again.',
            url,
            method,
            cause: error,
          });
          if (reportErrors) {
            reportError(timeoutErr, { source: 'http-client', meta: { method, url, timeoutMs } });
          }
          throw timeoutErr;
        }

        // Intentional caller abort (e.g. route navigation / unmount).
        if (externalSignal?.aborted || isAbortError(error)) {
          throw new ApiError('Request aborted', {
            code: 'ABORTED',
            isAborted: true,
            isRetryable: false,
            userMessage: '',
            url,
            method,
            cause: error,
          });
        }

        // Network failure / DNS / connection reset.
        if (isSafeToRetry && isOnline() && attempt < maxRetries) {
          const delayMs = computeBackoffMs(attempt, baseDelayMs);
          attempt += 1;
          linked.cleanup();
          await sleep(delayMs, externalSignal);
          continue;
        }

        const offline = !isOnline();
        const networkErr = new ApiError(error?.message || 'Network error', {
          code: offline ? 'OFFLINE' : 'NETWORK_ERROR',
          isNetwork: true,
          isOffline: offline,
          isRetryable: !offline && isSafeToRetry,
          userMessage: offline
            ? 'You appear to be offline. Check your connection and try again.'
            : 'Unable to reach the server. Check your connection and try again.',
          url,
          method,
          cause: error,
        });
        if (reportErrors) {
          reportError(networkErr, { source: 'http-client', meta: { method, url, offline } });
        }
        throw networkErr;
      } finally {
        linked.cleanup();
      }
    }
  };

  const promise = run().finally(() => {
    if (dedupeKey) {
      inFlightRequests.delete(dedupeKey);
    }
  });

  if (dedupeKey) {
    inFlightRequests.set(dedupeKey, promise);
  }

  return promise;
}

export function __getInFlightCountForTests() {
  return inFlightRequests.size;
}

export function __clearInFlightForTests() {
  inFlightRequests.clear();
}
