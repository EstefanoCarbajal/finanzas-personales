import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import nextEnv from '@next/env';
import { createDatabasePool } from '../src/lib/database.mjs';
import { renameAccount, deleteAccount } from '../src/lib/accounts.mjs';
import { adjustBalance } from '../src/lib/adjustments.mjs';
import { createPiggybank } from '../src/lib/piggybanks.mjs';
import { readDashboard, saveMovement, todayLima } from '../src/lib/repository.mjs';

nextEnv.loadEnvConfig(process.cwd());
if (process.env.DB_NAME !== 'u519053982_finanzas_test' || process.env.TEST_DB_NAME !== process.env.DB_NAME || process.env.DB_SSL !== 'true') throw new Error('Usar únicamente la base exclusiva de pruebas con TLS.');

test('MySQL: ajustes aislados, simultáneos y protegidos por las reservas', async () => {
  const pool = createDatabasePool();
  const [user, other, account, card, usd, category] = Array.from({ length: 6 }, () => randomUUID());
  const input = (expectedBalance, balance, accountId = account) => ({ accountId, expectedBalance, balance, reason: ' Recuento ', requestId: randomUUID() });
  try {
    for (const id of [user, other]) await pool.execute('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [id, `adjust-${id}@example.invalid`, 'not-a-login-hash']);
    for (const id of [account, card, usd]) await pool.execute(`INSERT INTO accounts
      (id, user_id, name, currency, account_type, opening_balance, credit_limit) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, user, id, id === usd ? 'USD' : 'PEN', id === card ? 'credit' : 'asset', id === card ? '0.00' : '10.00', id === card ? '500.00' : null]);
    const first = input('10.00', '15,01');
    await assert.rejects(adjustBalance(pool, other, first), /disponible/);
    await assert.rejects(adjustBalance(pool, user, input('0.00', '1', card)), /disponible/);
    await adjustBalance(pool, user, first);
    await assert.rejects(adjustBalance(pool, user, first), /cambió/);
    await assert.rejects(adjustBalance(pool, user, { ...first, expectedBalance: '15.01', balance: '15.02' }), /ya se guardó/);
    await adjustBalance(pool, user, input('10.00', '0', usd));
    await assert.rejects(deleteAccount(pool, user, usd), /historial/);
    assert.deepEqual((await readDashboard(pool, other, true)).adjustments, []);
    await createPiggybank(pool, user, { id: randomUUID(), account_id: account, name: 'Reserva', amount: '12.00' });
    await assert.rejects(adjustBalance(pool, user, input('15.01', '11.99')), /alcancías/);
    const results = await Promise.allSettled(['13.01', '14.00'].map(value => adjustBalance(pool, user, input('15.01', value))));
    assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
    assert.match(results.find(r => r.status === 'rejected').reason.message, /cambió/);
    const data = await readDashboard(pool, user, true);
    assert.equal(data.adjustments.length, 3);
    assert.equal(data.adjustments[0].previous_balance, '15.01');
    assert.equal(data.adjustments[0].reason, 'Recuento');
    assert.match(data.adjustments[0].created_at, /T\d\d:\d\d:\d\dZ$/);
    assert.equal(data.totals.byCurrency.PEN.cash, data.adjustments[0].new_balance);
    assert.equal(data.totals.byCurrency.USD.cash, '0.00');
    assert.equal(data.totals.income, '0.00');
    assert.equal(data.totals.expense, '0.00');
    assert.equal(data.movements.length, 0);
    await pool.execute("INSERT INTO categories (id, user_id, name, kind) VALUES (?, ?, 'Prueba', 'expense')", [category, user]);
    const expense = amount => saveMovement(pool, user, { request_id: randomUUID(), kind: 'expense', account_id: account, category_id: category, amount, description: 'QA', occurred_on: todayLima() });
    await expense('1.00');
    await assert.rejects(expense('1.01'), /saldo libre/);
    const after = await readDashboard(pool, user);
    assert.equal(after.movements.length, 1);
    assert.equal(after.totals.expense, '1.00');
    await adjustBalance(pool, user, input(after.totals.accounts[account], '12.00'));
    await assert.rejects(expense('0.01'), /saldo libre/);
    assert.equal((await readDashboard(pool, user)).totals.accounts[account], '12.00');
  } finally {
    for (const table of ['account_piggybanks', 'piggybank_requests', 'account_balance_adjustments', 'movements', 'categories', 'accounts']) await pool.execute(`DELETE FROM ${table} WHERE user_id IN (?, ?)`, [user, other]);
    await pool.execute('DELETE FROM users WHERE id IN (?, ?)', [user, other]);
    await pool.end();
  }
});

test('MySQL: account rename/delete isolate owners and preserve all linked financial data', async () => {
  const pool = createDatabasePool();
  const users = [randomUUID(), randomUUID()];
  const ids = Array.from({ length: 6 }, () => randomUUID());
  const categoryId = randomUUID();
  try {
    for (const id of users) await pool.execute('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [id, `account-${id}@example.invalid`, 'not-a-login-hash']);
    for (const [index, id] of ids.entries()) await pool.execute('INSERT INTO accounts (id, user_id, name) VALUES (?, ?, ?)', [id, users[index === 5 ? 1 : 0], `Cuenta ${index}`]);
    await pool.execute('INSERT INTO categories (id, user_id, name, kind) VALUES (?, ?, ?, ?)', [categoryId, users[0], 'Categoría QA', 'expense']);
    for (const [from, to] of [[ids[0], ids[1]], [ids[1], ids[0]]]) await saveMovement(pool, users[0], { request_id: randomUUID(), kind: 'transfer', account_id: from, destination_id: to, amount: '1.00', description: 'Transferencia QA', occurred_on: todayLima() });
    await renameAccount(pool, users[0], ids[0], '  Cuenta renombrada  ');
    await renameAccount(pool, users[0], ids[0], 'Cuenta renombrada');
    await assert.rejects(renameAccount(pool, users[1], ids[0], 'Ajena'));
    await assert.rejects(deleteAccount(pool, users[1], ids[0]));
    await assert.rejects(renameAccount(pool, users[0], ids[0], 'Cuenta 1'));
    const data = await readDashboard(pool, users[0]);
    assert.equal(data.accounts.find(account => account.id === ids[0]).name, 'Cuenta renombrada');
    assert.equal(data.totals.accounts[ids[0]], '0.00');
    assert.equal(data.totals.balance, '0.00');
    for (const movement of data.movements) assert.equal(movement.account_id === ids[0] ? movement.account_name : movement.destination_name, 'Cuenta renombrada');
    await assert.rejects(deleteAccount(pool, users[0], ids[0]), /historial/);
    await assert.rejects(deleteAccount(pool, users[0], ids[1]), /historial/);
    await pool.execute('INSERT INTO goals (id, user_id, account_id, name, target_amount) VALUES (?, ?, ?, ?, ?)', [randomUUID(), users[0], ids[2], 'Meta QA', '10.00']);
    await assert.rejects(deleteAccount(pool, users[0], ids[2]), /historial/);
    await pool.execute('INSERT INTO scheduled_payments (id, user_id, account_id, category_id, description, amount, due_on) VALUES (?, ?, ?, ?, ?, ?, ?)', [randomUUID(), users[0], ids[3], categoryId, 'Pago QA', '1.00', todayLima()]);
    await assert.rejects(deleteAccount(pool, users[0], ids[3]), /historial/);
    await deleteAccount(pool, users[0], ids[4]);
    await assert.rejects(deleteAccount(pool, users[0], ids[4]));
    const after = await readDashboard(pool, users[0]);
    assert.equal(after.accounts.length, 4);
    assert.deepEqual(after.movements, data.movements);
    assert.equal((await readDashboard(pool, users[1])).accounts[0].name, 'Cuenta 5');
  } finally {
    for (const user of users) {
      for (const table of ['scheduled_payments', 'goals', 'movements', 'categories', 'accounts']) await pool.execute(`DELETE FROM ${table} WHERE user_id = ?`, [user]);
      await pool.execute('DELETE FROM users WHERE id = ?', [user]);
    }
    const [[remaining]] = await pool.execute('SELECT COUNT(*) AS total FROM users WHERE id IN (?, ?)', users);
    assert.equal(Number(remaining.total), 0);
    await pool.end();
  }
});
