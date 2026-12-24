'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { PrivateMovement } from '@/app/privado/movements-table';
import { categoryIconFor, categoryToneFor } from '@/lib/category-icons.mjs';
import { categoryInsights, categorySlices, summaryCategories } from '@/lib/category-insights.mjs';
import { decimal, soles, toCents } from '@/lib/money.mjs';
import { formatPeriodRange, shiftMonth, summaryPeriod } from '@/lib/summary-period.mjs';
import type { CategoryItem } from './categories-section';
import { useFinancialPeriod } from './financial-period';
import CategoryIcon from './category-icon';
import CategoryRing, { segmentStyle, type Segment } from './category-ring';
import MovementModal from './movement-modal';
import palette from './category-color.module.css';
import s from './category-insights.module.css';

type ChartProps = { upcoming: PrivateMovement[]; categories: CategoryItem[]; movements: PrivateMovement[] };
type Kind = 'income' | 'expense';
type Breakdown = Segment & { movements: PrivateMovement[] };
type Slice = Omit<Breakdown, 'icon' | 'tone' | 'amountLabel' | 'shareLabel'> & { amount: bigint; share: number };

export function formatChartAmount(amount: bigint, currency: string) {
  const formatted = soles(decimal(amount));
  return currency === 'USD' ? formatted.replace(/^S\//, '$') : formatted;
}

export const monthLabel = (month: string, size: 'short' | 'long' = 'long') => new Intl.DateTimeFormat('es-PE', {
  month: size, year: 'numeric', timeZone: 'UTC',
}).format(new Date(month + '-01T12:00:00Z'));
const dayLabel = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function Chevron({ back = false }: { back?: boolean }) {
  return <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={back ? 'm12 5-5 5 5 5' : 'm8 5 5 5-5 5'} />
  </svg>;
}

export default function CategoryInsights(props: ChartProps) {
  return <><CategoryChart {...props} kind="expense" /><CategoryChart {...props} kind="income" /></>;
}

export function CategoryMonth({ allowFuture = false, label, month, setMonth, periodLabel }: {
  allowFuture?: boolean; label: string; month: string; setMonth: (month: string) => void; periodLabel: string;
}) {
  const { currentMonth } = useFinancialPeriod();
  const maxMonth = allowFuture ? '9999-12' : currentMonth;
  return <div className={s.month}>
    <button type="button" aria-label={`Mes anterior de ${label}`} disabled={month <= '0002-01'} onClick={() => setMonth(shiftMonth(month, -1))}><Chevron back /></button>
    <label title={periodLabel}>
      <span>{monthLabel(month)}</span>
      <span className={s.compactMonth}>{monthLabel(month, 'short')}</span>
      <input aria-label={`Mes de ${label}`} type="month" value={month} min="0002-01" max={maxMonth}
        onChange={event => { if (event.target.value && event.target.validity.valid) setMonth(event.target.value); }}
        onClick={event => { if ('showPicker' in event.currentTarget) { event.preventDefault(); event.currentTarget.showPicker(); } }}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.currentTarget.showPicker?.(); }
        }} />
    </label>
    <button type="button" aria-label={`Mes siguiente de ${label}`} disabled={month >= maxMonth} onClick={() => setMonth(shiftMonth(month, 1))}><Chevron /></button>
  </div>;
}

function CategoryChart({ upcoming, movements, categories, kind }: ChartProps & { kind: Kind }) {
  const period = useFinancialPeriod();
  const [month, setMonth] = useState(period.month);
  const [currency, setCurrency] = useState('PEN');
  const title = kind === 'income' ? 'Ingresos' : 'Gastos';
  const label = title.toLowerCase();
  const { start, end } = summaryPeriod(month, period.day);
  const periodLabel = period.day === 1 ? monthLabel(month) : formatPeriodRange(start, end);
  const future = month > period.currentMonth;
  const [includeUpcoming, setIncludeUpcoming] = useState(false);
  const canProject = month === period.currentMonth && upcoming.some(m =>
    m.kind === kind && (m.currency || 'PEN') === currency && m.occurred_on >= start && m.occurred_on <= end);
  const projected = future || (canProject && includeUpcoming);
  const data = useMemo(() => categoryInsights(
    future ? upcoming : projected ? [...movements, ...upcoming] : movements, month, currency, kind, period.day),
    [movements, upcoming, future, projected, month, currency, kind, period.day]);
  return <section className={`${s.dashboard} ${palette.scope}`} data-kind={kind} aria-labelledby={`insights-${kind}-title`}>
    <header className={s.header}>
      <h2 id={`insights-${kind}-title`}>
        <span className={s.arrow} aria-hidden="true">
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d={kind === 'expense' ? 'M5 19 19 5M6 5h13v13' : 'M19 5 5 19M18 19H5V6'} />
          </svg>
        </span>
        {title} por categoría
      </h2>
      <div className={s.filters}>
        <CategoryMonth allowFuture label={label} month={month} setMonth={value => { setMonth(value); setIncludeUpcoming(false); }} periodLabel={periodLabel} />
        <div className={s.currency} role="group" aria-label={`Moneda de los ${label}`}>
          {['PEN', 'USD'].map(item => <button type="button" key={item} aria-pressed={currency === item} onClick={() => { setCurrency(item); setIncludeUpcoming(false); }}>{item}</button>)}
        </div>
      </div>
    </header>
    {(period.day !== 1 || projected || canProject) && <p className={s.period}>
      {[projected && 'Proyección mensual', period.day !== 1 && periodLabel].filter(Boolean).join(' · ')}
      {canProject && <button type="button" className={s.projection} onClick={() => setIncludeUpcoming(!includeUpcoming)}>
        {projected ? 'Ver hasta hoy' : 'Ver proyección'}
      </button>}
    </p>}
    <Distribution categories={categories} data={data} kind={kind} currency={currency} periodLabel={projected ? 'Proyección · ' + periodLabel : periodLabel} />
  </section>;
}

type DistributionProps = {
  categories: CategoryItem[]; kind: Kind; currency: string; periodLabel: string;
  data: ReturnType<typeof categoryInsights>;
};

export function SummaryDistribution({ onChange, ...props }: DistributionProps & { onChange: (kind: Kind) => void }) {
  return <section id="summary-distribution" className={`${s.dashboard} ${s.compact} ${palette.scope}`}
    data-kind={props.kind} aria-labelledby="distribution-title">
    <header className={s.switchHeader}>
      <h2 id="distribution-title">Por categoría</h2>
      <div className={s.switcher} role="group" aria-label="Mostrar por categoría">
        {(['expense', 'income'] as const).map(kind => <button key={kind} type="button"
          aria-pressed={props.kind === kind} onClick={() => onChange(kind)}>
          {kind === 'expense' ? 'Gastos' : 'Ingresos'}
        </button>)}
      </div>
    </header>
    <Distribution {...props} compact />
  </section>;
}

function Distribution({ categories, kind, currency, data, periodLabel, compact = false }: DistributionProps & { compact?: boolean }) {
  const title = kind === 'income' ? 'Ingresos' : 'Gastos';
  const label = title.toLowerCase();
  const groups: Breakdown[] = useMemo(() => {
    const catalog = new Map<string, CategoryItem>();
    for (const category of categories) {
      if (category.kind !== kind) continue;
      catalog.set(category.id, category);
      catalog.set('name:' + category.name, category);
    }
    const displayed = compact ? summaryCategories(data.groups) : data.groups;
    return categorySlices(displayed, data.total).map((group: Slice) => {
      const category = group.key === 'summary:others'
        ? { name: group.name, icon: 'tag', color: 'slate' }
        : catalog.get(group.key) ?? { name: group.name };
      const shareLabel = group.share === 0 ? '< 0.01 %' : group.share === 100 && group.amount < data.total
        ? '> 99.99 %' : group.share.toLocaleString('es-PE') + ' %';
      return { ...group, icon: categoryIconFor(category), tone: categoryToneFor(category),
        amountLabel: formatChartAmount(group.amount, currency), shareLabel };
    });
  }, [categories, kind, currency, data, compact]);

  return <>
    <div className={s.sr} role="status">{title}, {periodLabel}, {formatChartAmount(data.total, currency)}</div>
    {groups.length
      ? <ChartBody key={periodLabel + currency + kind} compact={compact} groups={groups} count={data.count} total={formatChartAmount(data.total, currency)}
          kind={kind} currency={currency} period={periodLabel} />
      : <div className={s.empty}><CategoryIcon id={kind === 'expense' ? 'bag' : 'salary'} />
          <div><strong>Sin {label} este mes</strong><p>{periodLabel} · {currency}</p></div>
        </div>}
  </>;
}

function ChartBody({ groups, count, total, currency, period, kind, compact }: {
  compact: boolean;
  groups: Breakdown[]; count: number; total: string; currency: string; period: string; kind: Kind;
}) {
  const [highlight, setHighlight] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ key: string | null } | null>(null);
  const chart = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!window.IntersectionObserver) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '0px 0px -65px 0px' });
    observer.observe(chart.current!);
    return () => observer.disconnect();
  }, []);
  const active = groups.find(group => group.key === highlight);
  const selected = groups.find(group => group.key === detail?.key);
  function inspect(key: string | null) {
    setHighlight(null);
    setDetail({ key });
  }

  return <div className={s.body} ref={chart} data-visible={visible}>
    <CategoryRing groups={groups} total={total} count={count} active={active} preview={setHighlight} inspect={inspect} />
    <div className={s.ranking}>
      {!compact && <div className={s.rankingHeader}><h3>Ranking</h3><span>{groups.length} {groups.length === 1 ? 'categoría' : 'categorías'}</span></div>}
      <ol>
        {groups.map((group, index) => <li key={group.key}>
          <button type="button" className={s.row} data-active={active?.key === group.key}
            aria-haspopup="dialog" style={{ ...segmentStyle(group), '--delay': Math.min(index * 70, 280) + 'ms' } as CSSProperties}
            aria-label={`Ver movimientos de ${group.name}, ${group.amountLabel}, ${group.shareLabel}`}
            onPointerEnter={event => { if (event.pointerType !== 'touch') setHighlight(group.key); }}
            onPointerLeave={() => setHighlight(null)}
            onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setHighlight(group.key); }}
            onBlur={() => setHighlight(null)} onClick={() => inspect(group.key)}>
            <span className={s.badge}><CategoryIcon id={group.icon} /></span>
            <span className={s.line}>
              <span className={s.values}><strong>{group.name}</strong><small>{group.shareLabel}</small><b>{group.amountLabel}</b></span>
              <span className={s.track}><span style={{ width: (group.end - group.start) * 100 + '%' }} /></span>
            </span>
            <Chevron />
          </button>
        </li>)}
      </ol>
    </div>
    <MovementModal variant="insights" open={!!detail} onClose={() => setDetail(null)}
      heading={selected?.name ?? (kind === 'expense' ? 'Gastos del período' : 'Ingresos del período')}>
      {detail && <Details groups={selected ? [selected] : groups} selected={selected} period={period}
        total={selected?.amountLabel ?? total} currency={currency} />}
    </MovementModal>
  </div>;
}

type DetailGroup = Pick<Breakdown, 'key' | 'name' | 'tone' | 'icon' | 'shareLabel' | 'movements'>;

export function Details({ groups, selected, period, total, currency }: {
  groups: DetailGroup[]; selected?: DetailGroup; period: string; total: string; currency: string;
}) {
  const rows = groups.flatMap(group => group.movements.map(movement => ({ movement, group })))
    .sort((a, b) => b.movement.occurred_on.localeCompare(a.movement.occurred_on));
  return <div className={s.details}>
    <div className={s.summary} style={selected && segmentStyle(selected)}>
      <div><small>{period}</small><strong>{total}</strong></div>
      {selected && <b>{selected.shareLabel}</b>}
    </div>
    <ol aria-label="Movimientos del período">
      {rows.map(({ movement, group }) => <li key={movement.id} style={segmentStyle(group)}>
        <span className={s.badge}><CategoryIcon id={group.icon} /></span>
        <div>
          <strong>{movement.description || group.name}</strong>
          <small><time dateTime={movement.occurred_on}>{dayLabel.format(new Date(movement.occurred_on + 'T12:00:00Z'))}</time> · {movement.account_name}{(!selected || group.key === 'summary:others') && ' · ' + (movement.category_name || group.name)}</small>
        </div>
        <b>{formatChartAmount(toCents(movement.amount), currency)}</b>
      </li>)}
    </ol>
  </div>;
}
