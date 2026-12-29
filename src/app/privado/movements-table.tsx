'use client';

import { useFinancialPeriod } from '@/components/financial-period';
import { currentSummaryMonth } from '@/lib/summary-period.mjs';
import { useActionState, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { soles } from '@/lib/money.mjs';
import s from '@/components/movements.module.css';
import d from './movements-dashboard.module.css';
import MovementForm from './movement-form';
import { removeMovement } from './actions';
import type { MovementAccount, MovementCategory } from '@/components/movement-fields';

import HistoryCategoryIcon from '@/components/history-category-icon';

export type PrivateMovement = { id: string; currency?: string; kind: string; description: string; occurred_on: string; amount: string; account_id: string; destination_id: string | null; category_id?: string | null; account_type?: string; destination_type?: string | null; account_name: string; destination_name: string | null; category_icon?: string | null; category_color?: string | null; category_name: string | null };
const kinds: Record<string, string> = { income: 'Ingreso', expense: 'Gasto', transfer: 'Transferencia' };
const movementLabel = (m: PrivateMovement) => m.kind === 'transfer' && m.destination_type === 'credit' ? 'Pago de tarjeta' : kinds[m.kind] || m.kind;
const icons: Record<string, string> = { income: '↙', expense: '↗', transfer: '↔' };
const dateName = (date: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-PE', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

const typeFilters = [
  ['all', 'Todos'], ['income', 'Ingresos'], ['expense', 'Gastos'], ['transfer', 'Transferencias y pagos'],
];
const normalizeSearch = (value: string) => value.toLocaleLowerCase('es-PE').normalize('NFD').replace(/\u0301/g, '');
const shortDate = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function movementAmount(m: PrivateMovement) {
  const amount = soles(m.amount);
  return m.currency === 'USD' ? amount.replace('S/', 'US$') : amount;
}

function movementSign(m: PrivateMovement, accountContext?: string) {
  if (m.kind === 'income' || (m.kind === 'transfer' && m.destination_id === accountContext)) return '+';
  if (m.kind === 'expense' || (m.kind === 'transfer' && m.account_id === accountContext)) return '−';
  return '';
}

function Icon({ path }: { path: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>;
}

function MovementRow({ movement: m, accountContext, children }: {
  movement: PrivateMovement; accountContext?: string; children: ReactNode;
}) {
  const transfer = m.kind === 'transfer';
  const credit = m.account_type === 'credit';
  const amount = movementSign(m, accountContext) + movementAmount(m);
  return <li className={amount.length > 12 ? `${d.row} ${d.wideAmount}` : d.row} data-kind={m.kind}>
    <div className={d.symbol} aria-hidden="true">
      {!transfer && m.category_name ? <HistoryCategoryIcon movement={m} /> : <span>{icons[m.kind]}</span>}
    </div>
    <div className={d.copy}>
      <strong>{m.description}</strong>
      {transfer || !m.category_name ? movementLabel(m) : <><span className={s.srOnly}>{movementLabel(m)} · </span>{m.category_name}</>}
    </div>
    <div className={d.account}>
      <Icon path={credit ? 'M3 8h18M5 5h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2 10h3' : 'M18 8V4L5 6q-2 .3-2 3v9q0 2 2 2h14q2 0 2-2V10q0-2-2-2H4m17 4h-5a2 2 0 0 0 0 4h5'} />
      <span>{credit && 'Tarjeta · '}{m.account_name}{transfer && <> → {m.destination_name || 'Cuenta de destino'}</>}</span>
    </div>
    <time dateTime={m.occurred_on}>{shortDate.format(new Date(m.occurred_on + 'T00:00:00Z'))}</time>
    <b className={d.amount}>{amount}</b>
    {children}
  </li>;
}

export default function MovementsTable({ movements, upcoming = [], demo = false, notice, accounts = [], categories = [], today = '', accountContext, readOnly = false }: { movements: PrivateMovement[]; upcoming?: PrivateMovement[]; demo?: boolean; notice?: string; accounts?: MovementAccount[]; categories?: MovementCategory[]; today?: string; accountContext?: string; readOnly?: boolean }) {
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const period = useFinancialPeriod();
  const { day, currentMonth, selectedMonth } = period;
  const [accountMonth, setAccountMonth] = useState(selectedMonth ?? (day > 1 ? currentMonth : 'all'));
  const month = accountContext ? accountMonth : period.allMovements ? 'all' : period.month;
  const scheduled = upcoming.filter(item => month === 'all' || currentSummaryMonth(item.occurred_on, day) === month);
  const [editing, setEditing] = useState<PrivateMovement | null>(null);
  const [editPending, setEditPending] = useState(false);
  const [removing, setRemoving] = useState<PrivateMovement | null>(null);
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<{ movement: PrivateMovement; button: HTMLButtonElement; top: number; right: number } | null>(null);

  useEffect(() => {
    if (!menu) return;
    const close = () => menuRef.current?.hidePopover();
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [menu]);

  function openDialog(select: (movement: PrivateMovement) => void) {
    if (!menu) return;
    menuRef.current?.hidePopover();
    menu.button.focus({ preventScroll: true });
    select(menu.movement);
  }

  const editDialog = useRef<HTMLDialogElement>(null);
  const removeDialog = useRef<HTMLDialogElement>(null);
  const [removeState, removeAction, removePending] = useActionState((_previous: { message: string; success: boolean }, form: FormData) => removeMovement(form), { message: '', success: false });
  useEffect(() => { if (editing) editDialog.current?.showModal(); }, [editing]);
  useEffect(() => { if (removing) removeDialog.current?.showModal(); }, [removing]);
  useEffect(() => { if (removeState.success) { removeDialog.current?.close(); setRemoving(null); } }, [removeState]);
  const months = useMemo(() => accountContext ? [...new Set([currentMonth, ...(accountMonth === 'all' ? [] : [accountMonth]),
    ...movements.map(m => currentSummaryMonth(m.occurred_on, day)),
  ])].sort().reverse() : [], [accountContext, movements, currentMonth, accountMonth, day]);
  const search = normalizeSearch(query.trim());
  const filtered = useMemo(() => movements.filter(m => {
    const text = normalizeSearch(`${m.description} ${m.account_name} ${m.destination_name || ''} ${m.category_name || ''}`);
    return text.includes(search) && (kind === 'all' || kind === m.kind) && (month === 'all' || currentSummaryMonth(m.occurred_on, day) === month);
  }).sort((a, b) => b.occurred_on.localeCompare(a.occurred_on)), [movements, search, kind, month, day]);
  const hasFilters = !!query || kind !== 'all' || month !== 'all';
  function resetFilters() {
    setQuery('');
    setKind('all');
    if (accountContext) setAccountMonth('all');
    else period.setAllMovements(true);
  }
  async function exportExcel() {
    if (exporting) return;
    setExporting(true); setExportError('');
    try {
      const { movementsExcel } = await import('@/lib/movements-excel.mjs');
      const bytes = await movementsExcel(filtered.map(m => ({ ...m, currency: m.currency || accounts.find(a => a.id === m.account_id)?.currency || 'PEN' })));
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      const link = document.createElement('a'); link.href = url; link.download = demo ? 'movimientos-demo.xlsx' : 'mis-movimientos.xlsx';
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setExportError('No pudimos exportar. Inténtalo de nuevo.'); }
    finally { setExporting(false); }
  }
  function movementRow(m: PrivateMovement) {
    return <MovementRow key={m.id} movement={m} accountContext={accountContext}>
      {!demo && !readOnly && <button type="button" className={d.options} popoverTarget={menuId}
        aria-label={`Opciones de ${m.description}`} onClick={event => {
          const button = event.currentTarget;
          const rect = button.getBoundingClientRect();
          setMenu({ movement: m, button, top: rect.bottom + 116 <= window.innerHeight ? rect.bottom : Math.max(8, rect.top - 116), right: window.innerWidth - rect.right });
        }}>
        <Icon path="M12 5v.5M12 12v.5M12 19v.5" />
      </button>}
    </MovementRow>;
  }
  return <div className={d.dashboard}>
    <section aria-labelledby="ledger-title">
      <div className={d.heading}>
        {accountContext ? <h2 id="ledger-title">Movimientos de esta cuenta</h2> : <h1 id="ledger-title" tabIndex={-1}>Movimientos</h1>}
        {demo && !accountContext && <small role="status">{notice || 'Demo · Se reinicia al recargar'}</small>}
        <button className={d.export} onClick={exportExcel} disabled={exporting || !filtered.length}
          aria-label={exporting ? 'Exportando Excel' : 'Exportar Excel con los filtros actuales'}>
          <span><Icon path="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4" /></span>
          {exporting ? 'Exportando…' : <span><span className={d.longLabel}>Exportar </span>Excel</span>}
        </button>
      </div>
      {exportError && <p role="alert">{exportError}</p>}
      {scheduled.length > 0 && <details className={d.upcoming} open>
        <summary>Movimientos futuros ({scheduled.length})</summary>
        <p>Contarán desde la fecha indicada en Lima. El saldo actual y el Excel solo incluyen movimientos hasta hoy.</p>
        <ul className={d.list} aria-label="Movimientos futuros">{scheduled.map(movementRow)}</ul>
      </details>}
      <div className={d.panel}>
        <div className={d.controls} data-ledger={!accountContext}>
          <label className={d.search}>
            <Icon path="M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6" />
            <input type="search" aria-label="Buscar movimientos" value={query} onChange={event => setQuery(event.target.value)}
              placeholder="Descripción, cuenta o categoría" />
          </label>
          {accountContext && <label className={d.month}>
            <Icon path="M7 3v4m10-4v4M3 10h18M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3Z" />
            <select aria-label="Mes" value={month} onChange={event => setAccountMonth(event.target.value)}>
              <option value="all">Todos los meses</option>
              {months.map(value => <option key={value} value={value}>{dateName(`${value}-01`, { month: 'short', year: 'numeric' })}</option>)}
            </select>
          </label>}
          <select className={d.typeSelect} aria-label="Tipo de movimiento" value={kind} onChange={event => setKind(event.target.value)}>
            {typeFilters.map(([value, label]) => <option key={value} value={value}>{value === 'all' ? 'Todos los tipos' : value === 'transfer' ? 'Transf. y pagos' : label}</option>)}
          </select>
          <div className={d.types} role="group" aria-label="Filtrar por tipo de movimiento">
            {typeFilters.map(([value, label]) => <button key={value} data-kind={value} aria-pressed={kind === value} onClick={() => setKind(value)}>
              {value !== 'all' && <span aria-hidden="true">{icons[value]}</span>}{label}
            </button>)}
          </div>
          <div className={d.results}>
            <span role="status">{filtered.length} {filtered.length === 1 ? 'movimiento' : 'movimientos'}</span>
            {hasFilters && <button type="button" onClick={resetFilters} aria-label="Limpiar filtros">Limpiar <span aria-hidden="true">×</span></button>}
          </div>
        </div>
        {filtered.length ? <ul className={d.list} aria-label="Historial">
          {filtered.map(movementRow)}
        </ul> : <div className={d.empty}>
          <Icon path="M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6M7 10h6" />
          <h3>{movements.length ? 'Sin resultados' : scheduled.length ? 'Sin movimientos hasta hoy' : 'Aún no hay movimientos'}</h3>
          {movements.length > 0 && hasFilters && <button onClick={resetFilters}>Ver todos</button>}
        </div>}
      </div>
    </section>
    {!demo && !readOnly && <div id={menuId} ref={menuRef} popover="auto" role="group" aria-label="Acciones del movimiento"
      className={d.menu} style={{ top: menu?.top, right: menu?.right }} onToggle={event => { if (event.newState === 'closed') setMenu(null); }}>
      <button type="button" onClick={() => openDialog(setEditing)}><Icon path="m15 5 4 4M4 20l5-1L21 7l-4-4L5 15Z" />Editar</button>
      <button type="button" onClick={() => openDialog(setRemoving)}><Icon path="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" />Eliminar</button>
    </div>}
    <dialog ref={editDialog} aria-label="Editar movimiento" className={s.editDialog}
      onClose={() => setEditing(null)} onCancel={event => { if (editPending) event.preventDefault(); }}>
      {editing && <div className={s.editSurface}>
        <div className={s.dialogHeading}>
          <h2>Editar movimiento</h2>
          <button type="button" className={s.dialogClose} disabled={editPending} onClick={() => editDialog.current?.close()} aria-label="Cerrar edición">×</button>
        </div>
        <MovementForm key={editing.id} accounts={accounts} categories={categories} today={today} requestId={crypto.randomUUID()} modal
          editingMovement={{ ...editing, category_id: editing.category_id ?? null }} onPendingChange={setEditPending}
          onSuccess={() => editDialog.current?.close()} onCancel={() => editDialog.current?.close()} />
      </div>}
    </dialog>
    <dialog ref={removeDialog} className={s.deleteDialog} aria-labelledby="delete-title" aria-describedby="delete-record" onClose={() => setRemoving(null)} onCancel={event => { if (removePending) event.preventDefault(); }}>
      {removing && <div className={s.deleteSurface}>
        <div className={s.deleteArtwork} aria-hidden="true"><span className={s.deleteOrbit} /><span className={s.deleteSpark}>✦</span><span className={s.deleteIcon}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3m3 0-.7 12a2 2 0 0 1-2 1.8H8.7a2 2 0 0 1-2-1.8L6 7m4 4v6m4-6v6" /></svg></span><span className={s.deleteSparkSmall}>✧</span></div>
        <h2 id="delete-title">¿Eliminar movimiento?</h2>
        <div className={s.deleteRecord} id="delete-record"><span className={`${s.deleteRecordIcon} ${s[removing.kind]}`} aria-hidden="true">{icons[removing.kind]}</span><div><strong>{removing.description}</strong><small>{kinds[removing.kind]} · {dateName(removing.occurred_on, { day: 'numeric', month: 'short', year: 'numeric' })}</small></div><b>{movementAmount(removing)}</b></div>
        {removeState.message && !removeState.success && <p className={s.deleteError} role="alert">{removeState.message}</p>}
        <form action={removeAction}><input type="hidden" name="movement_id" value={removing.id} /><div className={s.deleteActions}><button type="button" className={s.keepButton} onClick={() => removeDialog.current?.close()} disabled={removePending} autoFocus>Conservar movimiento</button><button type="submit" className={s.deleteButton} disabled={removePending}>{removePending ? 'Eliminando…' : 'Sí, eliminar'}</button></div></form>
      </div>}
    </dialog>
  </div>;
}
