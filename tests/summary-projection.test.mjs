import test from 'node:test';
import assert from 'node:assert/strict';
import { monthlyOverview } from '../src/lib/category-insights.mjs';
import { selectedSummaryMonth, shiftMonth, summaryPeriod } from '../src/lib/summary-period.mjs';

const today = '2026-12-23';
const expense = { occurred_on: today, kind: 'expense', amount: '20.01', category_name: 'Comida' };
const upcoming = [
  { ...expense, occurred_on: '2026-12-24', amount: '0.09' },
  { ...expense, occurred_on: '2026-12-25', amount: '40.10' },
  { ...expense, occurred_on: '2027-01-01', amount: '9.90' },
  { ...expense, occurred_on: '2027-01-01', amount: '25.00', currency: 'USD' },
  { kind: 'transfer', amount: '15.00', occurred_on: '2027-01-02' },
  { kind: 'income', amount: '150.00', occurred_on: '2027-01-24', category_name: 'Sueldo' },
  { ...expense, occurred_on: '2027-01-25', amount: '12.30' },
];
const view = (month, day = 25, currency = 'PEN', include = false) =>
  monthlyOverview([expense], upcoming, month, currency, day, today, include);

test('el mes actual mantiene cifras reales y permite ver el cierre con los programados', () => {
  const actual = view('2026-12');
  assert.equal(actual.expense.total, 2001n);
  assert.equal(actual.scheduledCount, 1);
  assert.deepEqual(actual.recent, [expense]);
  const projection = view('2026-12', 25, 'PEN', true);
  assert.equal(projection.projected, true);
  assert.equal(projection.expense.total, 2010n);
  assert.equal(projection.expense.groups[0].count, 2);
  assert.equal(view('2026-11', 25, 'PEN', true).projected, false);
});

test('la proyección respeta el corte, agrega por categoría y deja las transferencias solo en actividad', () => {
  const january = view(shiftMonth('2026-12', 1));
  assert.equal(january.future, true);
  assert.equal(january.projected, true);
  assert.equal(january.expense.total, 5000n);
  assert.equal(january.expense.groups[0].amount, 5000n);
  assert.equal(january.income.total, 15000n);
  assert.equal(january.scheduledCount, 4);
  assert.deepEqual(january.recent.map(m => m.occurred_on), ['2026-12-25', '2027-01-01', '2027-01-02', '2027-01-24']);
  assert.equal(view('2027-02').expense.total, 1230n);
  assert.equal(view('2027-01', 1).expense.total, 2220n);
});

test('una moneda con solo datos futuros y los períodos vacíos son independientes', () => {
  const dollars = view('2027-01', 1, 'USD');
  assert.equal(dollars.expense.total, 2500n);
  assert.equal(dollars.income.total, 0n);
  assert.equal(dollars.recent.length, 1);
  const empty = view('2027-03');
  assert.equal(empty.projected, true);
  assert.equal(empty.scheduledCount, 0);
  assert.deepEqual(empty.recent, []);
});

test('la URL acepta meses futuros solo en Resumen y rechaza formatos inválidos', () => {
  const select = (value, section = 'resumen') => selectedSummaryMonth(value, '2026-12', section);
  assert.equal(select('2027-01'), '2027-01');
  for (const section of ['movimientos', 'pagos', 'categorias', 'cuentas']) {
    assert.equal(select('2027-01', section), null);
    assert.equal(select('2026-10', section), '2026-10');
  }
  for (const value of [null, ['2027-01'], '2027-1', '2027-13', '2026-00', '10000-01']) assert.equal(select(value), null);
  assert.equal(summaryPeriod('9999-12', 1).end, '9999-12-31');
});
