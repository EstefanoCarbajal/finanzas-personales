'use client';

import type { CategoryItem } from '@/components/categories-section';
import palette from '@/components/category-color.module.css';
import { expenseCategoryColors, expenseGradient, neutralCategoryColor } from '@/lib/category-insights.mjs';
import SelectedAvatar from '@/components/selected-avatar';
import HistoryCategoryIcon from '@/components/history-category-icon';
import MovementModal from '@/components/movement-modal';
import { useMemo, useState, useTransition } from 'react';
import { decimal, soles, toCents } from '@/lib/money.mjs';
import type { PrivateMovement } from './movements-table';
import s from './monthly-summary.module.css';

import { currentSummaryMonth, shiftMonth, summaryPeriod } from '@/lib/summary-period.mjs';
const rangeFormatter = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
function formatRange(start: string, end: string) {
  return rangeFormatter.formatRange(new Date(start + 'T00:00:00Z'), new Date(end + 'T00:00:00Z'));
}
const monthName = (value: string, showYear = true) => new Intl.DateTimeFormat('es-PE', { month: 'long', year: showYear ? 'numeric' : undefined, timeZone: 'UTC' }).format(new Date(`${value}-01T00:00:00Z`));
type Props = { categories: CategoryItem[]; movements: PrivateMovement[]; today: string; initialDay: number; saveDay: (day: number) => Promise<{ success: boolean; message: string }>; balance: string; demo?: boolean; onRegister?: () => void; onViewMovements?: () => void; initialBalanceHidden?: boolean; saveBalanceHidden?: (hidden: boolean) => Promise<{ success: boolean; message: string }> };

export default function MonthlySummary({ categories, movements, today, initialDay, saveDay, balance, demo = false, onRegister, onViewMovements, initialBalanceHidden = false, saveBalanceHidden }: Props) {
  const [day, setDay] = useState(initialDay);
  const currentMonth = currentSummaryMonth(today, day);
  const [month, setMonth] = useState<string>(currentMonth);
  const { start, end } = summaryPeriod(month, day);
  const [savingDay, startSaveDay] = useTransition();
  const [dayError, setDayError] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(day);
  const previewMonth = currentSummaryMonth(today, draft);
  const preview = summaryPeriod(previewMonth, draft);
  function openEditor() {
    setDraft(day);
    setDayError('');
    setEditing(true);
  }
  function changeDay(next: number) {
    setDayError('');
    startSaveDay(async () => {
      try {
        const result = await saveDay(next);
        if (!result.success) { setDayError(result.message); return; }
        setDay(next);
        setMonth(currentSummaryMonth(today, next));
        setEditing(false);
      } catch { setDayError('No se pudo guardar el inicio del mes. Inténtalo de nuevo.'); }
    });
  }
  const [balanceHidden, setBalanceHidden] = useState(initialBalanceHidden);
  const [visibilityPending, startVisibility] = useTransition();
  const [visibilityError, setVisibilityError] = useState('');
  function toggleBalance() {
    const next = !balanceHidden;
    setBalanceHidden(next);
    setVisibilityError('');
    if (saveBalanceHidden) startVisibility(async () => {
      try {
        const result = await saveBalanceHidden(next);
        if (!result.success) { setBalanceHidden(!next); setVisibilityError(result.message); }
      } catch { setBalanceHidden(!next); setVisibilityError('No pudimos guardar la preferencia. Inténtalo de nuevo.'); }
    });
  }
  const totals = useMemo(() => {
    let income = BigInt(0), expense = BigInt(0);
    const colors = expenseCategoryColors(categories);
    const byCategory = new Map<string, { key: string; name: string; amount: bigint; color: string }>();
    const activity = movements.filter(m => m.occurred_on >= start && m.occurred_on <= end);
    for (const movement of activity) {
      const amount = toCents(movement.amount);
      if (movement.kind === 'income') income += amount;
      else if (movement.kind === 'expense') {
        expense += amount;
        const name = movement.category_name || 'Otros';
        const key = movement.category_id || `name:${name}`;
        const group = byCategory.get(key) ?? { key, name, amount: BigInt(0), color: colors.get(key) ?? neutralCategoryColor };
        group.amount += amount;
        byCategory.set(key, group);
      }
    }
    const sorted = [...byCategory.values()].sort((a, b) => a.amount > b.amount ? -1 : a.amount < b.amount ? 1 : 0);
    const grouped = sorted.length > 6 ? [...sorted.slice(0, 5), {
      key: 'summary:others', name: 'Otras categorías', color: neutralCategoryColor,
      amount: sorted.slice(5).reduce((sum, item) => sum + item.amount, BigInt(0)),
    }] : sorted;
    const scale = income > expense ? income : expense;
    return {
      income: decimal(income), expense: decimal(expense), net: decimal(income - expense),
      incomeShare: scale ? Number(income * BigInt(10000) / scale) / 100 : 0,
      expenseShare: scale ? Number(expense * BigInt(10000) / scale) / 100 : 0,
      positive: income >= expense,
      categories: grouped.map(({ name, amount, color, key }) => ({ name, color, key, amount: decimal(amount), share: expense ? Number(amount * BigInt(10000) / expense) / 100 : 0 })),
      recent: [...activity].sort((a, b) => b.occurred_on.localeCompare(a.occurred_on)).slice(0, 4),
    };
  }, [movements, categories, start, end]);
  const gradient = expenseGradient(totals.categories);
  return <div className={`${s.summary} ${palette.scope}`}>
    <section className={s.hero} aria-labelledby="balance-title">
      <div className={s.heroCopy}>
        <div className={s.balanceHeading}>
          <h2 id="balance-title">Saldo en cuentas</h2>
          <button type="button" className={s.visibilityToggle} onClick={toggleBalance} disabled={visibilityPending} aria-pressed={balanceHidden} aria-label={balanceHidden ? 'Mostrar saldo en cuentas' : 'Ocultar saldo en cuentas'}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{balanceHidden && <path d="M3 3l18 18"/>}</svg>
            {balanceHidden ? 'Mostrar' : 'Ocultar'}
          </button>
        </div>
        <span role="status">{visibilityError}</span>
        <strong className={s.heroAmount} aria-live="polite">{balanceHidden ? '••••••' : soles(balance)}</strong>
        <p>Dinero acumulado · Sin incluir la línea de crédito</p>
        <button className={s.cta} onClick={onRegister} aria-haspopup="dialog"><span aria-hidden="true">＋</span> Registrar movimiento</button>
      </div>
      <div className={s.orbit} aria-hidden="true"><div className={s.orbitInner} /><span className={s.spark}>✦</span><div className={s.koala}><SelectedAvatar />{balanceHidden && <svg className={s.sunglasses} viewBox="0 0 100 100" fill="none"><path d="M24 49h52l-2 9c-.6 4-3.8 6-8 6h-7c-4 0-6.6-2-7-6h-4c-.4 4-3 6-7 6h-7c-4.2 0-7.4-2-8-6Z" fill="#172d2b" stroke="#e7f7cb" strokeWidth="1.5" strokeLinejoin="round"/><path d="m31 52 5 5m23-5 5 5" stroke="#a9d5c5" strokeWidth="1.5" strokeLinecap="round" opacity=".8"/><path d="M23 50h-4m62 0h-4" stroke="#172d2b" strokeWidth="3" strokeLinecap="round"/></svg>}</div><span className={s.orbitPlus}>＋</span></div>
    </section>
    <section aria-labelledby="month-title">
      <div className={s.sectionHeading}>
        <h2 id="month-title">Resumen mensual</h2>
        <div className={s.monthControl} role="group" aria-label="Navegación mensual">
          <button type="button" className={s.monthTrigger} title="Ajustar período" aria-haspopup="dialog" aria-expanded={editing} aria-label={`Ajustar período de ${monthName(month)}`} onClick={openEditor}>
            <svg className={s.monthCalendar} width="44" height="46" viewBox="0 0 44 46" fill="none" aria-hidden="true">
              <rect x="4" y="8" width="36" height="35" rx="8" fill="var(--theme-line)" />
              <rect x="4" y="5" width="36" height="35" rx="8" fill="var(--theme-surface)" stroke="var(--theme-shade)" />
              <path d="M4 13a8 8 0 0 1 8-8h20a8 8 0 0 1 8 8v3H4Z" fill="var(--theme-accent)" />
              <path d="M13 3v6m18-6v6" stroke="var(--theme-ink)" strokeWidth="3" strokeLinecap="round" />
              <path d="M12 22h3m5 0h3m5 0h3m-19 9h3m5 0h3" stroke="var(--theme-muted)" strokeWidth="3" strokeLinecap="round" />
              <rect x="26" y="27" width="8" height="8" rx="2.5" fill="var(--theme-strong)" />
            </svg>
            <span className={s.monthText}>
              <span className={s.monthTitle}><strong>{monthName(month, false)}</strong><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg></span>
              <small aria-live="polite">{formatRange(start, end)}</small>
            </span>
          </button>
          <div className={s.monthArrows}>
            <button type="button" aria-label="Ver mes anterior" onClick={() => setMonth(value => shiftMonth(value, -1))}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>
            </button>
            <button type="button" aria-label="Ver mes siguiente" disabled={month >= currentMonth} onClick={() => setMonth(value => shiftMonth(value, 1))}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg>
            </button>
          </div>
        </div>
      </div>
      <MovementModal open={editing} onClose={() => setEditing(false)} pending={savingDay} heading="Ajustar período" variant="period">
        <fieldset disabled={savingDay} className={s.periodEditor}>
          <legend>¿Cuándo empieza tu mes?</legend>
          <div className={s.periodModes}>
            <label><input type="radio" name="summary-mode" checked={draft === 1} onChange={() => setDraft(1)} /><span><b>Mes calendario</b><small>Del primero al último día del mes</small></span></label>
            <label><input type="radio" name="summary-mode" checked={draft !== 1} onChange={() => setDraft(day > 1 ? day : 25)} /><span><b>Según mi día de pago</b><small>Elijo el día en que empieza mi mes</small></span></label>
          </div>
          {draft > 1 && <label className={s.dayField}>Día de inicio <select value={draft} onChange={event => setDraft(Number(event.target.value))}>
            {Array.from({ length: 30 }, (_, index) => index + 2).map(value => <option key={value} value={value}>{value}</option>)}
          </select></label>}
          {draft >= 29 && <small>En meses más cortos se usa el último día disponible.</small>}
          <div className={s.preview} aria-live="polite" aria-atomic="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 11h18" /></svg>
            <div><small>Resumen de {monthName(previewMonth)}</small><strong>{formatRange(preview.start, preview.end)}</strong></div>
          </div>
          {dayError && <p className={s.periodError} role="alert">{dayError}</p>}
          <div className={s.periodActions}>
            <button type="button" onClick={() => setEditing(false)}>Cancelar</button>
            <button type="button" className={s.applyPeriod} disabled={day === draft} onClick={() => changeDay(draft)}>{savingDay ? 'Guardando…' : 'Guardar período'}</button>
          </div>
        </fieldset>
      </MovementModal>
      <div className={s.metrics}>
        <article className={s.metric}><div className={s.metricLabel}><span className={s.inIcon} aria-hidden="true">↙</span>Ingresos</div><strong>{soles(totals.income)}</strong><div className={s.bar}><i style={{ width: `${totals.incomeShare}%` }} /></div></article>
        <article className={`${s.metric} ${s.expenseMetric}`}><div className={s.metricLabel}><span className={s.outIcon} aria-hidden="true">↗</span>Gastos</div><strong>{soles(totals.expense)}</strong><div className={`${s.bar} ${s.expenseBar}`}><i style={{ width: `${totals.expenseShare}%` }} /></div></article>
        <article className={`${s.metric} ${s.net} ${!totals.positive ? s.negative : ''}`}><div className={s.metricLabel}><span aria-hidden="true">✧</span>Balance</div><strong>{soles(totals.net)}</strong><small>Ingresos − gastos</small><span className={s.netDecoration} aria-hidden="true">{totals.positive ? '↗' : '↘'}</span></article>
      </div>
    </section>
    <div className={s.details}>
      <section className={s.card} aria-labelledby="expenses-title"><div className={s.cardHeading}><h2 id="expenses-title">Gastos por categoría</h2><span className={s.cardIcon} aria-hidden="true">◔</span></div>
        {totals.categories.length ? <><div className={s.chartArea}><div className={s.donut} style={{ background: `conic-gradient(${gradient})` }} role="img" aria-label={`Gastos del mes: ${soles(totals.expense)}. Distribución detallada a continuación.`}><div><span>Total gastado</span><strong>{soles(totals.expense)}</strong></div></div></div><ul className={s.legend}>{totals.categories.map(item => <li key={item.key}><span className={s.categoryName}><i style={{ background: item.color }} />{item.name}</span><strong>{soles(item.amount)}</strong><span>{item.share.toLocaleString('es-PE', { maximumFractionDigits: 1 })}%</span></li>)}</ul></> : <div className={s.empty}><span aria-hidden="true">◌</span><h3>Sin gastos este mes</h3></div>}
      </section>
      <section className={s.card} aria-labelledby="recent-title"><div className={s.cardHeading}><h2 id="recent-title">Últimos movimientos</h2>{demo ? <button className={s.textLink} aria-label="Ver todos los movimientos" onClick={onViewMovements}>Ver todos ↗</button> : <a className={s.textLink} aria-label="Ver todos los movimientos" href="/privado?seccion=movimientos">Ver todos ↗</a>}</div>
        {totals.recent.length ? <ul className={s.activity}>{totals.recent.map(item => <li key={item.id}><span className={`${s.activityIcon} ${item.kind === 'income' ? s.inIcon : item.kind === 'transfer' ? s.transferIcon : s.outIcon}`} aria-hidden="true">{item.kind === 'income' ? '↙' : item.kind === 'transfer' ? '↔' : '↗'}</span><div><strong>{item.description}</strong><small>{item.kind !== 'transfer' && item.category_name && <HistoryCategoryIcon movement={item} />}{item.kind === 'transfer' ? 'Transferencia' : item.category_name || (item.kind === 'income' ? 'Ingreso' : 'Gasto')} · {new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${item.occurred_on}T00:00:00Z`))}</small></div><b className={item.kind === 'income' ? s.incomeAmount : item.kind === 'expense' ? s.expenseAmount : ''}>{item.kind === 'income' ? '+' : item.kind === 'expense' ? '−' : ''}{soles(item.amount)}</b></li>)}</ul> : <div className={s.empty}><span aria-hidden="true">↔</span><h3>Sin movimientos este mes</h3><button className={s.textLink} onClick={onRegister} aria-haspopup="dialog">Registrar movimiento ＋</button></div>}
      </section>
    </div>
  </div>;
}
