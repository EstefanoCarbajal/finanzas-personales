import { decimal, toCents } from './money.mjs';

// SUM of multiple contributions can exceed the precision of an individual amount.
export function goalProgress(goal, contribution = '') {
  const target = toCents(goal.target_amount);
  const saved = /^\d+\.\d{2}$/.test(goal.saved) ? BigInt(goal.saved.replace('.', '')) : toCents(goal.saved);
  const extra = contribution ? toCents(contribution) : 0n;
  const total = saved + extra;
  const complete = total >= target;
  const progress = complete ? 100 : Number(total * 10000n / target) / 100;
  return {
    complete, progress,
    label: total > 0n && progress < 1 ? '<1%' : Math.floor(progress) + '%',
    amount: decimal(total),
    remaining: decimal(complete ? 0n : target - total),
  };
}
