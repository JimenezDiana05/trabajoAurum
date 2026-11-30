import { authRoleFromId } from './auth.guard';

describe('authRoleFromId', () => {
  it('maps role id 1 to administrator and role id 2 to customer', () => {
    expect(authRoleFromId(1)).toBe('Administrador');
    expect(authRoleFromId(2)).toBe('Cliente');
  });

  it('rejects unknown role ids', () => {
    expect(authRoleFromId(3)).toBeNull();
  });
});
