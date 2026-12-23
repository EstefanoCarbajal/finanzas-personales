'use client';

import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { walletMoney } from './wallet-money';
import type { Account } from './accounts-workspace';
import s from './accounts.module.css';
import bankStyle from './account-bank.module.css';
import AccountIllustration from './account-illustration';
import AccountActions, { type AdjustAccount, type RenameAccount, type RemoveAccount } from './account-actions';

export default function AccountCards({ accounts, balances, allocations, saveOrder, toggleSummaryAccount, adjustAccount, renameAccount, removeAccount, onOpenAccount, reordering }: { accounts: Account[]; balances: Record<string, string>; allocations: Record<string, { free: string; reserved: string }>; saveOrder: (ids: string[]) => Promise<{ success: boolean; message: string }>; toggleSummaryAccount: (id: string, selected: boolean) => Promise<{ success: boolean; message: string }>; adjustAccount: AdjustAccount; renameAccount: RenameAccount; removeAccount: RemoveAccount; onOpenAccount: (id: string) => void; reordering: boolean }) {
  const [order, setOrder] = useState<string[]>(() => [...accounts].sort((a, b) => (a.sort_order ?? Infinity) - (b.sort_order ?? Infinity)).map(account => account.id));
  const [dragging, setDragging] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [saving, setSaving] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; pointerId: number; x: number; y: number; lastX: number; lastY: number; left: number; top: number; active: boolean } | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const latestOrder = useRef(order);
  const savedOrder = useRef(order);
  const savingRef = useRef(false);
  const mutationRef = useRef(false);
  const [mutating, setMutating] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const removedFocus = useRef<string | null>(null);
  const [focusRevision, setFocusRevision] = useState(0);
  const sortHelpId = useId();
  const ordered = [...order.map(id => accounts.find(account => account.id === id)).filter((account): account is Account => !!account), ...accounts.filter(account => !order.includes(account.id))];

  function move(id: string, target: string) {
    if (id === target) return;
    const ids = [...latestOrder.current.filter(item => accounts.some(account => account.id === item)), ...accounts.filter(account => !latestOrder.current.includes(account.id)).map(account => account.id)];
    const from = ids.indexOf(id), to = ids.indexOf(target);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    ids.splice(to, 0, id);
    latestOrder.current = ids;
    setOrder(ids);
    const name = accounts.find(account => account.id === id)?.name;
    setAnnouncement(`${name} ahora está en la posición ${to + 1} de ${ids.length}.`);
  }

  async function persist() {
    const ids = latestOrder.current;
    if (ids.join(',') === savedOrder.current.join(',')) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const result = await saveOrder(ids);
      if (!result.success) throw new Error(result.message);
      savedOrder.current = ids;
      setAnnouncement('');
    } catch (error) {
      latestOrder.current = savedOrder.current;
      setOrder(savedOrder.current);
      setAnnouncement(error instanceof Error ? error.message : 'No pudimos guardar el orden.');
    } finally { savingRef.current = false; setSaving(false); }
  }

  async function toggleSummary(id: string, selected: boolean) {
    if (savingRef.current || mutationRef.current || toggling) return;
    mutationRef.current = true;
    setMutating(true);
    setToggling(id);
    try {
      const result = await toggleSummaryAccount(id, selected);
      if (!result.success) throw new Error(result.message);
      setAnnouncement('');
    } catch (error) { setAnnouncement(error instanceof Error ? error.message : 'No pudimos actualizar el resumen.'); }
    finally { mutationRef.current = false; setMutating(false); setToggling(null); }
  }

  function step(index: number, direction: number) {
    const target = ordered[index + direction];
    if (!target || savingRef.current || mutationRef.current || drag.current) return;
    move(ordered[index].id, target.id);
    void persist();
  }

  function updateOffset() {
    const current = drag.current;
    const card = grid.current?.querySelector<HTMLElement>(`[data-account-card="${current?.id}"]`);
    if (!current?.active || !card || !grid.current) return;
    const left = Math.min(Math.max(0, current.left + current.lastX - current.x), grid.current.clientWidth - card.offsetWidth);
    const top = Math.min(Math.max(0, current.top + current.lastY - current.y), grid.current.clientHeight - card.offsetHeight);
    setOffset({ x: left - card.offsetLeft, y: top - card.offsetTop });
  }

  useLayoutEffect(() => { updateOffset(); }, [order, dragging]);
  useLayoutEffect(() => {
    if (removedFocus.current && !accounts.some(account => account.id === removedFocus.current)) {
      grid.current?.querySelector<HTMLElement>('[data-account-card], summary')?.focus({ preventScroll: true });
      removedFocus.current = null;
    }
  }, [accounts, focusRevision]);

  function start(event: PointerEvent<HTMLElement>, id: string) {
    if (event.button !== 0 || !event.isPrimary || savingRef.current || mutationRef.current || drag.current || (event.target instanceof Element && event.target.closest('button, [data-account-actions]'))) return;
    event.currentTarget.focus({ preventScroll: true });
    drag.current = { id, pointerId: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, left: event.currentTarget.offsetLeft, top: event.currentTarget.offsetTop, active: false };
    // Capture on the stable grid so DOM reordering never interrupts the gesture.
    grid.current?.setPointerCapture(event.pointerId);
  }

  function track(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    current.lastX = event.clientX; current.lastY = event.clientY;
    if (!current.active && Math.hypot(current.lastX - current.x, current.lastY - current.y) < 6) return;
    if (!current.active) { current.active = true; setDragging(current.id); }
    const target = document.elementsFromPoint(event.clientX, event.clientY).map(element => element.closest<HTMLElement>('[data-account-card]')).find(card => card?.dataset.accountCard !== current.id && card?.dataset.accountCard);
    if (target?.dataset.accountCard) move(current.id, target.dataset.accountCard);
    updateOffset();
  }

  function finish(cancelled = false) {
    const current = drag.current;
    if (!current) return;
    drag.current = null; setDragging(null); setOffset({ x: 0, y: 0 });
    if (grid.current?.hasPointerCapture(current.pointerId)) grid.current.releasePointerCapture(current.pointerId);
    if (cancelled) { latestOrder.current = savedOrder.current; setOrder(savedOrder.current); }
    else if (current.active) void persist();
  }

  return <>
    <div ref={grid} data-account-grid className={s.accountGrid} onPointerMove={track} onPointerUp={() => finish()} onPointerCancel={() => finish(true)} onLostPointerCapture={() => finish(true)}>
      {ordered.map((account, index) => {
        const amount = balances[account.id] || '0.00';
        const { free: freeAmount, reserved } = allocations[account.id];
        const bankLabel = account.bank_code || 'Sin banco';
        const selected = account.summary_selected !== false;
        return <article data-selected={selected} data-account-card={account.id} data-bank={account.bank_code || ''} key={account.id} role="group" tabIndex={0} aria-label={`Cuenta ${account.name}, ${bankLabel}`} aria-roledescription={reordering ? 'Cuenta ordenable' : undefined} aria-disabled={saving || mutating || undefined} aria-describedby={sortHelpId} onPointerDown={event => { if (reordering && ordered.length > 1) start(event, account.id); }} onClick={event => { if (!reordering && !savingRef.current && !mutationRef.current && !(event.target instanceof Element && event.target.closest('button, [data-account-actions]'))) onOpenAccount(account.id); }} style={dragging === account.id ? { '--drag-x': `${offset.x}px`, '--drag-y': `${offset.y}px` } as CSSProperties : undefined} className={`${s.accountCard} ${bankStyle.palette} ${reordering ? s.reordering : ''} ${dragging === account.id ? s.dragging : ''}`} onKeyDown={event => {
            if (event.target !== event.currentTarget) return;
            if (event.key === 'Escape' && drag.current) { event.preventDefault(); finish(true); return; }
            if (!reordering && (event.key === ' ' || event.key === 'Enter')) { event.preventDefault(); if (!savingRef.current && !mutationRef.current) onOpenAccount(account.id); return; }
            if (!reordering) return;
            const direction = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : 0;
            if (!direction) return;
            event.preventDefault();
            step(index, direction);
          }}>
          <AccountIllustration cash={!account.bank_code} />
          <div className={s.accountCopy}>
            <h3 title={account.name}>{account.name}</h3>
            <span>{bankLabel}</span>
          </div>
          {reordering ? <div className={s.stepButtons}>
            {ordered.length > 1 && <>
              <button type="button" aria-label={`Subir cuenta ${account.name}`} disabled={saving || index === 0} onClick={() => step(index, -1)}>↑</button>
              <button type="button" aria-label={`Bajar cuenta ${account.name}`} disabled={saving || index === ordered.length - 1} onClick={() => step(index, 1)}>↓</button>
            </>}
          </div> : <div className={s.cardControls}>
            <button type="button" className={s.brandMark} title={selected ? 'Quitar del saldo seleccionado' : 'Añadir al saldo seleccionado'}
              aria-label={`${selected ? 'Quitar' : 'Añadir'} ${account.name} ${selected ? 'del' : 'al'} total de cuentas`}
              aria-pressed={selected} disabled={saving || mutating || !!dragging} onPointerDown={event => event.stopPropagation()}
              onClick={event => { event.stopPropagation(); void toggleSummary(account.id, !selected); }}>
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d={toggling === account.id ? 'M5 10h.5m4.5 0h.5m4.5 0h.5' : selected ? 'm4 10 4 4 8-9' : 'M4 10h12m-6-6v12'} />
              </svg>
            </button>
            <AccountActions account={account} balance={amount} reserved={reserved} adjust={adjustAccount} disabled={saving || mutating || !!dragging}
              rename={renameAccount} remove={removeAccount} onBusy={busy => { mutationRef.current = busy; setMutating(busy); }}
              onResult={(message, removedId) => { setAnnouncement(message); if (removedId) { removedFocus.current = removedId; setFocusRevision(value => value + 1); } }} />
          </div>}
          <div className={s.figures}>
            <strong className={`${s.accountBalance} ${freeAmount.startsWith('-') ? s.negative : ''}`}>
              {walletMoney(freeAmount, account.currency)}
            </strong>
            {reserved !== '0.00' && <span className={s.reserved}>{walletMoney(reserved, account.currency)} en alcancías</span>}
          </div>
          {!reordering && <svg className={s.chevron} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>}
          {reordering && ordered.length > 1 && <span className={s.moveHint} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M8 12V5a2 2 0 0 1 4 0v5-3a2 2 0 0 1 4 0v4-2a2 2 0 0 1 4 0v5c0 4-2.5 7-6.5 7h-1c-2 0-3.3-.7-4.5-2L4 15a2 2 0 0 1 3-2.5L8 14" /></svg></span>}
        </article>;
      })}
    </div>
    <span id={sortHelpId} className={s.srOnly}>{reordering ? (ordered.length > 1 ? 'Arrastra la tarjeta o usa las flechas para ordenar dentro del banco. Escape cancela el arrastre.' : 'Usa las flechas del banco para moverlo.') : 'Pulsa Enter para ver movimientos, ajustes y alcancías.'}</span>
    <p className={s.orderNote} role="status" aria-live="polite">{saving ? 'Guardando orden…' : announcement}</p>
  </>;
}
