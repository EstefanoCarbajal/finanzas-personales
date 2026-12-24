'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { decimal, soles, toCents } from '@/lib/money.mjs';
import PaymentSourceOptions from './payment-source-options';
import standard from './movements.module.css';
import compact from './movement-modal.module.css';
export type MovementAccount = { id: string; name: string; currency?: string; account_type?: string; bank_code?: string; credit_model?: string | null; credit_network?: string | null; credit_limit?: string; opening_debt?: string; last_four?: string | null };
export type MovementCategory = MovementAccount & { kind: string };
type Props = { accounts: MovementAccount[]; categories: MovementCategory[]; today: string; kind: string; onKindChange: (kind: string) => void; description: string; onDescriptionChange: (value: string) => void; amount: string; onAmountChange: (value: string) => void; accountId?: string; destinationId?: string | null; categoryId?: string | null; date: ReturnType<typeof useMovementDate>; autoFocus?: boolean; modal?: boolean };
const types = [{ value: 'expense', label: 'Gasto', icon: '↗' }, { value: 'income', label: 'Ingreso', icon: '↙' }, { value: 'transfer', label: 'Transferencia', icon: '↔' }];

export function useMovementDate(today: string, original?: string, open = true) {
  const [value, setValue] = useState(original || today);
  const [confirmed, setConfirmed] = useState(false);
  const future = value > today;
  useEffect(() => { if (!open) setConfirmed(false); }, [open]);
  function change(next: string) { setValue(next); setConfirmed(false); }
  function resetConfirmation(event: FormEvent<HTMLFormElement>) {
    if ((event.target as HTMLInputElement).name !== 'confirm_future') setConfirmed(false);
  }
  return { value, change, future, confirmed, setConfirmed, resetConfirmation,
    postponing: !!original && original <= today, advancing: !!original && original > today && !future && !!value };
}

function formattedAmount(value: string, currency?: string) {
  try { return soles(decimal(toCents(value))).replace('S/', currency === 'USD' ? 'US$' : 'S/'); }
  catch { return ''; }
}

export default function MovementFields({ accounts, categories, today, kind, onKindChange, description, onDescriptionChange, amount, onAmountChange, accountId, destinationId, categoryId, date, autoFocus = false, modal = false }: Props) {
  const s = modal ? compact : standard;
  const [source, setSource] = useState(accountId || accounts[0]?.id || '');
  const sources = accounts.filter(a => kind === 'expense' || a.account_type !== 'credit');
  const selectedSource = sources.find(a => a.id === source) || sources[0];
  const sourceId = selectedSource?.id || '';
  const destinations = accounts.filter(a => a.id !== sourceId);
  const [destination, setDestination] = useState(destinationId);
  const target = destinations.find(a => a.id === destination) || destinations[0];
  const warningId = useId();
  const futureDate = date.future && /^\d{4}-\d{2}-\d{2}$/.test(date.value)
    ? new Intl.DateTimeFormat('es-PE', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(date.value + 'T00:00:00Z')) : '';
  const daysAhead = futureDate ? (Date.parse(date.value) - Date.parse(today)) / 86400000 : 0;
  return <>
    <fieldset className={s.kindOptions}><legend>¿Qué quieres registrar?</legend>{types.map(type => <label className={`${s.kindChoice} ${kind === type.value ? s.chosen : ''} ${s[type.value]}`} key={type.value}><input type="radio" name="kind" value={type.value} checked={kind === type.value} onChange={() => onKindChange(type.value)} /><span aria-hidden="true">{type.icon}</span>{type.label}</label>)}</fieldset>
    <label className={s.amountLabel}>{!modal && `Importe en ${selectedSource?.currency || 'PEN'}`}<div className={s.amountInput}><span aria-hidden="true">{selectedSource?.currency === 'USD' ? '$' : 'S/'}</span><input autoFocus={modal} name="amount" type="text" inputMode="decimal" pattern="[0-9]+([.][0-9]{1,2})?" required placeholder="0.00" maxLength={14} value={amount} onChange={event => onAmountChange(event.target.value.replace(',', '.'))} aria-label={`Importe en ${selectedSource?.currency || 'PEN'}`} /></div></label>
    <label className={s.descriptionLabel}>Descripción<input autoFocus={autoFocus} name="description" required maxLength={100} placeholder={kind === 'income' ? 'Ej. Mi ingreso del mes' : kind === 'transfer' ? 'Ej. Aporte para mi próximo viaje' : 'Ej. Almuerzo con amigos'} value={description} onChange={event => onDescriptionChange(event.target.value)} /></label>
    <div className={s.fieldPair}><label>{modal ? (kind === 'transfer' ? 'Desde' : kind === 'expense' ? 'Pagar con' : 'Cuenta') : `Medio de ${kind === 'income' ? 'ingreso' : 'origen'}`}
      <select name="account_id" required value={sourceId} onChange={event => setSource(event.target.value)}>
        {kind === 'expense' ? <PaymentSourceOptions accounts={sources} /> : sources.map(account =>
          <option key={account.id} value={account.id}>{account.name} · {account.currency || 'PEN'}</option>
        )}
      </select>
    </label>
    {kind === 'transfer' ? <label>{modal ? 'Hacia' : 'Cuenta o tarjeta de destino'}<select name="destination_id" required value={target?.id || ''} onChange={event => setDestination(event.target.value)}>{destinations.map(a => <option key={a.id} value={a.id}>{a.account_type === "credit" ? "Pagar tarjeta · " : ""}{a.name}</option>)}</select></label> : <label>Categoría<select key={kind} name="category_id" required defaultValue={categoryId || undefined}>{categories.filter(c => c.kind === kind).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}</div>
    {selectedSource?.account_type === "credit" && <p className={s.message}>Compra con crédito: aumenta tu deuda, sin descontar dinero de tus cuentas.</p>}
    {kind === "transfer" && accounts.some(a => a.account_type === "credit") && <p className={s.message}>Para pagar una tarjeta, elígela como destino. No se contará como otro gasto.</p>}
    <label className={s.dateLabel}>Fecha<input name="occurred_on" type="date" value={date.value} onChange={event => date.change(event.target.value)}
      aria-describedby={futureDate ? warningId : undefined} min="1900-01-01" max="9999-12-31" required /></label>
    {futureDate && <div className={compact.warning}>
      <div role="status" id={warningId}>
        <strong>Fecha futura · {futureDate}</strong>
        <p>{types.find(type => type.value === kind)?.label} {formattedAmount(amount, selectedSource?.currency)} · {selectedSource?.name}{kind === 'transfer' && target && ' → ' + target.name}</p>
        <p>{date.postponing ? 'Al guardar, se quitará del saldo actual y volverá a contar ese día.' : 'Contará automáticamente desde ese día en Lima. Hoy no cambia tu saldo.'}</p>
      </div>
      <button type="button" onClick={() => date.change(today)}>Usar hoy</button>
      <label><input type="checkbox" name="confirm_future" value={date.value} checked={date.confirmed} required
        onChange={event => date.setConfirmed(event.target.checked)} />{daysAhead === 1
          ? 'Confirmo que es para mañana'
          : `Confirmo que es para dentro de ${daysAhead.toLocaleString('es-PE')} días`}</label>
    </div>}
    {date.advancing && <div className={compact.warning} role="status">Este movimiento dejará de estar programado y contará en tu saldo al guardar.</div>}
  </>;
}
