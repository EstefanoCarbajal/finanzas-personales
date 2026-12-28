'use client';

import { useFinancialPeriod } from '@/components/financial-period';
import { useState } from 'react';

import { validatePaymentEdit } from '@/lib/payment-edit-policy.mjs';
import PlanningWorkspace, { type PlanningPayment, type PlanningCategory } from './planning-workspace';
import type { PaymentSourceAccount } from './payment-source-options';

export default function PlanningDemo({ categories, accounts }: {
  categories: PlanningCategory[]; accounts: PaymentSourceAccount[];
}) {
  const [paymentChanges, setPaymentChanges] = useState<Record<string, PlanningPayment | null>>({});
  const { selectedMonth, currentMonth } = useFinancialPeriod();
  const month = selectedMonth ?? currentMonth;
  const today = '2026-11-11';
  const basePayments = [
    { id: 'internet', automatic_at: '2026-11-15 14:00:00', automatic_time: '09:00', description: 'Internet de casa', amount: '99.00', due_on: '2026-11-15', category_name: 'Vivienda' },
    { id: 'music', description: 'Suscripción de música', amount: '20.90', due_on: '2026-11-20', category_name: 'Ocio' },
    { id: 'dentist', description: 'Consulta dental', amount: '120.00', due_on: '2026-11-24', category_name: 'Salud' },
  ];
  const payments: PlanningPayment[] = basePayments.filter(payment => paymentChanges[payment.id] !== null).map(payment => {
    const category = categories.find(c => c.kind === 'expense' && c.name === payment.category_name);
    return paymentChanges[payment.id] || {
      ...payment, account_name: accounts[0]?.name || 'Cuenta de ejemplo', account_id: accounts[0]?.id || '',
      currency: accounts[0]?.currency, category_id: category?.id || '',
    };
  });

  return <PlanningWorkspace accounts={accounts} demo managePayment={async (id, mode, input) => {
      const existing = payments.find(payment => payment.id === id);
      if (!existing) return { success: false, message: 'El pago ya no está disponible.' };
      if (mode === 'delete') { setPaymentChanges(current => ({ ...current, [id]: null })); return { success: true, message: 'Pago eliminado en la demo.' }; }
      try {
        const value = validatePaymentEdit(input, today, existing.due_on, new Date('2026-11-11T12:00:00-05:00'));
        const account = accounts.find(account => account.id === input?.account_id);
        const category = categories.find(category => category.id === input?.category_id && category.kind === 'expense');
        if (!account || !category) return { success: false, message: 'Elige una cuenta y categoría válidas.' };
        setPaymentChanges(current => ({ ...current, [id]: { ...existing, ...value, account_id: account.id, account_name: account.name, currency: account.currency || 'PEN', category_id: category.id, category_name: category.name, automatic_time: value.automatic_at ? input?.automatic_time : null } }));
        return { success: true, message: 'Pago actualizado en la demo.' };
      } catch (error) { return { success: false, message: error instanceof Error ? error.message : 'Revisa los datos.' }; }
    }} payments={payments} categories={categories} month={month} today={today} />;
}
