'use client';

import { useFinancialPeriod } from '@/components/financial-period';
import { currentSummaryMonth, summaryPeriod } from '@/lib/summary-period.mjs';
import { useEffect, useRef, useState } from 'react';
import { soles } from '@/lib/money.mjs';
import { paymentTotals } from '@/lib/payment-totals.mjs';
import PaymentControls, { type ManagePayment } from './payment-controls';
import PaymentCalendar from './payment-calendar';
import { categoryIconFor, categoryToneFor } from '@/lib/category-icons.mjs';
import CategoryIcon from './category-icon';
import PlanningForm from './planning-form';
import type { PaymentSourceAccount } from './payment-source-options';
import catalog from './categories.module.css';
import palette from './category-color.module.css';
import s from './planning-workspace.module.css';

export type PlanningPayment = { account_id?: string; category_id?: string; automatic_at?: string | null; automatic_time?: string | null; currency?: string; id: string; description: string; amount: string; due_on: string | null; account_name: string; category_name: string };
export type PlanningCategory = { id: string; name: string; kind: string; icon?: string | null; color?: string | null };
export type PlanningResult = { success: boolean; message: string };
const paymentMoney = (p: Pick<PlanningPayment, 'amount' | 'currency'>) => p.currency === 'USD' ? soles(p.amount).replace('S/', '$') : soles(p.amount);
const dateLabel = (value: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-PE', { ...options, timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
const daysUntil = (date: string, today: string) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
const dueLabel = (days: number) => days < 0 ? `Vencido · ${Math.abs(days)} d` : days === 0 ? 'Vence hoy' : days === 1 ? 'Mañana' : `En ${days} días`;

export default function PlanningWorkspace({ payments, categories, month, today, savePayment, processPayment, managePayment, accounts = [], demo = false }: {
  payments: PlanningPayment[]; categories: PlanningCategory[]; month: string; today: string;
  managePayment?: ManagePayment; accounts?: PaymentSourceAccount[];
  savePayment?: (form: FormData) => Promise<PlanningResult>; demo?: boolean;
  processPayment?: (id: string, mode: 'paid' | 'cancel') => Promise<PlanningResult>;
}) {
  const { day } = useFinancialPeriod();
  const [calendarMonth, setCalendarMonth] = useState(month);
  const { start, end } = summaryPeriod(calendarMonth, day);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{ id: string; mode: 'paid' | 'cancel' } | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<PlanningResult | null>(null);
  const busy = useRef(false);
  const agendaHeading = useRef<HTMLHeadingElement>(null);
  const confirmationBack = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (confirmation) confirmationBack.current?.focus(); }, [confirmation]);
  useEffect(() => {
    if (!message?.success) return;
    const timer = setTimeout(() => setMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [message]);

  const categoryMap = new Map(categories.map(category => [category.id, category]));
  const paymentCategory = (payment: PlanningPayment) => categoryMap.get(payment.category_id ?? '') ?? { name: payment.category_name };
  const monthPayments = payments
    .filter(payment => payment.due_on && payment.due_on >= start && payment.due_on <= end)
    .sort((a, b) => (a.due_on ?? '').localeCompare(b.due_on ?? ''));
  const undatedPayments = payments.filter(payment => !payment.due_on);
  const datedPayments = selectedDate ? monthPayments.filter(payment => payment.due_on === selectedDate) : monthPayments;

  function selectDate(date: string | null) {
    setSelectedDate(date);
    setConfirmation(null);
  }

  function selectMonth(month: string, date?: string) {
    setCalendarMonth(month);
    selectDate(date ?? null);
  }

  async function process(id: string, mode: 'paid' | 'cancel') {
    if (!processPayment || busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      const result = await processPayment(id, mode);
      setMessage(result);
      if (result.success) { setConfirmation(null); agendaHeading.current?.focus({ preventScroll: true }); }
    } catch { setMessage({ success: false, message: 'No pudimos completar la acción. Revisa los pagos antes de reintentar.' }); }
    finally { busy.current = false; setPending(false); }
  }

  function renderPayment(payment: PlanningPayment) {
    const days = payment.due_on ? daysUntil(payment.due_on, today) : null;
    const confirming = confirmation?.id === payment.id;
    const category = paymentCategory(payment);
    const tone = categoryToneFor(category);

    const manage: ManagePayment | undefined = managePayment && (async (id, mode, input) => {
      const result = await managePayment(id, mode, input);
      if (result.success) {
        const moved = mode === 'edit' && (input?.due_on || null) !== payment.due_on;
        if (moved) showDate(input?.due_on || '');
        if (moved || mode === 'delete') requestAnimationFrame(() => agendaHeading.current?.focus({ preventScroll: true }));
        setConfirmation(null);
        setMessage(result);
      }
      return result;
    });

    function confirm(mode: 'cancel' | 'paid') {
      setConfirmation({ id: payment.id, mode });
      setMessage(null);
    }

    return <article key={payment.id} className={`${s.payment} ${palette.tone}`} data-tone={tone} aria-labelledby={'title-' + payment.id}>
      <div className={s.stub}>
        {payment.due_on
          ? <time dateTime={payment.due_on}>
              <span>{dateLabel(payment.due_on, { month: 'short' }).replace('.', '')}</span>
              <strong>{payment.due_on.slice(8)}</strong>
              <small>{dateLabel(payment.due_on, { weekday: 'short' }).replace('.', '')}</small>
            </time>
          : <><CalendarIcon /><small>Sin fecha</small></>}
      </div>
      <div className={s.details}>
        <div className={s.identity}>
          <h3 id={'title-' + payment.id}>{payment.description}</h3>
          {manage && <PaymentControls payment={payment} disabled={pending} manage={manage}
            accounts={accounts} categories={categories} today={today} demo={demo} />}
        </div>
        <div className={s.meta}>
          <span><CategoryIcon id={categoryIconFor(category)} />{payment.category_name}</span>
          <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="3" /><path d="M2 10h20M6 15h4" /></svg>{payment.account_name}</span>
        </div>
        <div className={s.value}>
          <strong>{paymentMoney(payment)}</strong>
          {days !== null && <span data-urgent={days <= 0}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
            {dueLabel(days)}
          </span>}
        </div>
        {payment.automatic_at && <div className={s.autoBadge}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 1 3 14h8l-1 9 11-14h-8Z" /></svg>
          Automático · {payment.automatic_time} Lima
        </div>}
      </div>
      {processPayment && <div className={s.actions}>
        {confirming ? <>
          <p>{confirmation.mode === 'paid' ? `Se registrará un gasto de ${paymentMoney(payment)} hoy en ${payment.account_name}.` : 'Se retirará este pago pendiente, sin crear un gasto.'}</p>
          {message && !message.success && <p role="alert">{message.message}</p>}
          <button ref={confirmationBack} type="button" className={s.quietButton} disabled={pending} onClick={() => {
            setConfirmation(null);
            requestAnimationFrame(() => document.getElementById(confirmation.mode + payment.id)?.focus());
          }}>Volver</button>
          <button type="button" className={s.button} disabled={pending} onClick={() => process(payment.id, confirmation.mode)}>
            {pending ? 'Procesando…' : confirmation.mode === 'paid' ? 'Confirmar gasto' : 'Cancelar pago'}
          </button>
        </> : <>
          <button id={'cancel' + payment.id} type="button" className={s.quietButton} disabled={pending} onClick={() => confirm('cancel')}>Cancelar pago</button>
          <button id={'paid' + payment.id} type="button" className={s.payButton} disabled={pending} onClick={() => confirm('paid')}><span aria-hidden="true">✓</span> Marcar pagado</button>
        </>}
      </div>}
    </article>;
  }

  function showDate(date: string) {
    selectMonth(date ? currentSummaryMonth(date, day) : calendarMonth);
  }

  return <section className={`${catalog.section} ${s.workspace}`} id="pagos" aria-labelledby="payment-heading">
    <header className={catalog.heading}>
      <h1 id="payment-heading">Pagos futuros</h1>
      {demo && <small>Demo · Solo vista previa</small>}
      <PlanningForm categories={categories} accounts={accounts} today={today} month={calendarMonth}
        save={savePayment} disabled={pending} onSaved={(date, message) => {
          showDate(date);
          setMessage({ success: true, message });
        }} />
    </header>
    <div role="status" className={catalog.status}>{message?.success ? message.message : null}</div>
    <div className={s.layout} id="agenda-pagos" aria-busy={pending}>
      <PaymentCalendar day={day} payments={monthPayments} today={today} month={calendarMonth} selected={selectedDate}
        disabled={pending} onSelect={selectDate} onMonthChange={selectMonth} toneFor={payment => categoryToneFor(paymentCategory(payment))}
        totals={paymentTotals(monthPayments).map(paymentMoney)} />
      <section className={s.agenda} aria-labelledby="agenda-heading">
        <div className={s.listTitle}>
          <h2 id="agenda-heading" tabIndex={-1} ref={agendaHeading} aria-live="polite">
            <CalendarIcon />{selectedDate ? dateLabel(selectedDate, { day:'numeric', month:'long' }) : 'Agenda del mes'}
            <span>{datedPayments.length}</span>
          </h2>
          {selectedDate && <button type="button" disabled={pending} onClick={() => {
            selectDate(null);
            agendaHeading.current?.focus({ preventScroll: true });
          }}>Ver todo el mes ×</button>}
        </div>
        {datedPayments.map(renderPayment)}
        {!datedPayments.length && <div className={s.empty}>
          <span aria-hidden="true">✓</span>
          <h3>{selectedDate ? 'Sin pagos para este día' : 'Sin pagos para este mes'}</h3>
        </div>}
        {selectedDate && datedPayments.length > 0 && <PaymentTotal label="Total del día" payments={datedPayments} />}
        {undatedPayments.length > 0 && <>
          <div className={s.listTitle}><h2>Sin vencimiento <span>{undatedPayments.length}</span></h2></div>
          {undatedPayments.map(renderPayment)}
          <PaymentTotal label="Total sin vencimiento" payments={undatedPayments} />
          <PaymentTotal label="Total combinado del mes" payments={[...monthPayments, ...undatedPayments]} combined />
        </>}
      </section>
    </div>
  </section>;
}

function PaymentTotal({ label, payments, combined }: { label: string; payments: PlanningPayment[]; combined?: boolean }) {
  return <div className={s.paymentTotal} data-combined={combined}>
    <span>{label}</span>
    <div>{paymentTotals(payments).map(total => <strong key={total.currency}>{paymentMoney(total)}</strong>)}</div>
  </div>;
}

function CalendarIcon() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="4" /><path d="M7 3v4m10-4v4M3 11h18m-14 5h3m4 0h3" /></svg>; }
