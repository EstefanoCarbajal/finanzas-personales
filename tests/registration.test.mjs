import test from 'node:test';
import assert from 'node:assert/strict';
import { createManagedUser } from '../src/lib/user-management.mjs';

test('un usuario sin permisos de administrador no puede dar de alta a otro', async () => {
  const connection = {
    async beginTransaction() {},
    async execute(sql) {
      assert.match(sql, /^SELECT user_id FROM user_admins/);
      return [[]];
    },
    async rollback() {},
    release() {},
  };
  const pool = { async getConnection() { return connection; } };
  await assert.rejects(createManagedUser(pool, 'usuario', 'sesion', {
    email: 'test@example.invalid', password: 'clave-ficticia', confirmPassword: 'clave-ficticia', currentPassword: 'actual'
  }), /Solo el administrador/);
});
