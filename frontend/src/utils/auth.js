/**
 * Session-scoped JWT authentication storage for the ICCC Analysis Portal.
 */

const SESSION_STORAGE_KEY = 'iccc_portal_session_auth';
const TOKEN_STORAGE_KEY = 'iccc_portal_jwt';
const USER_STORAGE_KEY = 'iccc_portal_user';

export function getAuthToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function getSessionUser() {
  try {
    const raw = window.sessionStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getSessionAuthenticated() {
  try {
    return (
      window.sessionStorage.getItem(SESSION_STORAGE_KEY) === 'true' &&
      Boolean(getAuthToken())
    );
  } catch {
    return false;
  }
}

export function setSessionAuth(token, user = null) {
  try {
    if (token) {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'true');
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
      if (user) {
        window.sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      }
    } else {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      window.sessionStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function clearSessionAuth() {
  setSessionAuth(null, null);
}
