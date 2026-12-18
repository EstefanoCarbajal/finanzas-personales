import { categoryInsights } from './category-insights.mjs';
import { decimal, toCents } from './money.mjs';

// Limits are denominated in soles. Keep both the amount and its drill-down in the same period.
export function monthlyBudgets(limits, movements, month, day = 1) {
  const active = limits.filter(limit => limit.month_start === month + '-01');
  if (!active.length) return [];
  const { groups } = categoryInsights(movements, month, 'PEN', 'expense', day);
  const expenses = new Map(groups.map(group => [group.key, group]));
  return active.map(limit => {
    const group = expenses.get(limit.category_id);
    return { ...limit, used: group?.amount ?? 0n, movements: group?.movements ?? [] };
  });
}

export function budgetProgress(amount, used) {
  const limit = toCents(amount);
  const remaining = limit - used;
  const percent = used * 100n / limit;
  return {
    remaining: decimal(remaining < 0n ? -remaining : remaining),
    status: remaining < 0n ? 'over' : remaining === 0n ? 'full' : percent >= 80n ? 'near' : 'normal',
    label: used > 0n && !percent ? '<1%' : remaining < 0n && percent === 100n ? '>100%' : percent + '%',
    progress: remaining <= 0n ? 100 : Number(used * 10000n / limit) / 100,
  };
}
