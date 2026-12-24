'use client';

import { useState } from 'react';
import { decimal, toCents } from '@/lib/money.mjs';
import type { BudgetProps } from './category-budgets';
import CategoriesSection, { type CategoryItem, type EditCategory, type RemoveCategory } from './categories-section';
import DemoSetupForm from './demo-setup-form';
import type { PrivateMovement } from '@/app/privado/movements-table';

const examples = [
  { category_id: 'expense-0', amount: '800.00' },
  { category_id: 'expense-1', amount: '250.00' },
  { category_id: 'expense-3', amount: '200.00' },
].map(item => ({ ...item, id: item.category_id, month_start: '2026-11-01' }));

export function useDemoBudgets(): BudgetProps {
  const [limits, setLimits] = useState(examples);
  function parseAmount(amount?: string) {
    const cents = toCents(amount);
    if (cents <= BigInt(0)) throw new Error();
    return decimal(cents);
  }
  function change(id: string, value: string) {
    setLimits(current => current.map(item => item.id === id ? { ...item, amount: value } : item));
  }
  const invalid = { success: false, message: 'Introduce un importe mayor que cero, con hasta dos decimales.' };
  return {
    limits,
    async manage(id, mode, amount) {
      if (mode === 'delete') {
        setLimits(current => current.filter(item => item.id !== id));
        return { success: true, message: 'Presupuesto eliminado. Tus gastos se conservan.' };
      }
      try { change(id, parseAmount(amount)); }
      catch { return invalid; }
      return { success: true, message: 'Presupuesto actualizado en la demo.' };
    },
    async save(form) {
      const category_id = String(form.get('category_id'));
      const month_start = form.get('month') + '-01';
      const existing = limits.find(item => item.category_id === category_id && item.month_start === month_start);
      try {
        const amount = parseAmount(String(form.get('amount')));
        if (existing) change(existing.id, amount);
        else {
          const item = { id: crypto.randomUUID(), category_id, month_start, amount };
          setLimits(current => [...current, item]);
        }
      } catch { return invalid; }
      return { success: true, message: 'Presupuesto guardado en la demo.' };
    },
  };
}

export default function CategoriesDemo({ upcoming, budgets, categories, onAddCategory, editCategory, removeCategory, movements }: {
  budgets: BudgetProps; categories: CategoryItem[];
  movements: PrivateMovement[]; upcoming: PrivateMovement[];
  onAddCategory: (name: string, kind: string, icon: string, color: string | null) => void;
  editCategory: EditCategory; removeCategory: RemoveCategory;
}) {
  return <CategoriesSection upcoming={upcoming} demo budgets={budgets} categories={categories} movements={movements} editCategory={editCategory} removeCategory={removeCategory}
    creation={<DemoSetupForm category existing={categories} onCreate={onAddCategory} />} />;
}
