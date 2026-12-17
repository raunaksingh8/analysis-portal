import { describe, it, expect, beforeEach } from 'vitest';
import {
  getAuthToken,
  getSessionUser,
  getSessionAuthenticated,
  setSessionAuth,
  clearSessionAuth,
} from '../auth.js';

describe('JWT session authentication storage', () => {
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

  it('starts unauthenticated when sessionStorage is empty', () => {
    expect(getSessionAuthenticated()).toBe(false);
    expect(getAuthToken()).toBe('');
    expect(getSessionUser()).toBeNull();
  });

  it('stores and retrieves JWT token and user profile in sessionStorage', () => {
    setSessionAuth('jwt-token-123', { id: 'u1', full_name: 'Test User' });
    expect(getSessionAuthenticated()).toBe(true);
    expect(getAuthToken()).toBe('jwt-token-123');
    expect(getSessionUser()).toEqual({ id: 'u1', full_name: 'Test User' });
  });

  it('clears JWT token and user profile on logout', () => {
    setSessionAuth('jwt-token-123', { id: 'u1' });
    clearSessionAuth();
    expect(getSessionAuthenticated()).toBe(false);
    expect(getAuthToken()).toBe('');
    expect(getSessionUser()).toBeNull();
  });
});
