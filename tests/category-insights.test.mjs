import test from 'node:test';
import assert from 'node:assert/strict';
import { categoryInsights, categorySlices, categoryColorsFor, expenseCategoryColors, expenseGradient, previousMonth, ratioPercent, summaryCategories } from '../src/lib/category-insights.mjs';

test('gastos por categoría conservan precisión, mes y moneda', () => {
  const movement = (overrides = {}) => ({ kind: 'expense', currency: 'PEN', occurred_on: '2026-11-12', category_id: 'food', category_name: 'Comida', amount: '0.10', ...overrides });
  const result = categoryInsights([movement(), movement({ amount: '0.20' }), movement({ category_id: 'home', category_name: 'Casa', amount: '12.34' }), movement({ currency: 'USD', amount: '90.00' }), movement({ kind: 'transfer', amount: '80.00' }), movement({ kind: 'income', amount: '50.00' }), movement({ occurred_on: '2026-10-31', amount: '40.00' })], '2026-11', 'PEN');
  assert.equal(result.total, 1264n);
  assert.equal(result.count, 3);
  assert.deepEqual(result.groups.map(group => [group.name, group.amount]), [['Casa', 1234n], ['Comida', 30n]]);
  assert.equal(categoryInsights([movement({ currency: 'USD' })], '2026-11', 'PEN').total, 0n);
  assert.equal(previousMonth('2026-01'), '2025-12');
  assert.equal(ratioPercent(1n, 3n), 33.33);
  assert.equal(ratioPercent(0n, 0n), 0);
});

test('la identidad de color respeta el gasto, su icono automático y los registros antiguos por nombre', () => {
  const categories = [
    { id: 'comida', name: 'Alimentación', kind: 'expense', color: 'pink' },
    { id: 'viajes', name: 'Vacaciones', kind: 'expense', icon: 'travel' },
    { id: 'ingreso', name: 'Alimentación', kind: 'income', color: 'sand' },
  ];
  const colors = expenseCategoryColors(categories);
  assert.equal(colors.get('comida'), 'var(--category-chart-pink)');
  assert.equal(colors.get('name:Alimentación'), colors.get('comida'));
  assert.equal(colors.get('viajes'), 'var(--category-chart-blue)');
  assert.deepEqual(colors, expenseCategoryColors(categories.toReversed()));
});

test('el anillo distingue dos categorías del mismo color y conserva una categoría única completa', () => {
  const color = 'var(--category-leaf)';
  assert.equal(expenseGradient([{ color, share: 100 }]), `${color} 0% 100%`);
  const gradient = expenseGradient([{ color, share: 80 }, { color, share: 20 }]);
  assert.match(gradient, /var\(--theme-surface\) 79.75% 80%/);
  assert.ok(gradient.endsWith('100%'));
});

test('ingresos se agrupan con precisión por categoría, mes y moneda sin incluir gastos ni transferencias', () => {
  const movement = (overrides = {}) => ({ kind: 'income', currency: 'PEN', occurred_on: '2026-11-12', category_id: 'salary', category_name: 'Sueldo', amount: '0.10', ...overrides });
  const rows = [movement(), movement({ amount: '0.20' }), movement({ category_id: 'other', category_name: 'Otros', amount: '12.34' }), movement({ currency: 'USD', amount: '90.00' }), movement({ kind: 'expense', amount: '80.00' }), movement({ kind: 'transfer', amount: '50.00' }), movement({ occurred_on: '2026-10-31', amount: '40.00' })];
  const result = categoryInsights(rows, '2026-11', 'PEN', 'income');
  assert.equal(result.total, 1264n);
  assert.deepEqual(result.groups.map(group => [group.name, group.amount]), [['Otros', 1234n], ['Sueldo', 30n]]);
  assert.equal(categoryInsights(rows, '2026-11', 'USD', 'income').total, 9000n);
  assert.equal(categoryInsights(rows, '2026-09', 'PEN', 'income').total, 0n);
  const colors = categoryColorsFor([{ id: 'salary', name: 'Sueldo', kind: 'income', color: 'pink' }, { id: 'expense', name: 'Sueldo', kind: 'expense', color: 'sand' }], 'income');
  assert.equal(colors.get('salary'), 'var(--category-chart-pink)');
  assert.equal(colors.get('name:Sueldo'), colors.get('salary'));
  assert.equal(colors.has('expense'), false);
});

test('enero con corte el 25 incluye el 25 de diciembre y el 24 de enero', () => {
  const dates = ['2026-12-24', '2026-12-25', '2027-01-24', '2027-01-25'];
  const rows = dates.map((occurred_on, i) => ({
    occurred_on, kind: 'expense', amount: String(2 ** i) + '.00', currency: 'PEN',
  }));
  assert.equal(categoryInsights(rows, '2027-01', 'PEN', 'expense', 25).total, 600n);
});

test('el detalle conserva solo movimientos de la categoría, período, moneda y tipo elegidos', () => {
  const base = { kind: 'income', category_id: 'one', category_name: 'Ventas', occurred_on: '2026-12-25', amount: '0.10' };
  const rows = [base, { ...base, amount: '0.20' }, { ...base, kind: 'transfer' }, { ...base, currency: 'USD' },
    { ...base, occurred_on: '2027-01-25' }, { ...base, category_id: 'two' }, { ...base, kind: 'expense' }];
  const data = categoryInsights(rows, '2027-01', 'PEN', 'income', 25);
  assert.deepEqual(data.groups[0].movements, rows.slice(0, 2));
  assert.equal(data.groups[0].amount, 30n);
  assert.equal(data.total, 40n);
});

test('los segmentos cubren el anillo sin acumular el redondeo de las etiquetas', () => {
  const slices = categorySlices(Array(3).fill({ amount: 1n }), 3n);
  assert.equal(slices[0].start, 0);
  assert.equal(slices[0].end, slices[1].start);
  assert.equal(slices[2].share, 33.33);
  assert.equal(slices[2].end, 1);
  assert.deepEqual(categorySlices([], 0n), []);
  assert.equal(categorySlices([{ amount: 7n }], 7n)[0].end, 1);
  const tiny = categorySlices([{ amount: 999999n }, { amount: 1n }], 1000000n)[1];
  assert.equal(tiny.share, 0);
  assert.ok(tiny.end > tiny.start);
});

test('Resumen conserva seis categorías o reúne las menores con sus movimientos y céntimos', () => {
  const rows = Array.from({ length: 8 }, (_, i) => ({
    id: i, kind: 'expense', category_id: String(i), category_name: 'Grupo ' + i,
    amount: '0.0' + (8 - i), occurred_on: '2026-11-10',
  }));
  const { groups, total } = categoryInsights(rows, '2026-11', 'PEN');
  assert.deepEqual(summaryCategories(groups.slice(0, 6)), groups.slice(0, 6));
  const compact = summaryCategories(groups);
  assert.equal(compact.length, 6);
  assert.equal(compact[5].amount, 6n);
  assert.deepEqual(compact[5].movements, rows.slice(5));
  assert.equal(compact.reduce((sum, group) => sum + group.amount, 0n), total);
  assert.equal(groups.length, 8);
});
