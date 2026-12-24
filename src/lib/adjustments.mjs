import { todayLima } from './movement-dates.mjs';
import { AdjustmentError, prepareAdjustment } from './adjustment-policy.mjs';
import { totals } from './money.mjs';
import { accountAllocation, assertReservationTimeline } from './piggybank-policy.mjs';

// Only the account detail needs the reasons. Locking reads see adjustments
// committed before the current writer acquired the owner's lock.
export async function readAdjustments(db, userId, { history = false, lock = false } = {}) {
  const [rows] = await db.execute(`SELECT account_id, previous_balance, new_balance
    ${history ? ", request_id, reason, DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at" : ''}
    FROM account_balance_adjustments WHERE user_id = ?
    ${history ? 'ORDER BY id DESC' : ''} ${lock ? 'FOR UPDATE' : ''}`, [userId]);
  return rows;
}

export async function adjustBalance(pool, userId, input) {
  const uuid = value => typeof value === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
  if (!uuid(input?.accountId) || !uuid(input.requestId)) throw new AdjustmentError('Elige una cuenta válida.');
  const { accountId, requestId } = input;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [userId]);
    const [accounts] = await connection.execute("SELECT id, opening_balance FROM accounts WHERE user_id = ? AND id = ? AND account_type = 'asset' FOR UPDATE", [userId, accountId]);
    if (!accounts.length) throw new AdjustmentError('La cuenta no está disponible.');
    const [movements] = await connection.execute(`SELECT kind, account_id, destination_id, amount, occurred_on FROM movements
      WHERE user_id = ? AND (account_id = ? OR destination_id = ?) FOR UPDATE`, [userId, accountId, accountId]);
    const [banks] = await connection.execute('SELECT account_id, amount FROM account_piggybanks WHERE user_id = ? AND account_id = ? FOR UPDATE', [userId, accountId]);
    const adjustments = await readAdjustments(connection, userId, { lock: true });
    const today = todayLima();
    const current = totals(movements.filter(m => m.occurred_on <= today), accounts, adjustments).accounts[accountId];
    const { reserved } = accountAllocation(current, banks);
    const value = prepareAdjustment(current, reserved, input);
    assertReservationTimeline(movements, accounts, [...adjustments, { ...value, account_id: accountId }], banks, today);
    await connection.execute(`INSERT INTO account_balance_adjustments
      (user_id, account_id, request_id, previous_balance, new_balance, reason, created_at)
      VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(6))`, [userId, accountId, requestId, current, value.new_balance, value.reason]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') throw new AdjustmentError('Este ajuste ya se guardó. Actualiza la página para ver el historial.');
    throw error;
  } finally { connection.release(); }
}
