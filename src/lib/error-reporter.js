/**
 * Centralized error classification, deduplication, scrubbing, and reporting.
 *
 * IMPORTANT:
 * - Never overrides or monkey-patches console.error / console.warn.
 * - Filters only verified harmless browser-extension and benign browser noise.
 * - Scrubs tokens, passwords, secrets, cookies, and emails before reporting.
 * - Emits full diagnostics in development; emits concise, non-sensitive
 *   structured payloads in production (and optionally forwards them to
 *   window.__SOUL_ERROR_REPORTER__ or NEXT_PUBLIC_ERROR_REPORTING_URL).
 */

const DEDUPE_WINDOW_MS = 10_000;
const MAX_STORED_KEYS = 200;
const MAX_REPORTS_PER_MINUTE = 25;

const seenErrors = new Map();
let reportTimestamps = [];

const IGNORED_EXTENSION_PROTOCOLS = [
  'chrome-extension://',
  'moz-extension://',
  'safari-extension://',
  'safari-web-extension://',
  'edge-extension://',
];

const IGNORED_BENIGN_MESSAGES = [
  'ResizeObserver loop limit exceeded',
  'ResizeObserver loop completed with undelivered notifications',
  'Script error.',
];

const CHUNK_ERROR_PATTERNS = [
  /ChunkLoadError/i,
  /Loading chunk [\w-]+ failed/i,
  /Loading CSS chunk [\w-]+ failed/i,
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /error loading dynamically imported module/i,
];

const SENSITIVE_KEY_PATTERN =
  /(password|passwd|secret|token|authorization|cookie|api[-_]?key|credential|session|mongodb_uri|dsn)/i;

const SECRET_VALUE_PATTERNS = [
  /Bearer\s+[A-Za-z0-9._\-+/=]+/gi,
  /Basic\s+[A-Za-z0-9._\-+/=]+/gi,
  /mongodb(\+srv)?:\/\/[^/\s]+/gi,
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
  /((?:token|secret|password|api_?key|access_?token)=)[^&\s]+/gi,
];

export function isDevEnvironment() {
  return process.env.NODE_ENV === 'development';
}

export function isChunkLoadError(error) {
  if (!error) return false;
  const name = typeof error === 'object' ? String(error.name || '') : '';
  const message =
    typeof error === 'string'
      ? error
      : typeof error === 'object'
        ? String(error.message || '')
        : '';
  const combined = `${name} ${message}`;
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(combined));
}

export function isAbortError(error) {
  if (!error) return false;
  if (typeof error === 'object') {
    if (error.isAborted === true) return true;
    if (error.name === 'AbortError') return true;
    if (error.code === 'ABORT_ERR' || error.code === 20) return true;
  }
  const msg = typeof error === 'string' ? error : String(error?.message || '');
  return /The operation was aborted|signal is aborted|aborted without reason/i.test(msg);
}

export function scrubSensitiveText(value) {
  if (value == null) return '';
  let text = String(value);
  for (let i = 0; i < SECRET_VALUE_PATTERNS.length; i += 1) {
    const pattern = SECRET_VALUE_PATTERNS[i];
    if (i === 4) {
      text = text.replace(pattern, '$1[REDACTED]');
    } else {
      text = text.replace(pattern, '[REDACTED]');
    }
  }
  return text.length > 500 ? `${text.slice(0, 500)}...` : text;
}

export function scrubContext(value, depth = 0) {
  if (depth > 3 || value == null) return value;
  if (typeof value === 'string') return scrubSensitiveText(value);
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => scrubContext(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).slice(0, 25)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = '[REDACTED]';
      } else {
        out[key] = scrubContext(value[key], depth + 1);
      }
    }
    return out;
  }
  return String(value);
}

/**
 * Returns true ONLY for verified non-actionable browser-extension errors
 * or known harmless layout observer notices. Never hides real app errors.
 */
export function isIgnorableNoise(error, context = {}) {
  const message =
    typeof error === 'string'
      ? error
      : String(error?.message || '');
  const stack = typeof error === 'object' ? String(error?.stack || '') : '';
  const filename = String(context?.filename || error?.filename || '');

  // Ignore intentional request cancellations.
  if (isAbortError(error)) return true;

  // Ignore errors originating strictly from browser extensions.
  const hasExtensionOrigin =
    IGNORED_EXTENSION_PROTOCOLS.some((proto) => filename.startsWith(proto)) ||
    (Boolean(stack) &&
      IGNORED_EXTENSION_PROTOCOLS.some((proto) => stack.includes(proto)) &&
      !stack.includes('/_next/') &&
      !stack.includes('/src/'));

  if (hasExtensionOrigin) return true;

  // Ignore verified benign browser messages (only exact / prefix match).
  const trimmed = message.trim();
  if (
    trimmed &&
    IGNORED_BENIGN_MESSAGES.some(
      (benign) => trimmed === benign || trimmed.startsWith(benign)
    )
  ) {
    // Only treat opaque "Script error." as benign when no filename/stack exists.
    if (trimmed === 'Script error.') {
      return !filename && !stack;
    }
    return true;
  }

  return false;
}

export function normalizeError(error) {
  if (error instanceof Error) {
    return {
      name: error.name || 'Error',
      message: error.message || 'Unexpected error',
      stack: error.stack || '',
      code: error.code ?? null,
      status: error.status ?? null,
      isApiError: error.name === 'ApiError',
    };
  }
  if (typeof error === 'string') {
    return {
      name: 'Error',
      message: error || 'Unexpected error',
      stack: '',
      code: null,
      status: null,
      isApiError: false,
    };
  }
  if (error && typeof error === 'object') {
    return {
      name: String(error.name || 'Error'),
      message: String(error.message || 'Unexpected error'),
      stack: typeof error.stack === 'string' ? error.stack : '',
      code: error.code ?? null,
      status: error.status ?? null,
      isApiError: error.name === 'ApiError',
    };
  }
  return {
    name: 'Error',
    message: 'Unexpected error',
    stack: '',
    code: null,
    status: null,
    isApiError: false,
  };
}

function buildDedupeKey(normalized, context = {}, level = 'error') {
  const source = context.source || 'app';
  const route =
    context.route ||
    (typeof window !== 'undefined' ? window.location.pathname : 'server');
  const shortMsg = scrubSensitiveText(normalized.message).slice(0, 140);
  return `${level}|${source}|${normalized.name}|${shortMsg}|${route}`;
}

function pruneMap(now) {
  if (seenErrors.size <= MAX_STORED_KEYS) return;
  for (const [key, entry] of seenErrors.entries()) {
    if (now - entry.lastSeen > DEDUPE_WINDOW_MS) {
      seenErrors.delete(key);
    }
  }
  while (seenErrors.size > MAX_STORED_KEYS) {
    const oldest = seenErrors.keys().next().value;
    if (oldest === undefined) break;
    seenErrors.delete(oldest);
  }
}

function shouldDedupe(key, now = Date.now(), windowMs = DEDUPE_WINDOW_MS) {
  pruneMap(now);
  const existing = seenErrors.get(key);
  if (existing && now - existing.lastSeen < windowMs) {
    existing.count += 1;
    existing.lastSeen = now;
    return { suppressed: true, count: existing.count };
  }
  seenErrors.set(key, { firstSeen: now, lastSeen: now, count: 1 });
  return { suppressed: false, count: 1 };
}

function allowRateLimit(now = Date.now()) {
  reportTimestamps = reportTimestamps.filter((ts) => now - ts < 60_000);
  if (reportTimestamps.length >= MAX_REPORTS_PER_MINUTE) {
    return false;
  }
  reportTimestamps.push(now);
  return true;
}

function forwardToMonitoring(payload) {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.__SOUL_ERROR_REPORTER__ === 'function') {
      window.__SOUL_ERROR_REPORTER__(payload);
      return;
    }
  } catch {
    // Monitoring hook must never throw into app flow.
  }

  const endpoint = process.env.NEXT_PUBLIC_ERROR_REPORTING_URL;
  if (!endpoint) return;
  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon(endpoint, blob);
    } else if (typeof fetch === 'function') {
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Silent fallback so telemetry never breaks UX.
  }
}

export function getUserFriendlyErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (typeof error === 'object' && typeof error.userMessage === 'string' && error.userMessage.trim()) {
    return error.userMessage;
  }
  if (isChunkLoadError(error)) {
    return 'A newer version of this page is available. Reload to continue smoothly.';
  }
  const msg = String(error?.message || '').toLowerCase();
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('load failed')) {
    return 'Connection interrupted. Check your network and try again.';
  }
  if (msg.includes('timeout')) {
    return 'The request took too long to respond. Please try again.';
  }
  return fallback;
}

export function reportError(error, context = {}) {
  if (isIgnorableNoise(error, context)) {
    return { reported: false, reason: 'filtered', payload: null };
  }

  const normalized = normalizeError(error);
  const level = context.level || 'error';
  const now = Date.now();
  const dedupeKey = context.dedupeKey || buildDedupeKey(normalized, context, level);
  const dedupe = shouldDedupe(dedupeKey, now, context.dedupeWindowMs || DEDUPE_WINDOW_MS);

  if (dedupe.suppressed) {
    return { reported: false, reason: 'deduped', count: dedupe.count, payload: null };
  }

  if (!allowRateLimit(now)) {
    return { reported: false, reason: 'rate_limited', payload: null };
  }

  const dev = isDevEnvironment();
  const route =
    context.route ||
    (typeof window !== 'undefined' ? window.location.pathname : 'server');

  const payload = {
    level,
    source: String(context.source || 'app'),
    boundary: context.boundary ? String(context.boundary) : undefined,
    name: normalized.name,
    message: scrubSensitiveText(normalized.message),
    code: normalized.code,
    status: normalized.status,
    isChunkError: isChunkLoadError(error),
    route,
    timestamp: new Date(now).toISOString(),
    meta: context.meta ? scrubContext(context.meta) : undefined,
    ...(dev
      ? {
          stack: normalized.stack,
          componentStack: context.componentStack || undefined,
        }
      : {}),
  };

  if (dev) {
    const label = `[SoulError:${payload.source}${payload.boundary ? `/${payload.boundary}` : ''}]`;
    // Uses console.error directly — never overrides global console methods.
    console.error(label, normalized.message, {
      error,
      route,
      ...(context.componentStack ? { componentStack: context.componentStack } : {}),
      ...(context.meta ? { meta: context.meta } : {}),
    });
  } else {
    // Production: structured, scrubbed single-line diagnostic (no stack traces or secrets).
    console.error(JSON.stringify(payload));
    forwardToMonitoring(payload);
  }

  return { reported: true, reason: 'ok', payload };
}

export function reportWarning(message, context = {}) {
  const normalized = { name: 'Warning', message: String(message || '') };
  if (isIgnorableNoise(normalized.message, context)) {
    return { reported: false, reason: 'filtered', payload: null };
  }

  const now = Date.now();
  const dedupeKey = context.dedupeKey || buildDedupeKey(normalized, context, 'warn');
  const dedupe = shouldDedupe(dedupeKey, now, context.dedupeWindowMs || DEDUPE_WINDOW_MS);
  if (dedupe.suppressed) {
    return { reported: false, reason: 'deduped', count: dedupe.count, payload: null };
  }
  if (!allowRateLimit(now)) {
    return { reported: false, reason: 'rate_limited', payload: null };
  }

  const dev = isDevEnvironment();
  const route =
    context.route ||
    (typeof window !== 'undefined' ? window.location.pathname : 'server');

  const payload = {
    level: 'warn',
    source: String(context.source || 'app'),
    message: scrubSensitiveText(normalized.message),
    route,
    timestamp: new Date(now).toISOString(),
    ...(context.meta ? { meta: scrubContext(context.meta) } : {}),
  };

  if (dev) {
    console.warn(`[SoulWarn:${payload.source}]`, payload.message, payload.meta || '');
  } else {
    forwardToMonitoring(payload);
  }

  return { reported: true, reason: 'ok', payload };
}

export function __resetErrorReporterForTests() {
  seenErrors.clear();
  reportTimestamps = [];
}
