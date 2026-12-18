'use client';

import { useState } from 'react';
import { soles } from '@/lib/money.mjs';
import { goalProgress } from '@/lib/goal-progress.mjs';
import type { SavingsGoal } from './goals-workspace';
import { useActionDialog, type DialogAction } from './use-action-dialog';
import MovementModal from './movement-modal';
import s from './goals-workspace.module.css';

export default function GoalContribution({ goal, accounts, save, demo, onSuccess }: {
  goal: SavingsGoal; accounts: { id: string; name: string }[];
  save: DialogAction; demo: boolean; onSuccess: (message: string) => void;
}) {
  const sources = accounts.filter(account => account.id !== goal.account_id);
  const [source, setSource] = useState(sources[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [requestId, setRequestId] = useState('');
  const { open, pending, error, show, close, submit } = useActionDialog(save, message => {
    setAmount('');
    setRequestId('');
    onSuccess(message);
  });
  if (!sources.length) return <span className={s.unavailable}>Crea otra cuenta para poder aportar.</span>;
  const current = goalProgress(goal);
  let preview = current;
  try { preview = goalProgress(goal, amount); } catch { /* Mantener el avance actual mientras se escribe. */ }

  return <>
    <button type="button" className={s.contribute} aria-haspopup="dialog" aria-label={'Aportar a ' + goal.name}
      onClick={() => { if (!requestId) setRequestId(crypto.randomUUID()); show(); }}>
      <span aria-hidden="true">+</span>Aportar
    </button>
    <MovementModal open={open} heading="Aportar a mi meta" pending={pending} onClose={close} demo={demo}>
      <form onSubmit={submit} aria-busy={pending} className={s.form}>
        <input type="hidden" name="goal_id" value={goal.id} />
        <input type="hidden" name="request_id" value={requestId} />
        <fieldset disabled={pending}>
          <div className={s.projection}>
            <h3>{goal.name}</h3>
            <div className={s.preview} aria-live="polite">
              <span>{preview.amount === current.amount ? 'Ahorrado' : 'Con este aporte'} <b>{soles(preview.amount)}</b></span>
              <strong>{preview.label}</strong>
            </div>
            <div className={s.track} aria-hidden="true"><span style={{ width: preview.progress + '%' }} /></div>
          </div>
          <label>Tu aporte (S/)<input name="amount" required type="text" inputMode="decimal" maxLength={14}
            pattern="[0-9]+([.][0-9]{1,2})?" placeholder="0.00" value={amount}
            onChange={event => setAmount(event.target.value.replace(',', '.'))} /></label>
          <div className={s.fields}>
            <label>Desde<select name="account_id" required value={source} onChange={event => setSource(event.target.value)}>
              {sources.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}
            </select></label>
            <label>Hacia<input value={goal.account_name} readOnly /></label>
          </div>
          <p>Se registrará una transferencia entre tus cuentas.</p>
          <p role="alert">{error}</p>
          <button className={s.contribute} disabled={!requestId}>{pending ? 'Guardando…' : 'Confirmar aporte'}</button>
        </fieldset>
      </form>
    </MovementModal>
  </>;
}
