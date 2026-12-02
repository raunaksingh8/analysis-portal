/**
 * Frontend-only access gate for internal prototype use.
 * Note: Static credentials in client-side JS are not secure authentication.
 */

export const STATIC_CREDENTIALS = {
  username: 'ICCC',
  password: 'ICCC@123@456@789',
};

const SESSION_STORAGE_KEY = 'iccc_portal_session_auth';

/**
 * Validate login form inputs against exact static credentials.
 * Returns { valid: boolean, fieldErrors: { username?: string, password?: string }, formError?: string }.
 */
export function validateLoginCredentials(username, password) {
  const rawUsername = typeof username === 'string' ? username : '';
  const rawPassword = typeof password === 'string' ? password : '';

  const fieldErrors = {};
  if (!rawUsername.trim()) {
    fieldErrors.username = 'Username is required.';
  }
  if (!rawPassword) {
    fieldErrors.password = 'Password is required.';
  }

  if (fieldErrors.username || fieldErrors.password) {
    return {
      valid: false,
      fieldErrors,
      formError: '',
    };
  }

  if (
    rawUsername === STATIC_CREDENTIALS.username &&
    rawPassword === STATIC_CREDENTIALS.password
  ) {
    return {
      valid: true,
      fieldErrors: {},
      formError: '',
    };
  }

  return {
    valid: false,
    fieldErrors: {},
    formError: 'Invalid username or password. Please try again.',
  };
}

export function getSessionAuthenticated() {
  try {
    return window.sessionStorage.getItem(SESSION_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSessionAuthenticated(authenticated) {
  try {
    if (authenticated) {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'true');
    } else {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}
