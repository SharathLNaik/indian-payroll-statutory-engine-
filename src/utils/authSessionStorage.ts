import { AuthSession } from '../types/auth';

export const AUTH_SESSION_STORAGE_KEY = 'payroll_auth_session_v2';
const LEGACY_AUTH_SESSION_KEY = 'payroll_auth_session';

/**
 * Load the active portal session from tab storage or remembered device storage.
 * Returns null on first visit so the login portal is always shown first.
 */
export function loadAuthSession(): AuthSession | null {
  if (typeof sessionStorage === 'undefined' || typeof localStorage === 'undefined') {
    return null;
  }
  try {
    const tabSaved = sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (tabSaved) {
      const parsed = JSON.parse(tabSaved);
      if (parsed && typeof parsed === 'object') return parsed as AuthSession;
    }
    const remembered = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (remembered) {
      const parsed = JSON.parse(remembered);
      if (parsed && typeof parsed === 'object') {
        sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, remembered);
        return parsed as AuthSession;
      }
    }
  } catch {
    // ignore storage or JSON parse failures
  }
  return null;
}

/** Check whether the active session is persisted across tabs via "Remember this device". */
export function isAuthSessionRemembered(): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    return Boolean(localStorage.getItem(AUTH_SESSION_STORAGE_KEY));
  } catch {
    return false;
  }
}

/** Persist authenticated session for the current tab, and optionally across device restarts. */
export function saveAuthSession(session: AuthSession, rememberDevice: boolean): void {
  if (typeof sessionStorage === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    const serialized = JSON.stringify(session);
    sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, serialized);
    if (rememberDevice) {
      localStorage.setItem(AUTH_SESSION_STORAGE_KEY, serialized);
    } else {
      localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    }
    localStorage.removeItem(LEGACY_AUTH_SESSION_KEY);
  } catch {
    // ignore storage quota failures
  }
}

/** Clear all stored login sessions on logout. */
export function clearAuthSession(): void {
  if (typeof sessionStorage === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    localStorage.removeItem(LEGACY_AUTH_SESSION_KEY);
  } catch {
    // ignore storage failures
  }
}
