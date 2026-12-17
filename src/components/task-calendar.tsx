'use client';

import { useEffect, useRef, useState } from 'react';
import { calendarDays, validTaskDate } from '@/lib/task-calendar.mjs';
import { shiftMonth } from '@/lib/summary-period.mjs';
import type { Task } from './task-list';
import s from './task-calendar.module.css';

export function dateLabel(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('es-PE', { ...options, timeZone: 'UTC' }).format(new Date(value + 'T00:00:00Z'));
}

export default function TaskCalendar({ tasks, today, selected, select, pending }: {
  tasks: Task[]; today: string; selected: string | null; select: (date: string) => void; pending: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const focusedDay = useRef<HTMLButtonElement>(null);
  const moving = useRef(false);
  const current = selected ?? today;
  useEffect(() => {
    if (moving.current) focusedDay.current?.focus({ preventScroll: true });
    moving.current = false;
  }, [current]);
  const month = current.slice(0, 7);
  const days = calendarDays(month);
  const week = Math.floor(days.indexOf(current) / 7);
  const counts = new Map<string, { total: number; left: number }>();
  for (const task of tasks) {
    if (!task.due_on) continue;
    const day = counts.get(task.due_on) ?? { total: 0, left: 0 };
    day.total++;
    if (!task.done) day.left++;
    counts.set(task.due_on, day);
  }

  function arrow(delta: number, weekly: boolean) {
    const nextMonth = shiftMonth(month, delta);
    const next = new Date(current + 'T00:00:00Z');
    next.setUTCDate(next.getUTCDate() + delta * 7);
    const target = weekly ? next.toISOString().slice(0, 10) : nextMonth + '-01';
    const label = weekly ? 'Semana' : 'Mes';
    return <button type="button" className={weekly ? s.weekArrow : s.monthArrow}
      disabled={pending || !validTaskDate(target)} aria-label={label + (delta < 0 ? ' anterior' : ' siguiente')}
      onClick={() => select(target)}>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={delta < 0 ? 'm12 5-5 5 5 5' : 'm8 5 5 5-5 5'} />
      </svg>
    </button>;
  }

  return <section className={s.calendar} data-expanded={expanded} aria-label="Calendario de tareas">
    <div className={s.header}>
      <h2 aria-live="polite">{dateLabel(current, { month: 'long', year: 'numeric' })}</h2>
      {arrow(-1, true)}{arrow(-1, false)}
      <button type="button" className={s.today} disabled={pending} onClick={() => select(today)} aria-label="Volver a hoy">Hoy</button>
      {arrow(1, true)}{arrow(1, false)}
    </div>
    <div className={s.grid} aria-hidden="true">
      {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map(day => <span key={day}>{day}</span>)}
    </div>
    <div key={month} className={s.grid} onKeyDown={event => {
      const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      const offset = offsets[event.key];
      if (!offset || pending) return;
      event.preventDefault();
      const next = new Date(Date.parse(current + 'T00:00:00Z') + offset * 86400000).toISOString().slice(0, 10);
      if (validTaskDate(next)) {
        moving.current = true;
        select(next);
      }
    }}>
      {days.map((date, index) => {
        const count = counts.get(date);
        const status = !count ? 'sin tareas' : count.left ? count.left + (count.left === 1 ? ' pendiente' : ' pendientes') : 'todo hecho';
        const label = dateLabel(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + status;
        return <button key={date} className={s.day} type="button" data-week={Math.floor(index / 7) === week}
          tabIndex={date === current ? 0 : -1} ref={date === current ? focusedDay : null}
          data-outside={!date.startsWith(month)} data-state={!count ? undefined : count.left === 0 ? 'done' : date < today ? 'late' : 'open'}
          disabled={pending || !validTaskDate(date)} aria-label={label} title={label} aria-pressed={date === selected}
          aria-current={date === today ? 'date' : undefined} onClick={() => select(date)}>
          {Number(date.slice(8))}
          {count && <i aria-hidden="true">{count.left ? '' : '✓'}</i>}
        </button>;
      })}
    </div>
    <div className={s.legend}><span>Por hacer</span><span>Atrasadas</span><span>Hechas</span></div>
    <button type="button" className={s.toggle} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? 'Ver semana' : 'Ver mes'} <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg>
    </button>
  </section>;
}
