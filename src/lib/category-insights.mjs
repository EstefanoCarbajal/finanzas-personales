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
    const group = groups.get(key) || { key, name, amount: 0n, count: 0 };
    group.amount += amount; group.count++; groups.set(key, group);
    total += amount; count++;
  }
  return { total, count, groups: [...groups.values()].sort((a, b) => a.amount === b.amount ? a.name.localeCompare(b.name, 'es') : a.amount > b.amount ? -1 : 1) };
}

export function previousMonth(month) {
  const [year, number] = month.split('-').map(Number);
  return number === 1 ? `${year - 1}-12` : `${year}-${String(number - 1).padStart(2, '0')}`;
}

export function ratioPercent(value, total) {
  return total ? Number((value * 10000n + total / 2n) / total) / 100 : 0;
}
