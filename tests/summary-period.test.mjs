import test from 'node:test';
import assert from 'node:assert/strict';
import { summaryPeriod, currentSummaryMonth, formatPeriodRange } from '../src/lib/summary-period.mjs';

test('el 25 de diciembre abre enero sin solapar el cierre anterior', () => {
  assert.equal(currentSummaryMonth('2026-12-24', 25), '2026-12');
  assert.equal(currentSummaryMonth('2026-12-25', 25), '2027-01');
  assert.deepEqual(summaryPeriod('2027-01', 25), { start: '2026-12-25', end: '2027-01-24' });
});

test('mes calendario y corte 31 en febrero bisiesto y común', () => {
  assert.deepEqual(summaryPeriod('2024-02', 1), { start: '2024-02-01', end: '2024-02-29' });
  assert.deepEqual(summaryPeriod('2024-03', 31), { start: '2024-02-29', end: '2024-03-30' });
  assert.equal(currentSummaryMonth('2026-02-28', 31), '2026-03');
});

test('el rango civil tiene separadores estables en resumen y calendario', () => {
  assert.equal(formatPeriodRange('2026-11-24', '2026-12-23'), '24 de nov. – 23 de dic. de 2026');
  assert.equal(formatPeriodRange('2026-12-01', '2026-12-31'), '1 – 31 de dic. de 2026');
  assert.equal(formatPeriodRange('2026-12-24', '2027-01-23'), '24 de dic. de 2026 – 23 de ene. de 2027');
  assert.equal(formatPeriodRange('2026-11-24', '2026-12-23', false), '24 de nov. – 23 de dic.');
});
