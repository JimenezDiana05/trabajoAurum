import { afterEach } from 'vitest';
import {
  AUTH_ROLE_STORAGE_KEY,
  authRoleFromId,
  authRoleFromResponse,
  storedAuthRole
} from './auth.guard';

afterEach(() => {
  sessionStorage.removeItem(AUTH_ROLE_STORAGE_KEY);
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

describe('authRoleFromResponse', () => {
  it('uses the role name returned by the backend when role ids are not the defaults', () => {
    expect(authRoleFromResponse({ id_rol: 7, tipo_rol: ' cliente ' })).toBe('Cliente');
    expect(authRoleFromResponse({ id_rol: 9, tipo_rol: 'ADMINISTRADOR' })).toBe('Administrador');
  });

  it('falls back to known role ids when the backend has no recognized role name', () => {
    expect(authRoleFromResponse({ id_rol: 1, tipo_rol: '' })).toBe('Administrador');
    expect(authRoleFromResponse({ id_rol: 3, tipo_rol: '' })).toBeNull();
  });
});

describe('storedAuthRole', () => {
  it('reads the shared role from local storage', () => {
    sessionStorage.setItem(AUTH_ROLE_STORAGE_KEY, 'Administrador');
    localStorage.setItem(AUTH_ROLE_STORAGE_KEY, 'Cliente');

    expect(storedAuthRole()).toBe('Cliente');
  });

  it('falls back to the current tab role for existing sessions', () => {
    sessionStorage.setItem(AUTH_ROLE_STORAGE_KEY, 'Cliente');

    expect(storedAuthRole()).toBe('Cliente');
  });

  it('returns no role after logout removes it', () => {
    sessionStorage.setItem(AUTH_ROLE_STORAGE_KEY, 'Administrador');
    sessionStorage.removeItem(AUTH_ROLE_STORAGE_KEY);

    expect(storedAuthRole()).toBeNull();
  });
});
