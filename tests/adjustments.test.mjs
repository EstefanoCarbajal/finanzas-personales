import test from 'node:test';
import assert from 'node:assert/strict';
import { adjustmentCents, totals } from '../src/lib/money.mjs';
import { prepareAdjustment } from '../src/lib/adjustment-policy.mjs';

const adjust = (balance, reserved = '0.00', reason = '') =>
  prepareAdjustment('10.00', reserved, { balance, expectedBalance: '10.00', reason });

test('Ajustes exactos, saldo cero y sobregiro sin reservas', () => {
  assert.deepEqual(adjust('9,99', '9.99', '  Recuento  '), { previous_balance: '10.00', new_balance: '9.99', reason: 'Recuento' });
  assert.equal(adjust('0').new_balance, '0.00');
  assert.equal(adjust('-0.01').new_balance, '-0.01');
  assert.equal(adjust('8').reason, null);
  assert.equal(adjustmentCents('1000000000000000.01', '-0.01'), -100000000000000002n);
});

test('No admite saldos obsoletos, sin cambio, inválidos o menores que la reserva', () => {
  for (const value of ['10', '10,00', '', '-', '1e5', '0.123', '100000000000', '1,2.3', null, 0]) assert.throws(() => adjust(value));
  assert.throws(() => adjust('9.99', '10.00'), /alcancías/);
  assert.throws(() => adjust('11', '0.00', 'x'.repeat(181)), /motivo/);
  assert.throws(() => prepareAdjustment('10.00', '0.00', { expectedBalance: '9.00' }), /cambió/);
});

test('Las diferencias se acumulan por cuenta sin alterar ingresos, gastos, transferencias ni deuda', () => {
  const accounts = [{ id: 'a', opening_balance: '10.00' }, { id: 'b' }, { id: 'c', currency: 'USD' },
    { id: 'card', account_type: 'credit', opening_debt: '17.00' }];
  const movements = [
    { kind: 'income', account_id: 'a', amount: '1.00' },
    { kind: 'expense', account_id: 'a', amount: '2.00' },
    { kind: 'transfer', account_id: 'a', destination_id: 'b', amount: '5.00' },
  ];
  const result = totals(movements, accounts, [
    { account_id: 'a', ...adjust('7.50') },
    { account_id: 'a', previous_balance: '8.50', new_balance: '9.01' },
    { account_id: 'c', previous_balance: '0.00', new_balance: '7.54' },
  ]);
  assert.deepEqual(result.accounts, { a: '2.01', b: '5.00', c: '7.54', card: '-17.00' });
  assert.deepEqual(result.byCurrency.PEN, { cash: '7.01', debt: '17.00', net: '-9.99' });
  assert.equal(result.byCurrency.USD.cash, '7.54');
  assert.equal(result.income, '1.00');
  assert.equal(result.expense, '2.00');
});
