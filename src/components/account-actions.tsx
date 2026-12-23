'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { prepareAdjustment } from '@/lib/adjustment-policy.mjs';
import { decimal, adjustmentCents } from '@/lib/money.mjs';
import { walletMoney } from './wallet-money';
import type { Account } from './accounts-workspace';
import s from './account-actions.module.css';
import { BANK_GROUPS } from '@/lib/banks.mjs';

export type AccountMutationResult = { success: boolean; message: string };
export type AdjustmentInput = { accountId: string; requestId: string; expectedBalance: string; balance: string; reason: string };
export type AdjustAccount = (input: AdjustmentInput) => Promise<AccountMutationResult>;
export type Adjustment = { account_id: string; request_id: string; previous_balance: string; new_balance: string; reason: string | null; created_at: string };

export function formattedDifference(previous: string, next: string, currency?: string) {
  const difference = adjustmentCents(previous, next);
  const negative = difference < BigInt(0);
  return (negative ? '− ' : '+ ') + walletMoney(decimal(negative ? -difference : difference), currency);
}

export type RenameAccount = (id: string, name: string, bankCode: string) => Promise<AccountMutationResult>;
export type RemoveAccount = (id: string) => Promise<AccountMutationResult>;

export default function AccountActions({ account, balance, reserved, adjust, disabled, rename, remove, onBusy, onResult }: {
  account: Account; balance: string; reserved: string; adjust: AdjustAccount; disabled: boolean; rename: RenameAccount; remove: RemoveAccount;
  onBusy: (busy: boolean) => void; onResult: (message: string, removedId?: string) => void;
}) {
  const menuId = useId(), titleId = useId(), descriptionId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const backdrop = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [mode, setMode] = useState<'edit' | 'adjust' | 'delete' | null>(null);
  const [draft, setDraft] = useState<AdjustmentInput | null>(null);
  let preview = '', validation = '';
  if (mode === 'adjust' && draft) {
    try {
      const value = prepareAdjustment(balance, reserved, draft);
      preview = formattedDifference(balance, value.new_balance, account.currency);
    } catch (error) { validation = (error as Error).message; }
  }
  const [name, setName] = useState(account.name);
  const [bank, setBank] = useState(account.bank_code || 'BCP');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => menu.current?.hidePopover();
    window.addEventListener('scroll', close, true); window.addEventListener('resize', close);
    return () => { window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close); };
  }, [menuOpen]);
  useEffect(() => {
    if (!mode) return;
    const node = dialog.current!;
    const overflow = document.body.style.overflow;
    node.showModal(); document.body.style.overflow = 'hidden';
    if (mode === 'delete') cancel.current?.focus(); else nameInput.current?.focus();
    return () => { node.close(); document.body.style.overflow = overflow; trigger.current?.focus({ preventScroll: true }); };
  }, [mode]);

  function open(nextMode: 'edit' | 'adjust' | 'delete') {
    if (nextMode === 'adjust') setDraft({ accountId: account.id, requestId: crypto.randomUUID(), expectedBalance: balance, balance: '', reason: '' });
    menu.current?.hidePopover(); setName(account.name); setBank(account.bank_code || 'BCP'); setMessage(''); setMode(nextMode);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (pending || !mode) return;
    if (validation) { setMessage(validation); return; }
    setPending(true); onBusy(true); setMessage('');
    try {
      const result = mode === 'adjust' ? await adjust(draft!)
        : mode === 'edit' ? await rename(account.id, name, bank) : await remove(account.id);
      if (result.success) { setMode(null); onResult(result.message, mode === 'delete' ? account.id : undefined); } else setMessage(result.message);
    } catch { setMessage('No pudimos guardar el cambio. Inténtalo otra vez.'); }
    finally { setPending(false); onBusy(false); }
  }

  return <div className={s.actions} data-account-actions="" onPointerDown={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()}>
    <button ref={trigger} type="button" popoverTarget={menuId} aria-expanded={menuOpen} aria-label={`Opciones de ${account.name}`} disabled={disabled || pending} className={s.trigger} onClick={() => {
      const rect = trigger.current!.getBoundingClientRect();
      setPosition({ top: Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - 185)), left: Math.max(12, Math.min(rect.right - 190, window.innerWidth - 202)) });
    }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v.5M12 12v.5M12 19v.5" strokeWidth="3.5" /></svg></button>
    <div id={menuId} ref={menu} popover="auto" role="group" aria-label={`Acciones de ${account.name}`} className={s.menu} style={{ '--menu-top': `${position.top}px`, '--menu-left': `${position.left}px` } as CSSProperties} onToggle={event => setMenuOpen(event.newState === 'open')}>
      <button type="button" onClick={() => open('adjust')}><span aria-hidden="true">±</span>Ajustar saldo</button>
      <button type="button" onClick={() => open('edit')}><span aria-hidden="true">✎</span>Editar cuenta</button>
      <button type="button" className={s.dangerItem} onClick={() => open('delete')}><span aria-hidden="true">×</span>Eliminar cuenta</button>
    </div>
    <dialog ref={dialog} className={s.dialog} aria-labelledby={titleId} aria-describedby={mode === 'delete' ? descriptionId : undefined} aria-busy={pending} onCancel={event => { event.preventDefault(); if (!pending) setMode(null); }} onPointerDown={event => { backdrop.current = event.target === event.currentTarget; }} onClick={event => { if (backdrop.current && event.target === event.currentTarget && !pending) setMode(null); backdrop.current = false; }}>
      <div className={s.surface}>
        <header className={s.header}><span className={`${s.symbol} ${mode === 'delete' ? s.removeSymbol : ''}`} aria-hidden="true">{mode === 'delete' ? '−' : mode === 'adjust' ? '±' : '✎'}</span><h2 id={titleId}>{mode === 'delete' ? '¿Eliminar cuenta?' : mode === 'adjust' ? 'Ajustar saldo' : 'Editar cuenta'}</h2><button type="button" aria-label="Cerrar opciones de cuenta" disabled={pending} onClick={() => setMode(null)}>×</button></header>
        <div className={s.accountPreview}><span aria-hidden="true">▱</span><div><strong>{account.name}</strong><small>{mode === 'adjust' && 'Saldo actual · '}{walletMoney(balance, account.currency)}</small></div></div>
        <form onSubmit={submit}>
          {mode === 'adjust' && draft ? <div className={s.editFields}>
            <label className={s.nameLabel}>Nuevo saldo total ({account.currency || 'PEN'})
              <input ref={nameInput} required inputMode="decimal" autoComplete="off" placeholder="0.00" disabled={pending}
                value={draft.balance} aria-describedby={descriptionId} onChange={event => {
                  setMessage(''); setDraft({ ...draft, balance: event.target.value.replace(',', '.') });
                }} />
            </label>
            <div className={s.adjustPreview} aria-live="polite">
              <div><span>Diferencia</span><strong>{preview || '—'}</strong></div>
              {reserved !== '0.00' && <small>El saldo total incluye {walletMoney(reserved, account.currency)} en alcancías.</small>}
            </div>
            <label className={s.nameLabel}>Motivo (opcional)
              <input maxLength={180} disabled={pending} placeholder="Ej. Recuento de efectivo" value={draft.reason}
                onChange={event => setDraft({ ...draft, reason: event.target.value })} />
            </label>
            <p id={descriptionId} className={s.adjustHint}>Se guardará en el historial de ajustes de esta cuenta, sin registrar ingresos ni gastos.</p>
          </div> : mode === 'edit' ? <div className={s.editFields}>
            <label className={s.nameLabel}>Nombre<input ref={nameInput} name="name" aria-label="Nuevo nombre de cuenta" maxLength={80} required value={name} disabled={pending} onChange={event => setName(event.target.value)} /></label>
            <label className={s.nameLabel}>Banco<select name="bank_code" aria-label="Banco de la cuenta" required value={bank} disabled={pending} onChange={event => setBank(event.target.value)}><option value="">Selecciona tu banco</option>{BANK_GROUPS.map(group => <optgroup key={group.label} label={group.label}>{group.options.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</optgroup>)}</select></label>
          </div> : <p id={descriptionId} className={s.description}>Solo puedes eliminar cuentas sin ajustes, movimientos, metas, pagos ni alcancías asociados.</p>}
          <p className={s.message} role="status">{message}</p>
          <div className={s.footer}><button ref={cancel} type="button" disabled={pending} onClick={() => setMode(null)}>{mode === 'delete' ? 'Conservar cuenta' : 'Cancelar'}</button><button type="submit" disabled={pending} className={mode === 'delete' ? s.deleteButton : s.saveButton}>{pending ? 'Guardando…' : mode === 'delete' ? 'Eliminar cuenta' : mode === 'adjust' ? 'Confirmar ajuste' : 'Guardar cambios'}</button></div>
        </form>
      </div>
    </dialog>
  </div>;
}
