import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { validateMovement } from '../src/lib/repository.mjs';
import { balanceTimeline, movementDateError } from '../src/lib/movement-dates.mjs';
import { assertCreditTimeline } from '../src/lib/credit.mjs';
import { assertReservationTimeline } from '../src/lib/piggybank-policy.mjs';

const today = '2026-12-31';
const tomorrow = '2027-01-01';
const later = '2027-01-02';
const accounts = [{ id: 'cash', opening_balance: '100.00' }, { id: 'bank' }];
const purchase = { account_id: 'cash', occurred_on: tomorrow, amount: '30.01', kind: 'expense' };
const deposit = { ...purchase, occurred_on: later, amount: '20.00', kind: 'income' };
const transfer = { ...purchase, kind: 'transfer', destination_id: 'bank', amount: '10.00' };

test('cada tipo futuro exige confirmar exactamente su fecha y conserva las validaciones', () => {
  for (const kind of ['expense', 'income', 'transfer']) {
    const occurred_on = '2096-02-29';
    const input = { kind, occurred_on, account_id: randomUUID(), request_id: randomUUID(),
      amount: '10.01', description: 'QA', ...(kind === 'transfer' ? { destination_id: randomUUID() } : { category_id: randomUUID() }) };
    for (const confirm_future of [undefined, true, 'on', '2096-02-28']) {
      assert.throws(() => validateMovement({ ...input, confirm_future }), /Confirma/);
    }
    assert.equal(validateMovement({ ...input, confirm_future: occurred_on }).occurred_on, occurred_on);
  }
  assert.match(movementDateError('2027-02-29', '2027-02-29', today), /no existe/);
  assert.match(movementDateError(today, today, today), /ya no es futura/);
  assert.equal(movementDateError(today, null, today), '');
});

test('se suman ambos lados de la transferencia en la misma fecha, con ajustes y sin adelantar ingresos', () => {
  const adjustments = [{ account_id: 'cash', previous_balance: '100.00', new_balance: '101.00' }];
  const ledger = [deposit, purchase, transfer];
  const timeline = [...balanceTimeline(ledger, accounts, adjustments, today)];
  assert.deepEqual(timeline, [
    { date: today, balances: { cash: '101.00', bank: '0.00' } },
    { date: tomorrow, balances: { cash: '60.99', bank: '10.00' } },
    { date: later, balances: { cash: '80.99', bank: '10.00' } },
  ]);
  assert.deepEqual([...balanceTimeline(ledger, accounts, adjustments, tomorrow)], timeline.slice(1));
  assert.throws(() => assertReservationTimeline(ledger, accounts, adjustments, [{ account_id: 'cash', amount: '61.00' }], today), /01\/01\/2027/);
});

test('los pagos posteriores no cubren un exceso de crédito anterior ni las compras futuras una deuda de hoy', () => {
  const cards = [{ id: 'card', account_type: 'credit', credit_limit: '30.00' }];
  const charge = { ...purchase, account_id: 'card' };
  const payment = { ...transfer, destination_id: 'card', occurred_on: later };
  assert.throws(() => assertCreditTimeline([charge, payment], cards, today), /línea/);
  assert.throws(() => assertCreditTimeline([charge, { ...payment, occurred_on: today }], cards, today), /deuda/);
  assert.doesNotThrow(() => assertCreditTimeline([{ ...charge, amount: '30.00' }, payment], cards, today));
});
