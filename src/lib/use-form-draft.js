'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_EXCLUDE_PATTERN = /(password|passwd|secret|token|apikey|api_key|credential|card|cvv)/i;

function getStorage(kind) {
  if (typeof window === 'undefined') return null;
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function sanitizeDraftObject(values, excludeKeys = []) {
  if (!values || typeof values !== 'object') return {};
  const excluded = new Set(excludeKeys);
  const safe = {};
  for (const key of Object.keys(values)) {
    if (excluded.has(key) || DEFAULT_EXCLUDE_PATTERN.test(key)) continue;
    const val = values[key];
    if (typeof val === 'function' || (typeof File !== 'undefined' && val instanceof File)) continue;
    safe[key] = val;
  }
  return safe;
}

export function readStoredDraft(storageKey, storageKind = 'session') {
  const storage = getStorage(storageKind);
  if (!storage || !storageKey) return null;
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.values) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeStoredDraft(storageKey, values, excludeKeys = [], storageKind = 'session') {
  const storage = getStorage(storageKind);
  if (!storage || !storageKey) return false;
  try {
    const payload = {
      values: sanitizeDraftObject(values, excludeKeys),
      savedAt: Date.now(),
    };
    storage.setItem(storageKey, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function removeStoredDraft(storageKey, storageKind = 'session') {
  const storage = getStorage(storageKind);
  if (!storage || !storageKey) return;
  try {
    storage.removeItem(storageKey);
  } catch {
    // Ignore storage removal errors.
  }
}

/**
 * Preserves unsaved form state across errors/reloads and prevents duplicate submissions.
 * Never persists sensitive fields matching password/secret/token/apiKey patterns.
 */
export function useFormDraft({
  key,
  values,
  onRestore,
  excludeKeys = [],
  storage = 'session',
  enabled = true,
  dirty = false,
  debounceMs = 250,
}) {
  const [restoredAt, setRestoredAt] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const didRestoreRef = useRef(false);
  const onRestoreRef = useRef(onRestore);
  onRestoreRef.current = onRestore;

  const storageKey = key ? `sd:draft:${key}` : '';
  const excludeKeySig = excludeKeys.join('|');

  // Restore once on mount if a draft exists.
  useEffect(() => {
    if (!enabled || !storageKey || didRestoreRef.current) return;
    didRestoreRef.current = true;
    const stored = readStoredDraft(storageKey, storage);
    if (stored && stored.values && Object.keys(stored.values).length > 0) {
      if (typeof onRestoreRef.current === 'function') {
        onRestoreRef.current(stored.values, stored.savedAt);
      }
      setRestoredAt(stored.savedAt || Date.now());
    }
  }, [enabled, storageKey, storage]);

  // Persist changes when dirty.
  useEffect(() => {
    if (!enabled || !storageKey || !dirty) return;
    const timer = setTimeout(() => {
      const list = excludeKeySig ? excludeKeySig.split('|') : [];
      writeStoredDraft(storageKey, values, list, storage);
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [enabled, storageKey, dirty, values, excludeKeySig, storage, debounceMs]);

  const clearDraft = useCallback(() => {
    if (storageKey) {
      removeStoredDraft(storageKey, storage);
    }
    setRestoredAt(null);
  }, [storageKey, storage]);

  const saveDraftNow = useCallback(
    (overrideValues) => {
      if (!enabled || !storageKey) return false;
      const list = excludeKeySig ? excludeKeySig.split('|') : [];
      return writeStoredDraft(storageKey, overrideValues ?? values, list, storage);
    },
    [enabled, storageKey, excludeKeySig, values, storage]
  );

  // Prevents accidental double-submit clicks while preserving draft on error.
  const guardSubmit = useCallback(async (asyncFn) => {
    if (submittingRef.current) return { skipped: true };
    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const result = await asyncFn();
      return { skipped: false, ok: true, result };
    } catch (error) {
      return { skipped: false, ok: false, error };
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, []);

  return {
    restoredAt,
    clearDraft,
    saveDraftNow,
    isSubmitting,
    guardSubmit,
  };
}
