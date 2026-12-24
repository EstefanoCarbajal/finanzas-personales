'use client';

import { useActionState, useEffect, useState } from 'react';
import { addMovement, editMovement } from './actions';
import MovementFields, { useMovementDate, type MovementAccount, type MovementCategory } from '@/components/movement-fields';
import standard from '@/components/movements.module.css';
import compact from '@/components/movement-modal.module.css';

type EditableMovement = { id: string; kind: string; description: string; amount: string; occurred_on: string; account_id: string; destination_id: string | null; category_id: string | null };
export default function MovementForm({ accounts, categories, today, requestId, open, modal = false, editingMovement, onSuccess, onCancel, onPendingChange }: { accounts: MovementAccount[]; categories: MovementCategory[]; today: string; requestId: string; open?: boolean; modal?: boolean; editingMovement?: EditableMovement; onSuccess?: (message: string) => void; onCancel?: () => void; onPendingChange?: (pending: boolean) => void }) {
  const s = modal ? compact : standard;
  const date = useMovementDate(today, editingMovement?.occurred_on, open);
  const [kind, setKind] = useState(editingMovement?.kind || 'expense');
  const [description, setDescription] = useState(editingMovement?.description || '');
  const [amount, setAmount] = useState(editingMovement?.amount || '');
  const [id, setId] = useState(requestId);
  const [state, action, pending] = useActionState(editingMovement ? editMovement : addMovement, { message: '', success: false });
  useEffect(() => {
    if (!state.success) return;
    setId(crypto.randomUUID());
    if (!editingMovement) {
      setDescription('');
      setAmount('');
      if (date.future) date.change(today);
    }
    onSuccess?.(state.message);
  }, [state]);
  useEffect(() => { onPendingChange?.(pending); }, [pending, onPendingChange]);
  return <form action={action} onChangeCapture={date.resetConfirmation} className={s.form} data-kind={kind} onReset={event => event.preventDefault()}>
    <fieldset disabled={pending} className={s.formFields}>
      <input type="hidden" name="request_id" value={id} />
      {editingMovement && <input type="hidden" name="movement_id" value={editingMovement.id} />}
      <MovementFields modal={modal} accounts={accounts} categories={categories} today={today} kind={kind} onKindChange={setKind} description={description} onDescriptionChange={setDescription} amount={amount} onAmountChange={setAmount} accountId={editingMovement?.account_id} destinationId={editingMovement?.destination_id} categoryId={editingMovement?.category_id} date={date} />
      {!accounts.some(a => kind === 'expense' || a.account_type !== 'credit') && <p className={s.message}>Crea una cuenta en Cuentas para empezar a registrar.</p>}
      <p className={`${s.message} ${state.success ? s.success : s.error}`} role="status">{modal && state.success ? '' : state.message}</p>
      <button disabled={pending || !accounts.length || (date.future && !date.confirmed)} className={s.save}>{pending ? 'Guardando…' : date.future ? 'Programar movimiento' : editingMovement ? 'Guardar cambios' : modal ? `Guardar ${kind === 'income' ? 'ingreso' : kind === 'transfer' ? 'transferencia' : 'gasto'}` : 'Guardar movimiento'} <span aria-hidden="true">{pending ? '· · ·' : '✓'}</span></button>
      {editingMovement && <button type="button" className={s.cancel} onClick={onCancel} disabled={pending}>Cancelar</button>}
      {!modal && <p className={s.formFoot}>Programa tus pagos en Pagos futuros.</p>}
    </fieldset>
  </form>;
}
