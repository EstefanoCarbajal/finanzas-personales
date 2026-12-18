'use client';

import type { Dispatch, SetStateAction } from 'react';
import { validateGoalEdit } from '@/lib/goal-edit-policy.mjs';
import { goalProgress } from '@/lib/goal-progress.mjs';
import { toCents } from '@/lib/money.mjs';
import type { DemoMovementDraft } from './demo-movement-form';
import type { MovementAccount } from './movement-fields';
import GoalsWorkspace, { type SavingsGoal } from './goals-workspace';

const today = '2026-11-11';
export const exampleGoals: SavingsGoal[] = [
  { id: 'example-travel', name: 'Un viaje para recordar', target_amount: '1200.00', saved: '480.00', target_on: null, account_id: 'savings', account_name: 'Ahorros' },
  { id: 'example-fund', name: 'Fondo de tranquilidad', target_amount: '2000.00', saved: '1500.00', target_on: '2027-03-15', account_id: 'savings', account_name: 'Ahorros' },
];

const fail = (message: string) => ({ success: false, message });
const ok = (message: string) => ({ success: true, message });

export default function GoalsDemo({ goals, setGoals, accounts, onTransfer }: {
  goals: SavingsGoal[]; setGoals: Dispatch<SetStateAction<SavingsGoal[]>>;
  accounts: MovementAccount[]; onTransfer: (draft: DemoMovementDraft) => string | void;
}) {
  const eligible = accounts.filter(account => (account.currency ?? 'PEN') === 'PEN');
  const items = goals.map(goal => ({
    ...goal, account_name: eligible.find(account => account.id === goal.account_id)?.name ?? goal.account_name,
  }));
  return <GoalsWorkspace demo goals={items} accounts={eligible} today={today}
    create={async (_, form) => {
      const account = eligible.find(item => item.id === form.get('account_id'));
      if (!account) return fail('Elige una cuenta de ahorro.');
      try {
        const value = validateGoalEdit(Object.fromEntries(form), today);
        const goal = { ...value, id: crypto.randomUUID(), account_id: account.id, account_name: account.name, saved: '0.00' };
        setGoals(current => [goal, ...current]);
        return ok('Meta creada en la demo.');
      } catch (error) { return fail(error instanceof Error ? error.message : 'Revisa los datos.'); }
    }}
    manage={async (id, mode, input) => {
      const existing = goals.find(goal => goal.id === id);
      if (!existing) return fail('La meta ya no está disponible.');
      if (mode === 'delete') {
        setGoals(current => current.filter(goal => goal.id !== id));
        return ok('Meta eliminada en la demo.');
      }
      try {
        const value = validateGoalEdit(input, today, existing.target_on);
        setGoals(current => current.map(goal => goal.id === id ? { ...goal, ...value } : goal));
        return ok('Meta actualizada en la demo.');
      } catch (error) { return fail(error instanceof Error ? error.message : 'Revisa los datos.'); }
    }}
    contribute={async (_, form) => {
      const goal = items.find(item => item.id === form.get('goal_id'));
      const source = eligible.find(account => account.id === form.get('account_id'));
      if (!goal || !source || goal.account_id === source.id) return fail('Elige dos cuentas diferentes.');
      const amount = String(form.get('amount'));
      try {
        const cents = toCents(amount);
        if (cents <= BigInt(0)) return fail('El aporte debe ser mayor que cero.');
        const saved = goalProgress(goal, amount).amount;
        const error = onTransfer({ name: ('Aporte: ' + goal.name).slice(0, 100), category: 'Transferencia', kind: 'transfer',
          account: source.name, destination: goal.account_name, amount: Number(cents), date: today });
        if (error) return fail(error);
        setGoals(current => current.map(item => item.id === goal.id ? { ...item, saved } : item));
        return ok('Aporte registrado en la demo.');
      } catch { return fail('Revisa el importe del aporte.'); }
    }} />;
}
