'use client';

import { useFinancialPeriod } from '@/components/financial-period';
import type { CategoryItem } from '@/components/categories-section';
import palette from '@/components/category-color.module.css';
import { SummaryDistribution, formatChartAmount } from '@/components/category-insights';
import { monthlyOverview, ratioPercent } from '@/lib/category-insights.mjs';
import SelectedAvatar from '@/components/selected-avatar';
import HistoryCategoryIcon from '@/components/history-category-icon';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from 'react';
import { soles, toCents } from '@/lib/money.mjs';
import type { MovementAccount } from '@/components/movement-fields';
import MovementsWorkspace from '@/components/movements-workspace';
import MovementsTable, { type PrivateMovement } from './movements-table';
import s from './monthly-summary.module.css';

import { formatPeriodRange, summaryPeriod } from '@/lib/summary-period.mjs';
type Props = { accounts?: MovementAccount[]; categories: CategoryItem[]; movements: PrivateMovement[]; upcoming: PrivateMovement[]; today: string; balances: Record<string, { cash: string }>; demo?: boolean; onRegister?: () => void; notice?: string; initialBalanceHidden?: boolean; saveBalanceHidden?: (hidden: boolean) => Promise<{ success: boolean; message: string }> };

export default function MonthlySummary({ accounts, categories, movements, upcoming, today, balances, demo = false, onRegister, notice, initialBalanceHidden = false, saveBalanceHidden }: Props) {
  const { day, month, selectMonth, viewingMovements, showMovements, revision } = useFinancialPeriod();
  const viewAll = useRef<HTMLButtonElement>(null);
  const wasViewing = useRef(false);
  useLayoutEffect(() => {
    if (wasViewing.current && !viewingMovements) {
      viewAll.current?.focus({ preventScroll: true });
      viewAll.current?.scrollIntoView({ block: 'center' });
    }
    wasViewing.current = viewingMovements;
  }, [viewingMovements]);
  useEffect(() => {
    // A private movement action can refresh the current history entry.
    if (!demo && viewingMovements && !window.history.state?.summaryDetail) {
      window.history.replaceState({ ...window.history.state, summaryDetail: 'movimientos' }, '');
    }
  }, [demo, viewingMovements, movements, upcoming]);
  const [projection, setProjection] = useState<number | null>(null);
  const includeUpcoming = projection === revision;
  const { start, end } = summaryPeriod(month, day);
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
  const [selectedCurrency, setSelectedCurrency] = useState('PEN');
  const hasDollars = movements.some(m => m.currency === 'USD') || upcoming.some(m => m.currency === 'USD');
  const currency = hasDollars ? selectedCurrency : 'PEN';
  const totals = useMemo(() => monthlyOverview(movements, upcoming, month, currency, day, today, includeUpcoming),
    [movements, upcoming, month, currency, day, today, includeUpcoming]);
  const periodLabel = (totals.projected ? 'Proyección · ' : '') + formatPeriodRange(start, end);
  const net = totals.income.total - totals.expense.total;
  const largest = net >= 0 ? totals.income.total : totals.expense.total;
  if (viewingMovements) return <MovementsWorkspace>
    {!demo && notice && <p className="notice" role="status">{notice}</p>}
    <MovementsTable movements={movements} upcoming={upcoming} accounts={accounts} categories={categories}
      today={today} demo={demo} notice={notice} />
  </MovementsWorkspace>;

  return <>
  <section className="page-heading" id="resumen"><h1>Tu resumen</h1></section>
  {demo && <div className="demo-note">Datos de ejemplo · Los cambios se reinician al recargar.</div>}
  <p className="notice" role="status">{notice}</p>
  <div className={`${s.summary} ${palette.scope}`}>
    <section className={s.hero} aria-labelledby="balance-title">
      <div className={s.heroCopy}>
        <div className={s.balanceHeading}>
          <h2 id="balance-title">{totals.projected ? 'Saldo actual en cuentas' : 'Saldo en cuentas'}</h2>
          <button type="button" className={s.visibilityToggle} onClick={toggleBalance} disabled={visibilityPending} aria-pressed={balanceHidden} aria-label={balanceHidden ? 'Mostrar saldo en cuentas' : 'Ocultar saldo en cuentas'}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{balanceHidden && <path d="M3 3l18 18"/>}</svg>
            {balanceHidden ? 'Mostrar' : 'Ocultar'}
          </button>
        </div>
        <span role="status">{visibilityError}</span>
        <strong className={s.heroAmount} aria-live="polite">{balanceHidden ? '••••••' : soles(balances.PEN?.cash ?? '0.00')}</strong>
        <p>{balanceHidden ? 'US$ ••••••' : soles(balances.USD?.cash ?? '0.00').replace('S/', 'US$')}</p>
        <button className={s.cta} onClick={onRegister} aria-haspopup="dialog"><span aria-hidden="true">＋</span> Registrar movimiento</button>
      </div>
      <div className={s.orbit} aria-hidden="true"><div className={s.orbitInner} /><span className={s.spark}>✦</span><div className={s.koala}><SelectedAvatar />{balanceHidden && <svg className={s.sunglasses} viewBox="0 0 100 100" fill="none"><path d="M24 49h52l-2 9c-.6 4-3.8 6-8 6h-7c-4 0-6.6-2-7-6h-4c-.4 4-3 6-7 6h-7c-4.2 0-7.4-2-8-6Z" fill="#172d2b" stroke="#e7f7cb" strokeWidth="1.5" strokeLinejoin="round"/><path d="m31 52 5 5m23-5 5 5" stroke="#a9d5c5" strokeWidth="1.5" strokeLinecap="round" opacity=".8"/><path d="M23 50h-4m62 0h-4" stroke="#172d2b" strokeWidth="3" strokeLinecap="round"/></svg>}</div><span className={s.orbitPlus}>＋</span></div>
    </section>
    <section aria-labelledby="month-title">
      <div className={s.sectionHeading}>
        <div className={s.monthHeading}>
          <h2 id="month-title">{totals.projected ? 'Proyección mensual' : 'Resumen mensual'}</h2>
          {hasDollars && <div className={s.currency} role="group" aria-label="Moneda del resumen mensual">
            {['PEN', 'USD'].map(code => <button type="button" key={code} aria-pressed={code === currency}
              onClick={() => setSelectedCurrency(code)}>{code}</button>)}
          </div>}
        </div>
      </div>
      {(totals.future || totals.scheduledCount > 0) && <div className={s.forecast}>
        <div role="status">
          <strong>{totals.scheduledCount === 1 ? '1 movimiento programado' : totals.scheduledCount + ' movimientos programados'}</strong>
          <span>{totals.projected ? 'La proyección no cambia tu saldo actual.' : 'El resumen muestra solo lo registrado hasta hoy.'}</span>
        </div>
        {totals.future
          ? <button type="button" onClick={() => selectMonth(null)}>Volver al mes actual</button>
          : <button type="button" onClick={() => setProjection(includeUpcoming ? null : revision)}>{includeUpcoming ? 'Ver hasta hoy' : 'Ver proyección'}</button>}
      </div>}
      <div className={s.metrics}>
        {(['income', 'expense'] as const).map(type => {
          const isIncome = type === 'income';
          const label = isIncome ? 'Ingresos' : 'Gastos';
          const amount = formatChartAmount(totals[type].total, currency);
          const target = `summary-${type}`;
          return <button type="button" key={type} className={`${s.metric} ${!isIncome ? s.expenseMetric : ''}`}
            aria-controls={target} aria-label={`Ver ${label.toLowerCase()} por categoría, ${amount}`}
            onClick={() => {
              const chart = document.getElementById(target);
              chart?.focus({ preventScroll: true });
              chart?.scrollIntoView({ block: 'start' });
            }}>
            <span className={s.metricLabel}>
              <span className={isIncome ? s.inIcon : s.outIcon} aria-hidden="true">{isIncome ? '↙' : '↗'}</span>
              {label}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 3a9 9 0 1 0 11 11H10ZM14 3v7h7a9 9 0 0 0-7-7Z" />
              </svg>
            </span>
            <strong>{amount}</strong>
            <span className={s.bar} aria-hidden="true">
              <i key={month + currency + day} style={{ width: ratioPercent(totals[type].total, largest) + '%' }} />
            </span>
          </button>;
        })}
        <article className={`${s.metric} ${s.net} ${net < 0 ? s.negative : ''}`}>
          <div className={s.metricLabel}><span aria-hidden="true">✧</span>Balance</div>
          <strong>{formatChartAmount(net, currency)}</strong>
          <span className={s.netDecoration} aria-hidden="true">{net >= 0 ? '↗' : '↘'}</span>
        </article>
      </div>
    </section>
    <div className={s.details}>
      {(['income', 'expense'] as const).map(kind =>
        <SummaryDistribution key={kind} categories={categories} kind={kind} currency={currency}
          data={totals[kind]} periodLabel={periodLabel} />)}
    </div>
    <section className={s.card} aria-labelledby="recent-title">
      <div className={s.cardHeading}>
        <h2 id="recent-title">{totals.future ? 'Próximos movimientos' : totals.projected ? 'Movimientos del mes' : 'Últimos movimientos'}</h2>
        <button ref={viewAll} type="button" className={s.textLink} aria-label="Ver todos los movimientos"
          onClick={() => showMovements(true)}>Ver todos ↗</button>
      </div>
      {totals.recent.length ? <ul className={s.activity}>
        {totals.recent.map(item => <li key={item.id}>
          <span className={`${s.activityIcon} ${item.kind === 'income' ? s.inIcon : item.kind === 'transfer' ? s.transferIcon : s.outIcon}`} aria-hidden="true">
            {item.kind === 'income' ? '↙' : item.kind === 'transfer' ? '↔' : '↗'}
          </span>
          <div>
            <strong>{item.description}</strong>
            <small>
              {item.occurred_on > today && 'Programado · '}
              {item.kind !== 'transfer' && item.category_name && <HistoryCategoryIcon movement={item} />}
              {item.kind === 'transfer' ? 'Transferencia' : item.category_name || (item.kind === 'income' ? 'Ingreso' : 'Gasto')}
              {' · '}{new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${item.occurred_on}T00:00:00Z`))}
            </small>
          </div>
          <b className={item.kind === 'income' ? s.incomeAmount : item.kind === 'expense' ? s.expenseAmount : ''}>
            {item.kind === 'income' ? '+' : item.kind === 'expense' ? '−' : ''}{formatChartAmount(toCents(item.amount), currency)}
          </b>
        </li>)}
      </ul> : <div className={s.empty}>
        <span aria-hidden="true">↔</span>
        <h3>{totals.future ? 'Sin movimientos programados' : 'Sin movimientos este mes'}</h3>
        <button className={s.textLink} onClick={onRegister} aria-haspopup="dialog">Registrar movimiento ＋</button>
      </div>}
    </section>
  </div>
  </>;
}
