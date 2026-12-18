'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { GiftIcon, RewardArt, rewardStyle, Trophy } from './habit-art';
import { CreateItem, Redeem } from './habit-dialogs';
import type { DialogAction } from './use-action-dialog';
import catalog from './categories.module.css';
import palette from './category-color.module.css';
import s from './habits-board.module.css';

export type Habit = { id: string; name: string };
export type Reward = { id: string; name: string; cost_points: number };
export type HabitData = {
  habits: Habit[];
  history: { habit_id: string; completed_on: string; points: number }[];
  rewards: Reward[];
  points: number; earned: number; spent: number; redeemedThisWeek: boolean;
};
export const shiftHabitDay = (value: string, offset: number) => {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};
const dateFormat = (date: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-PE', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
const number = (value: number) => value.toLocaleString('es-PE');

const habitIcons = [
  { match: /agua/i, tone: 'blue', shape: <path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11ZM9 14a3 3 0 0 0 3 3" /> },
  { match: /pasos|caminar/i, tone: 'coral', shape: <><path d="m9 4 3 4-2 5 4 3v5M5 20l3-6M12 8l4 3h4" /><circle cx="14" cy="4" r="2" /></> },
  { match: /le[íe]|páginas/i, tone: 'violet', shape: <path d="M12 6C9 4 5 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-2-1-6-1-9 1Zm0 0v14" /> },
  { match: /ahorr/i, tone: 'teal', shape: <path d="M12 21V10M12 15C5 16 3 12 3 7c5 0 9 2 9 8ZM12 11c0-6 4-8 9-8 0 5-2 9-9 8Z" /> },
  { match: /salud|com[íe]/i, tone: 'leaf', shape: <path d="M5 19C1 9 9 3 21 3c0 12-6 20-16 16Zm0 0L16 8" /> },
];

function HabitIcon({ name }: { name: string }) {
  const icon = habitIcons.find(item => item.match.test(name));
  return <span className={`${palette.tone} ${s.icon}`} data-tone={icon?.tone ?? 'sun'}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icon?.shape ?? <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" />}
    </svg>
  </span>;
}

type Props = {
  data: HabitData; today: string; demo?: boolean; goals: ReactNode;
  createHabit: DialogAction; createReward: DialogAction; complete: DialogAction; redeem: DialogAction;
};

function DaySummary({ data, marked, date }: {
  data: HabitData; marked: number; date: string;
}) {
  const total = data.habits.length;
  const percent = total ? Math.round(marked / total * 100) : 0;
  return <section className={s.summary} aria-label="Progreso de hábitos y puntos">
    <svg className={s.hills} viewBox="0 0 1000 160" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 136Q114 67 256 115T507 97T743 108T1000 74V160H0Z" fill="var(--theme-shade)" opacity=".27" />
      <path d="M0 126Q84 110 202 140T411 129T642 138T813 127T1000 125V160H0Z" fill="var(--theme-strong)" opacity=".12" />
      <path d="M0 142Q137 176 258 141T490 148T774 146T1000 146V160H0Z" fill="var(--tile)" opacity=".55" />
    </svg>
    <div className={s.progress}>
      <div className={s.ring} role="progressbar" aria-label="Hábitos cumplidos" aria-valuenow={percent}
        aria-valuemin={0} aria-valuemax={100} aria-valuetext={marked + ' de ' + total}>
        <svg viewBox="0 0 100 100" fill="none" strokeWidth="10" aria-hidden="true">
          <circle cx="50" cy="50" r="43" stroke="var(--tile)" />
          <circle cx="50" cy="50" r="43" pathLength="100" stroke="currentColor" strokeLinecap="round"
            strokeDasharray="100" strokeDashoffset={100 - percent} transform="rotate(-90 50 50)" />
        </svg>
        <strong>{percent}%</strong>
      </div>
      <div className={s.stat}>
        <span>{date}</span>
        <strong>{marked} de {total} <small>hábitos</small></strong>
        <span>+{number(marked * 10)} puntos</span>
      </div>
    </div>
    <Trophy />
    <div className={s.stat} aria-live="polite">
      <span>Puntos disponibles</span>
      <strong>{number(data.points)} <small aria-hidden="true">★</small></strong>
      <span>{number(data.earned)} ganados · {number(data.spent)} canjeados</span>
    </div>
  </section>;
}

function jumpTo(id: string) {
  const heading = document.getElementById(id);
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: 'start' });
}

export default function HabitsBoard({ data, today, goals, demo = false, createHabit, createReward, complete, redeem }: Props) {
  const [selected, setDay] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState('');
  const days = Array.from({ length: 7 }, (_, i) => shiftHabitDay(today, i - 6));
  const day = selected && days.includes(selected) ? selected : today;
  const history = new Map(days.map(date => [date, new Set<string>()]));
  for (const entry of data.history) history.get(entry.completed_on.slice(0, 10))?.add(entry.habit_id);
  const completed = history.get(day) ?? new Set<string>();
  const marked = data.habits.filter(h => completed.has(h.id)).length;
  const activeDays = days.filter(date => history.get(date)?.size).length;
  const date = dateFormat(day, { day: 'numeric', month: 'short' }).replace('.', '');

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function mark(id: string) {
    if (saving || completed.has(id)) return;
    const form = new FormData();
    form.set('habit_id', id);
    form.set('day', day);
    setSaving(id);
    setNotice('');
    setError('');
    try {
      const result = await complete({ success: false, message: '' }, form);
      if (result.success) setNotice(result.message);
      else setError(result.message);
    } catch {
      setError('No pudimos confirmar el registro. Revisa tus hábitos antes de reintentar.');
    } finally { setSaving(''); }
  }

  return <div className={`${catalog.section} ${s.board}`} id="habitos">
    <header className={`${catalog.heading} ${s.heading}`}>
      <h1>Metas y hábitos</h1>
      {demo && <small>Demo · Sin guardar</small>}
      <div className={s.shortcuts}>
        <button type="button" className={s.goalsLink} onClick={() => jumpTo('goals-heading')}>Metas de ahorro ↓</button>
        <button type="button" onClick={() => jumpTo('rewards-title')}><GiftIcon /> Recompensas</button>
      </div>
    </header>
    <div role="status" className={catalog.status}>{notice}</div>
    <DaySummary data={data} marked={marked} date={day === today ? 'Hoy, ' + date : date} />
    <div className={s.columns}>
      <section className={s.routine} aria-labelledby="routine-title">
        <header className={catalog.heading}>
          <h2 id="routine-title">Mis hábitos</h2>
          <CreateItem kind="habit" save={createHabit} demo={demo} onSuccess={setNotice} />
        </header>
        <div className={s.panel}>
          <div className={s.week} role="group" aria-label="Últimos siete días">
            {days.map(value => {
              const count = history.get(value)?.size ?? 0;
              return <button key={value} type="button" aria-pressed={day === value} disabled={!!saving}
                onClick={() => { setDay(value === today ? null : value); setError(''); }}
                aria-label={`${value === today ? 'Hoy, ' : ''}${dateFormat(value, { weekday: 'long', day: 'numeric', month: 'long' })}, ${count} hábitos cumplidos`}>
                <span>{value === today ? 'Hoy' : dateFormat(value, { weekday: 'short' }).replace('.', '')}</span>
                <strong>{Number(value.slice(-2))}</strong>
                <i data-active={count > 0} />
              </button>;
            })}
          </div>
          <div className={s.weekStats}><span>{activeDays} de 7 días con actividad</span><b>+10 pts por hábito</b></div>
          {error && <p role="alert">{error}</p>}
          <div className={s.habits} aria-busy={!!saving}>
            {data.habits.map(habit => {
              const done = completed.has(habit.id);
              return <div className={s.habit} key={habit.id}>
                <HabitIcon name={habit.name} />
                <h3>{habit.name}</h3>
                <button type="button" aria-disabled={done || !!saving} data-done={done}
                  aria-label={done ? habit.name + ', cumplido' : 'Marcar ' + habit.name + ' como cumplido, sumar 10 puntos'}
                  onClick={() => mark(habit.id)}>
                  {saving === habit.id ? 'Guardando…' : done ? <><span aria-hidden="true">✓</span>Cumplido</> : 'Lo cumplí'}
                </button>
              </div>;
            })}
            {!data.habits.length && <p>Añade tu primer hábito.</p>}
          </div>
        </div>
      </section>
      {goals}
    </div>
    <section aria-labelledby="rewards-title" className={s.rewardsSection}>
      <header className={catalog.heading}>
        <h2 id="rewards-title" tabIndex={-1}>Mis recompensas</h2>
        <small>{data.redeemedThisWeek ? 'Canje semanal usado' : 'Un canje por semana'}</small>
        <CreateItem kind="reward" save={createReward} demo={demo} onSuccess={setNotice} />
      </header>
      <div className={s.rewards}>
        {data.rewards.map(reward => {
          const { tone, art } = rewardStyle(reward.name);
          return <article key={reward.id} className={`${s.reward} ${palette.tone}`} data-tone={tone}>
            <div className={s.picture}><RewardArt art={art} /></div>
            <div className={s.rewardInfo}>
              <span>★ {number(reward.cost_points)} puntos</span>
              <h3>{reward.name}</h3>
              <div className={s.track} aria-hidden="true"><i style={{ width: Math.min(100, data.points / reward.cost_points * 100) + '%' }} /></div>
              <Redeem reward={reward} points={data.points} used={data.redeemedThisWeek} save={redeem} demo={demo}
                onSuccess={message => {
                  setNotice(message);
                  requestAnimationFrame(() => document.getElementById('rewards-title')?.focus({ preventScroll: true }));
                }} />
            </div>
          </article>;
        })}
        {!data.rewards.length && <div className={s.empty}>
          <RewardArt art="gift" /><div><h3>¿Qué te gustaría regalarte?</h3><p>Crea tu primera recompensa desde 10 puntos.</p></div>
        </div>}
      </div>
      <p className={s.footnote}>Los puntos son virtuales. Si una recompensa cuesta dinero, registra el gasto cuando la pagues.</p>
    </section>
  </div>;
}
