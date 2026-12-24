import { summaryPeriod } from './summary-period.mjs';
import { toCents } from './money.mjs';
import { categoryToneFor } from './category-icons.mjs';

export const neutralCategoryColor = 'var(--theme-muted)';

export function expenseCategoryColors(categories) {
  return categoryColorsFor(categories, 'expense');
}

export function categoryColorsFor(categories, kind) {
  const colors = new Map();
  for (const category of categories) {
    if (category.kind !== kind) continue;
    const color = `var(--category-chart-${categoryToneFor(category)})`;
    colors.set(category.id, color);
    colors.set(`name:${category.name}`, color);
  }
  return colors;
}

// A narrow divider keeps adjacent categories visible when they share a color.
export function expenseGradient(groups) {
  let offset = 0;
  return groups.map(({ color, share }, index) => {
    const start = offset;
    offset = index === groups.length - 1 ? 100 : Math.min(100, start + share);
    const divider = Math.min(0.25, (offset - start) / 4);
    if (groups.length === 1 || divider === 0) return `${color} ${start}% ${offset}%`;
    const boundary = offset - divider;
    return `${color} ${start}% ${boundary}%, var(--theme-surface) ${boundary}% ${offset}%`;
  }).join(', ');
}

/** Aggregate movements of one type, currency and civil month using integer cents. */
export function categoryInsights(movements, month, currency, kind = 'expense', day = 1) {
  const { start, end } = summaryPeriod(month, day);
  const groups = new Map();
  let total = 0n, count = 0;
  for (const movement of movements) {
    if (movement.kind !== kind || (movement.currency || 'PEN') !== currency || movement.occurred_on < start || movement.occurred_on > end) continue;
    const amount = toCents(movement.amount);
    const name = movement.category_name || 'Sin categoría';
    const key = movement.category_id || `name:${name}`;
    const group = groups.get(key) || { key, name, amount: 0n, count: 0, movements: [] };
    group.amount += amount;
    group.count++;
    group.movements.push(movement);
    groups.set(key, group);
    total += amount; count++;
  }
  return { total, count, groups: [...groups.values()].sort((a, b) => a.amount === b.amount ? a.name.localeCompare(b.name, 'es') : a.amount > b.amount ? -1 : 1) };
}

/**
 * @template {{ occurred_on: string, currency?: string }} T
 * @param {T[]} movements
 * @param {T[]} upcoming
 */
export function monthlyOverview(movements, upcoming, month, currency, day, today, includeUpcoming) {
  const { start, end } = summaryPeriod(month, day);
  const matches = m => (m.currency || 'PEN') === currency && m.occurred_on >= start && m.occurred_on <= end;
  const scheduled = upcoming.filter(matches);
  const future = start > today;
  const projected = future || (includeUpcoming && scheduled.length > 0);
  const actual = movements.filter(matches);
  const rows = projected ? [...actual, ...scheduled] : actual;
  const income = categoryInsights(rows, month, currency, 'income', day);
  const expense = categoryInsights(rows, month, currency, 'expense', day);
  const recent = rows.sort((a, b) => future
    ? a.occurred_on.localeCompare(b.occurred_on)
    : b.occurred_on.localeCompare(a.occurred_on)).slice(0, 4);
  return { income, expense, recent, future, projected, scheduledCount: scheduled.length };
}

export function summaryCategories(groups) {
  if (groups.length <= 6) return groups;
  const rest = groups.slice(5);
  const movements = rest.flatMap(group => group.movements);
  return [...groups.slice(0, 5), {
    key: 'summary:others', name: 'Otras categorías', movements, count: movements.length,
    amount: rest.reduce((sum, group) => sum + group.amount, 0n),
  }];
}

export function previousMonth(month) {
  const [year, number] = month.split('-').map(Number);
  return number === 1 ? `${year - 1}-12` : `${year}-${String(number - 1).padStart(2, '0')}`;
}

export function ratioPercent(value, total) {
  return total ? Number((value * 10000n + total / 2n) / total) / 100 : 0;
}

// Round cumulative positions only for drawing. Rounded labels may not sum to 100.
export function categorySlices(groups, total) {
  if (!total) return [];
  let cumulative = 0n;
  let end = 0;
  return groups.map(group => {
    const start = end;
    cumulative += group.amount;
    end = Number(cumulative * 100000000n / total) / 100000000;
    return { ...group, start, end, share: ratioPercent(group.amount, total) };
  });
}
