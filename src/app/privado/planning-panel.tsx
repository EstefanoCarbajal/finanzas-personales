'use client';

import PlanningWorkspace, { type PlanningCategory, type PlanningPayment } from '@/components/planning-workspace';
import type { PaymentSourceAccount } from '@/components/payment-source-options';
import { changeFuturePayment, addScheduledPayment, cancelScheduledPayment, markPaymentPaid } from './actions';

const emptyState = { message: '', success: false };
export default function PlanningPanel({ accounts, categories, payments, month, today }: {
  accounts: PaymentSourceAccount[]; categories: PlanningCategory[]; payments: PlanningPayment[]; month: string; today: string;
}) {
  return <PlanningWorkspace accounts={accounts} managePayment={changeFuturePayment} payments={payments} categories={categories} month={month} today={today}
    savePayment={form => addScheduledPayment(emptyState, form)}
    processPayment={async (id, mode) => {
      const form = new FormData();
      form.set('id', id);
      return mode === 'paid' ? markPaymentPaid(form) : cancelScheduledPayment(form);
    }} />;
}
