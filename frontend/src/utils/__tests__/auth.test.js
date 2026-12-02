import { describe, it, expect, beforeEach } from 'vitest';
import {
  STATIC_CREDENTIALS,
  validateLoginCredentials,
  getSessionAuthenticated,
  setSessionAuthenticated,
} from '../auth.js';

describe('Login authentication & session persistence', () => {
  beforeEach(() => {
    const store = {};
    globalThis.window = {
      sessionStorage: {
        getItem: (k) => (k in store ? store[k] : null),
        setItem: (k, v) => {
          store[k] = String(v);
        },
        removeItem: (k) => {
          delete store[k];
        },
      },
    };
  });

  it('accepts exact static credentials', () => {
    const res = validateLoginCredentials(
      STATIC_CREDENTIALS.username,
      STATIC_CREDENTIALS.password
    );
    expect(res.valid).toBe(true);
    expect(res.formError).toBe('');
    expect(res.fieldErrors).toEqual({});
  });

  it('rejects incorrect username or password (including case mismatch)', () => {
    const wrongUser = validateLoginCredentials('iccc', STATIC_CREDENTIALS.password);
    expect(wrongUser.valid).toBe(false);
    expect(wrongUser.formError).toBe('Invalid username or password. Please try again.');

    const wrongPass = validateLoginCredentials(STATIC_CREDENTIALS.username, 'wrong-pass');
    expect(wrongPass.valid).toBe(false);
    expect(wrongPass.formError).toBe('Invalid username or password. Please try again.');
  });

  it('validates empty fields cleanly', () => {
    const bothEmpty = validateLoginCredentials('', '');
    expect(bothEmpty.valid).toBe(false);
    expect(bothEmpty.fieldErrors.username).toBe('Username is required.');
    expect(bothEmpty.fieldErrors.password).toBe('Password is required.');

    const userMissing = validateLoginCredentials('   ', STATIC_CREDENTIALS.password);
    expect(userMissing.valid).toBe(false);
    expect(userMissing.fieldErrors.username).toBe('Username is required.');
    expect(userMissing.fieldErrors.password).toBeUndefined();

    const passMissing = validateLoginCredentials(STATIC_CREDENTIALS.username, '');
    expect(passMissing.valid).toBe(false);
    expect(passMissing.fieldErrors.password).toBe('Password is required.');
  });

  it('persists and clears session authentication state via sessionStorage', () => {
    expect(getSessionAuthenticated()).toBe(false);
    setSessionAuthenticated(true);
    expect(getSessionAuthenticated()).toBe(true);
    setSessionAuthenticated(false);
    expect(getSessionAuthenticated()).toBe(false);
  });
});
