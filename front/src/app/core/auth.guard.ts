import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const AUTH_ROLE_STORAGE_KEY = 'aurum-user-role';

export type AuthRole = 'Administrador' | 'Cliente';

export function authRoleFromId(id: unknown): AuthRole | null {
  if (id === 1) return 'Administrador';
  if (id === 2) return 'Cliente';
  return null;
}

export function authRoleFromResponse(response: {
  id_rol: unknown;
  tipo_rol: unknown;
}): AuthRole | null {
  return normalizeAuthRole(response.tipo_rol) ?? authRoleFromId(response.id_rol);
}

export function normalizeAuthRole(role: unknown): AuthRole | null {
  if (typeof role !== 'string') return null;

  const normalized = role.trim().toLocaleLowerCase('es');
  if (normalized === 'administrador') return 'Administrador';
  if (normalized === 'cliente') return 'Cliente';
  return null;
}

export function storedAuthRole(): AuthRole | null {
  if (typeof window === 'undefined') return null;

  try {
    return normalizeAuthRole(
      localStorage.getItem(AUTH_ROLE_STORAGE_KEY) ??
      sessionStorage.getItem(AUTH_ROLE_STORAGE_KEY)
    );
  } catch (error) {
    console.error('No se pudo leer el rol de la sesión.', error);
    return null;
  }
}

export const adminGuard: CanActivateFn = () => {
  if (storedAuthRole() === 'Administrador') return true;
  return inject(Router).createUrlTree(['/login']);
};

export const customerGuard: CanActivateFn = () => {
  const role = storedAuthRole();
  if (role === 'Cliente') return true;
  return inject(Router).createUrlTree([role === 'Administrador' ? '/inicio' : '/login']);
};
