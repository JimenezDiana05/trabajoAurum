import { afterEach } from 'vitest';
import {
  AUTH_ROLE_STORAGE_KEY,
  authRoleFromId,
  storedAuthRole
} from './auth.guard';

afterEach(() => {
  localStorage.removeItem(AUTH_ROLE_STORAGE_KEY);
});

describe('authRoleFromId', () => {
  it('maps role id 1 to administrator and role id 2 to customer', () => {
    expect(authRoleFromId(1)).toBe('Administrador');
    expect(authRoleFromId(2)).toBe('Cliente');
  });

  it('rejects unknown role ids', () => {
    expect(authRoleFromId(3)).toBeNull();
  });
});

describe('storedAuthRole', () => {
  it('reads the shared role from local storage', () => {
    localStorage.setItem(AUTH_ROLE_STORAGE_KEY, 'Cliente');

    expect(storedAuthRole()).toBe('Cliente');
  });

  it('returns no role after logout removes it', () => {
    localStorage.setItem(AUTH_ROLE_STORAGE_KEY, 'Administrador');
    localStorage.removeItem(AUTH_ROLE_STORAGE_KEY);

    expect(storedAuthRole()).toBeNull();
  });
});
