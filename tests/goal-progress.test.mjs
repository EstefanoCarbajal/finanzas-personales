import test from 'node:test';
import assert from 'node:assert/strict';
import { goalProgress } from '../src/lib/goal-progress.mjs';

test('la vista previa de un aporte suma céntimos sin cambiar el ahorro anterior', () => {
  const goal = { saved: '25.49', target_amount: '500.00' };
  assert.deepEqual(goalProgress(goal, '0.01'), {
    amount: '25.50', remaining: '474.50', complete: false, progress: 5.1, label: '5%',
  });
  assert.equal(goalProgress(goal).amount, '25.49');
  assert.throws(() => goalProgress(goal, '1.005'));
  assert.throws(() => goalProgress(goal, '-2'));
});

test('una meta distingue el inicio, un aporte pequeño, el último céntimo y el exceso', () => {
  const at = saved => goalProgress({ saved, target_amount: '100.00' });
  assert.equal(at('0.00').label, '0%');
  assert.equal(at('0.01').label, '<1%');
  assert.equal(at('99.99').progress, 99.99);
  assert.equal(at('99.99').complete, false);
  assert.equal(at('100.00').complete, true);
  assert.deepEqual(at('100000000000.00'), {
    amount: '100000000000.00', remaining: '0.00', complete: true, progress: 100, label: '100%',
  });
});
