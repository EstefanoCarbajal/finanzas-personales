import test from 'node:test';
import assert from 'node:assert/strict';
import { monthlyBudgets, budgetProgress } from '../src/lib/monthly-budgets.mjs';

test('presupuestos filtran el mes del límite y solo muestran sus gastos en soles dentro del corte', () => {
  const limit = { id: 'one', month_start: '2026-11-01', category_id: 'food', amount: '150.00' };
  const limits = [limit, { ...limit, id: 'two', category_id: 'fun' }, { ...limit, id: 'three', month_start: '2026-10-01' }];
  const first = { category_id: 'food', amount: '18.01', currency: 'PEN', kind: 'expense', occurred_on: '2026-10-25' };
  const last = { ...first, amount: '0.09', occurred_on: '2026-11-24' };
  const movements = [first, last, { ...first, currency: 'USD' }, { ...first, kind: 'income' },
    { ...first, kind: 'transfer' }, { ...first, category_id: 'other' },
    { ...first, occurred_on: '2026-10-24' }, { ...first, occurred_on: '2026-11-25' }];
  assert.deepEqual(monthlyBudgets(limits, movements, '2026-11', 25), [
    { ...limit, used: 1810n, movements: [first, last] },
    { ...limits[1], used: 0n, movements: [] },
  ]);
  assert.deepEqual(monthlyBudgets(limits, movements, '2026-12'), []);
});

test('el indicador respeta el 80%, el límite exacto y un exceso de un céntimo', () => {
  const progress = cents => budgetProgress('100.00', cents);
  assert.equal(progress(0n).label, '0%');
  assert.equal(progress(1n).label, '<1%');
  assert.equal(progress(7999n).status, 'normal');
  assert.equal(progress(8000n).status, 'near');
  assert.deepEqual(progress(10000n), { status: 'full', remaining: '0.00', label: '100%', progress: 100 });
  assert.deepEqual(progress(10001n), { status: 'over', remaining: '0.01', label: '>100%', progress: 100 });
  assert.equal(progress(15000n).label, '150%');
  assert.equal(budgetProgress('99999999999.99', 10000000000000n).remaining, '0.01');
});
