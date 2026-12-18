'use client';

import { useEffect, useId, useState, type CSSProperties } from 'react';
import { goalProgress } from '@/lib/goal-progress.mjs';
import { soles } from '@/lib/money.mjs';
import GoalControls, { type ManageGoal } from './goal-controls';
import GoalCreateForm from './goal-create-form';
import GoalContribution from './goal-contribution';
import type { DialogAction } from './use-action-dialog';
import VacationAvatar from './vacation-avatar';
import CategoryIcon from './category-icon';
import catalog from './categories.module.css';
import palette from './category-color.module.css';
import s from './goals-workspace.module.css';

export type SavingsGoal = {
  id: string; name: string; target_amount: string; saved: string;
  target_on: string | null; account_id: string; account_name: string;
};
type Props = {
  goals: SavingsGoal[]; accounts: { id: string; name: string }[]; today: string;
  manage: ManageGoal; create: DialogAction; contribute: DialogAction; demo?: boolean;
};
const dateLabel = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function styleFor(name: string) {
  const text = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/viaj|vacacion|playa|vuelo/.test(text)) return { tone: 'blue', icon: 'travel' };
  if (/fondo|tranquilidad|emergencia|seguro/.test(text)) return { tone: 'violet', icon: 'insurance' };
  if (/equipo|laptop|comput|celular|tecnolog/.test(text)) return { tone: 'teal', icon: 'tech' };
  if (/vivienda|casa|depa|hogar/.test(text)) return { tone: 'sun', icon: 'home' };
  if (/estudio|curso|maestria|universidad/.test(text)) return { tone: 'indigo', icon: 'education' };
  if (/auto|carro|vehiculo/.test(text)) return { tone: 'coral', icon: 'transport' };
  return { tone: 'leaf', icon: 'growth' };
}

function GoalScene({ progress, label, name, night }: { progress: number; label: string; name: string; night: boolean }) {
  const id = useId();
  return <div className={s.scene} data-night={night} role="progressbar" aria-label={'Avance de ' + name}
    aria-valuenow={progress} aria-valuetext={label} aria-valuemin={0} aria-valuemax={100}>
    <svg className={s.landscape} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {night ? <>
        <g className={s.moon}><circle cx="73" cy="78" r="42" fill="#fff7bd" opacity=".16" />
        <path d="M75 47a32 32 0 1 0 29 45 34 34 0 0 1-29-45Z" fill="#fff2b5" /></g>
        <path d="m307 88 18-15 28 14 13-29" fill="none" stroke="white" opacity=".6" strokeWidth="1.5" />
        <g fill="white">
          <circle cx="307" cy="88" r="3" /><circle cx="325" cy="73" r="4" />
          <circle cx="353" cy="87" r="3" /><circle cx="366" cy="58" r="4" />
          <path d="m283 29 3 8 8 3-8 3-3 8-3-8-8-3 8-3zm-225 74 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
        </g>
        <path d="M0 172 57 129l69 53 83 33 60-39 52-59 79 50V300H0Z" fill="var(--paint)" opacity=".36" />
        <path d="m296 145 25-28 34 22-22-3-10 5-9-6Z" fill="white" opacity=".7" />
      </> : <>
        <g className={s.sun}><circle cx="325" cy="67" r="41" fill="var(--sun)" opacity=".25" />
        <circle cx="325" cy="67" r="29" fill="var(--sun)" /></g>
        <path d="M13 96a16 16 0 0 1 20-15 24 24 0 0 1 45 6 12 12 0 0 1 13 9ZM295 90a16 16 0 0 1 22-12 20 20 0 0 1 38 3 13 13 0 0 1 17 9Z" fill="white" opacity=".78" />
        <path d="M0 192Q50 130 104 174T244 175T400 139V300H0Z" fill="var(--paint)" opacity=".22" />
      </>}
      <path d="M0 179Q82 224 173 183T400 211V300H0Z" fill="var(--paint)" opacity=".27" />
      <path d="M0 241Q99 216 201 244T400 208V300H0Z" fill="var(--card)" opacity=".46" />
      <path d="M20 207h42m-25 9h42m232-33h34m-12 9h46" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" opacity=".7" />
      {!night && <path d="m83 40 4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="white" />}
      <path d="M340 215l4 11 11 4-11 4-4 11-4-11-11-4 11-4zM48 152l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="white" />
    </svg>
    <div className={s.dial} style={{ '--turn': progress * 2.8 + 'deg' } as CSSProperties}>
      <svg viewBox="0 0 240 240" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
            <stop stopColor="var(--paint)" /><stop offset="1" stopColor="var(--light)" />
          </linearGradient>
        </defs>
        <circle cx="120" cy="120" r="114" stroke="currentColor" strokeWidth="2" opacity=".4" strokeDasharray="1 7" strokeLinecap="round" />
        <g transform="rotate(130 120 120)" strokeLinecap="round" strokeWidth="13">
          <circle cx="120" cy="120" r="99" stroke="var(--card)" pathLength="360" strokeDasharray="280 360" />
          {progress > 0 && <>
            <circle className={s.arc} cx="120" cy="120" r="99" stroke={`url(#${id})`} pathLength="360"
              strokeDasharray="280 360" strokeDashoffset={280 - progress * 2.8} />
            <circle className={s.tip} cx="219" cy="120" r="3.5" fill="var(--card)" />
          </>}
        </g>
      </svg>
      <VacationAvatar className={s.avatar} sizes="(max-width: 640px) 120px, 180px" />
      <strong>{label}</strong>
    </div>
  </div>;
}

function SavingsGoalCard({ goal, accounts, today, manage, contribute, demo, onSuccess }: Omit<Props, 'goals' | 'create'> & {
  goal: SavingsGoal; onSuccess: (message: string) => void;
}) {
  const { complete, progress, remaining, label } = goalProgress(goal);
  const { tone, icon } = styleFor(goal.name);
  return <article className={`${s.card} ${palette.tone}`} data-tone={complete ? 'leaf' : tone}>
    <GoalScene progress={progress} label={label} name={goal.name} night={tone === 'violet' || tone === 'indigo'} />
    <div className={s.body}>
      <div className={s.title}>
        <span className={s.symbol}><CategoryIcon id={complete ? 'growth' : icon} /></span>
        <h3 title={goal.name}>{goal.name}</h3>
        <GoalControls goal={goal} manage={manage} today={today} demo={!!demo} onSuccess={onSuccess} />
      </div>
      <div className={s.info}>
        <span><CategoryIcon id="salary" />{goal.account_name}</span>
        <span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="4" /><path d="M7 3v4m10-4v4M3 11h18" />
          </svg>
          {goal.target_on ? <time dateTime={goal.target_on}>{dateLabel.format(new Date(goal.target_on + 'T12:00:00Z'))}</time> : 'Sin fecha límite'}
        </span>
      </div>
      <div className={s.figures}>
        <div><span>Ahorrado</span><strong>{soles(goal.saved)}</strong></div>
        <div><span>Objetivo</span><strong>{soles(goal.target_amount)}</strong></div>
      </div>
      <div className={s.track} aria-hidden="true">
        <span style={{ width: progress + '%' }} />
        {[25, 50, 75, 100].map(mark => <i key={mark} style={{ left: mark + '%' }} data-reached={progress >= mark} />)}
      </div>
      <div className={s.bottom}>
        {complete ? <b className={s.done}><span aria-hidden="true">✓</span> Meta alcanzada</b>
          : <div className={s.left}>Faltan <b>{soles(remaining)}</b></div>}
        <GoalContribution goal={goal} accounts={accounts} save={contribute} demo={!!demo} onSuccess={onSuccess} />
      </div>
    </div>
  </article>;
}

export default function GoalsWorkspace({ goals, create, ...props }: Props) {
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  return <section className={`${catalog.section} ${s.workspace}`} id="metas" aria-labelledby="goals-heading">
    <header className={catalog.heading}>
      <h2 id="goals-heading" tabIndex={-1}>Metas de ahorro</h2>
      <GoalCreateForm accounts={props.accounts} today={props.today} saveAction={create} demo={!!props.demo} onSuccess={setNotice} />
    </header>
    <div role="status" className={catalog.status}>{notice}</div>
    <div className={s.list}>
      {goals.map(goal => <SavingsGoalCard key={goal.id} goal={goal} {...props} onSuccess={setNotice} />)}
      {!goals.length && <div className={s.empty}>
        <VacationAvatar className={s.emptyAvatar} sizes="162px" />
        <h3>¿Para qué quieres ahorrar?</h3>
        <p>{props.accounts.length ? 'Elige «Nueva meta» y define cuánto quieres reunir.' : 'Crea una cuenta para recibir tus aportes.'}</p>
      </div>}
    </div>
  </section>;
}
