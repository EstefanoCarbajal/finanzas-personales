'use client';

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import type { PrivateMovement } from '@/app/privado/movements-table';
import { categoryIconFor, categoryToneFor } from '@/lib/category-icons.mjs';
import { budgetProgress, monthlyBudgets } from '@/lib/monthly-budgets.mjs';
import { decimal, soles } from '@/lib/money.mjs';
import { formatPeriodRange, summaryPeriod } from '@/lib/summary-period.mjs';
import BudgetControls, { type ManageBudget } from './budget-controls';
import type { CategoryItem } from './categories-section';
import CategoryIcon from './category-icon';
import { CategoryMonth, Details, monthLabel } from './category-insights';
import { useFinancialPeriod } from './financial-period';
import MovementModal from './movement-modal';
import catalog from './categories.module.css';
import palette from './category-color.module.css';
import charts from './category-insights.module.css';
import s from './category-budgets.module.css';

type Limit = { id: string; category_id: string; month_start: string; amount: string };
type Budget = Limit & { used: bigint; movements: PrivateMovement[] };
export type BudgetProps = {
  limits: Limit[];
  save: (form: FormData) => Promise<{ success: boolean; message: string }>;
  manage: ManageBudget;
};
type Props = BudgetProps & { categories: CategoryItem[]; movements: PrivateMovement[]; demo: boolean };

export default function CategoryBudgets({ limits, categories, movements, save, manage, demo }: Props) {
  const period = useFinancialPeriod();
  const [month, setMonth] = useState(period.month);
  const [detail, setDetail] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const { start, end } = summaryPeriod(month, period.day);
  const label = period.day === 1 ? monthLabel(month) : formatPeriodRange(start, end);
  const expenses = categories.filter(category => category.kind === 'expense');
  const catalogById = new Map(expenses.map(category => [category.id, category]));
  const budgets: Budget[] = useMemo(() => monthlyBudgets(limits, movements, month, period.day),
    [limits, movements, month, period.day]);
  const selected = budgets.find(item => item.id === detail);
  const category = selected && catalogById.get(selected.category_id);
  const group = selected && category && {
    key: category.id, name: category.name, icon: categoryIconFor(category), tone: categoryToneFor(category),
    movements: selected.movements, shareLabel: budgetProgress(selected.amount, selected.used).label + ' utilizado',
  };

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  return <section className={`${charts.dashboard} ${palette.scope} ${s.panel}`} aria-labelledby="budget-heading">
    <header className={charts.header}>
      <h2 id="budget-heading" tabIndex={-1}>
        <span className={charts.arrow} aria-hidden="true"><Wallet /></span>Tus presupuestos
      </h2>
      <div className={`${charts.filters} ${s.tools}`}>
        <CategoryMonth label="presupuestos" month={month} periodLabel={label}
          setMonth={next => { setMonth(next); setNotice(''); }} />
        <BudgetForm key={month} month={month} label={label} categories={expenses}
          budgets={budgets} save={save} demo={demo} onSuccess={setNotice} />
      </div>
    </header>
    {period.day !== 1 && <p className={charts.period}>{label}</p>}
    <p role="status" className={catalog.status}>{notice}</p>
    {budgets.length ? <div className={s.grid}>
      {budgets.map((budget, index) => {
        const category = catalogById.get(budget.category_id);
        if (!category) return null;
        const { remaining, status, progress, label } = budgetProgress(budget.amount, budget.used);
        const balance = soles(remaining);
        const spent = soles(decimal(budget.used));
        const limit = soles(budget.amount);
        return <article className={`${s.card} ${palette.tone}`} key={budget.id} data-tone={categoryToneFor(category)}
          data-status={status} style={{ '--delay': Math.min(index, 4) * 75 + 'ms' } as CSSProperties}>
          <header className={s.top}>
            <span className={s.badge}><CategoryIcon id={categoryIconFor(category)} /></span>
            <h3>{category.name}</h3>
            <BudgetControls budget={{ id: budget.id, amount: budget.amount, category_name: category.name }} manage={manage} demo={demo} onSuccess={setNotice} />
          </header>
          <div className={s.body}>
            <Gauge name={category.name} progress={progress} label={label} />
            <div className={s.value} data-length={balance.length > 15 ? 'long' : balance.length > 11 ? 'medium' : undefined}>
              <span>{status === 'over' ? 'Exceso' : 'Disponible'}</span>
              <strong>{balance}</strong>
              {status !== 'normal' && <b>{status === 'over' ? 'Límite superado' : status === 'full' ? 'Límite alcanzado' : 'Cerca del límite'}</b>}
            </div>
          </div>
          <button type="button" className={s.spending} disabled={!budget.movements.length}
            aria-label={`Gastos de ${category.name}, ${spent} de ${limit}`} aria-haspopup="dialog" onClick={() => setDetail(budget.id)}>
            <span>Gastado</span><span><b>{spent}</b> de <span>{limit}</span></span>
            {!!budget.movements.length && <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 4 4 4-4 4" /></svg>}
          </button>
        </article>;
      })}
    </div> : <div className={s.empty}>
      <span aria-hidden="true"><Wallet /></span>
      <div><strong>Sin presupuestos este mes</strong><p>{expenses.length ? 'Elige una categoría y fija un límite de gasto en soles.' : 'Crea una categoría de gasto para empezar.'}</p></div>
    </div>}
    <MovementModal variant="insights" open={!!group} onClose={() => setDetail(null)} heading={group?.name}>
      {group && selected && <Details groups={[group]} selected={group} period={label} total={soles(decimal(selected.used))} currency="PEN" />}
    </MovementModal>
  </section>;
}

function Gauge({ name, progress, label }: { name: string; progress: number; label: string }) {
  const gradient = useId();
  return <div className={s.gauge} role="progressbar" aria-label={'Presupuesto de ' + name}
    aria-valuenow={progress} aria-valuetext={label + ' utilizado'} aria-valuemin={0} aria-valuemax={100}>
    <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <defs><linearGradient id={gradient} x2="0.75" y2="1">
        <stop stopColor="var(--light)" /><stop offset="1" stopColor="var(--paint)" />
      </linearGradient></defs>
      <circle cx="50" cy="50" r="48" stroke="currentColor" strokeLinecap="round" opacity=".42" strokeDasharray="1 5.28" />
      <circle cx="50" cy="50" r="38" stroke="currentColor" opacity=".13" strokeWidth="11" />
      {progress > 0 && <g transform="rotate(-90 50 50)">
        <circle className={s.arc} cx="50" cy="50" r="38" pathLength="100" stroke={`url(#${gradient})`}
          strokeWidth="11" strokeLinecap="round" strokeDasharray="100 100" strokeDashoffset={100 - progress} />
        <circle className={s.tip} cx="88" cy="50" r="3" fill="var(--paper)" style={{ transform: `rotate(${progress * 3.6}deg)` }} />
      </g>}
    </svg>
    <strong data-long={label.length > 4}>{label.length > 5 ? '>9999%' : label}</strong>
  </div>;
}

function Wallet() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 7V5a2 2 0 0 0-2.4-2L5 5.4A2.5 2.5 0 0 0 3 8v10a3 3 0 0 0 3 3h13a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H4" />
    <path d="M21 11h-5a3 3 0 0 0 0 6h5m-5-3h.1" />
  </svg>;
}

function BudgetForm({ month, label, categories, budgets, save, demo, onSuccess }: Pick<Props, 'categories' | 'save' | 'demo'> & {
  month: string; label: string; budgets: Budget[]; onSuccess: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [amount, setAmount] = useState('');
  const [choice, setChoice] = useState('');
  const busy = useRef(false);
  const byCategory = new Map(budgets.map(budget => [budget.category_id, budget]));
  const category = categories.find(item => item.id === choice) ??
    categories.find(item => !byCategory.has(item.id)) ?? categories[0];
  const existing = category && byCategory.get(category.id);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !category) return;
    const form = new FormData(event.currentTarget);
    busy.current = true;
    setPending(true);
    setError('');
    try {
      const result = await save(form);
      if (!result.success) return setError(result.message);
      setOpen(false);
      setAmount('');
      setChoice('');
      onSuccess(result.message);
    } catch {
      setError('No pudimos guardar. Conservamos tus datos para reintentar.');
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return <>
    <button type="button" className={`${catalog.newCategoryButton} ${s.add}`} title="Añadir presupuesto" aria-label="Añadir presupuesto"
      aria-haspopup="dialog" onClick={() => { setChoice(category?.id ?? ''); setOpen(true); setError(''); }}>
      <span aria-hidden="true">+</span><b>Añadir presupuesto</b>
    </button>
    <MovementModal open={open} demo={demo} heading="Añadir o ajustar presupuesto" pending={pending} onClose={() => setOpen(false)}>
      <form className={s.form} onSubmit={submit} aria-busy={pending}>
        <input type="hidden" name="month" value={month} />
        <fieldset disabled={pending}>
          <label>Categoría de gasto
            <select name="category_id" required value={category?.id ?? ''} onChange={event => setChoice(event.target.value)}>
              {!category && <option value="">Crea una categoría primero</option>}
              {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className={`${s.amount} ${palette.tone}`} data-tone={categoryToneFor(category ?? {})}>
            <span>Límite mensual · {label}</span>
            <span><b>S/</b><input name="amount" data-long={amount.length > 9} type="text" inputMode="decimal" pattern="[0-9]+([.][0-9]{1,2})?"
              maxLength={14} required placeholder="0.00" value={amount} onChange={event => setAmount(event.target.value.replace(',', '.'))} /></span>
            {category && <CategoryIcon id={categoryIconFor(category)} />}
          </label>
          {existing && <p>Se reemplazará el límite actual de {soles(existing.amount)}.</p>}
          <p role="alert">{error}</p>
          <button className={catalog.save} disabled={!category}>{pending ? 'Guardando…' : 'Guardar presupuesto'}<span aria-hidden="true">✓</span></button>
        </fieldset>
      </form>
    </MovementModal>
  </>;
}
