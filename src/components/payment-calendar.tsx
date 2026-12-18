'use client';

import { currentSummaryMonth, formatPeriodRange, shiftMonth, summaryPeriod } from '@/lib/summary-period.mjs';
import type { PlanningPayment } from './planning-workspace';
import SelectedAvatar from './selected-avatar';
import palette from './category-color.module.css';
import s from './payment-calendar.module.css';

function CalendarArt() {
  return <svg className={s.art} viewBox="0 0 210 160" aria-hidden="true">
    <ellipse cx="111" cy="137" rx="85" ry="10" fill="#204940" opacity=".13" />
    <g transform="rotate(8 120 80)">
      <rect x="59" y="32" width="118" height="101" rx="18" fill="#427b78" />
      <rect x="54" y="28" width="118" height="102" rx="17" fill="#ccdfdc" />
      <rect x="51" y="24" width="118" height="102" rx="16" fill="#fffefa" />
      <path d="M51 55V40q0-16 16-16h86q16 0 16 16v15Z" fill="#ff846a" />
      <path d="M51 52h118" stroke="#e36855" strokeWidth="5" />
      {[78, 142].map(x => <g key={x}>
        <circle cx={x} cy="36" r="8" fill="#cc5245" />
        <rect x={x-5} y="13" rx="5" width="10" height="26" fill="#274c48" />
        <path d={`M${x-2} 18v13`} stroke="#70938b" strokeWidth="3" strokeLinecap="round" />
      </g>)}
      <g transform="translate(75 55)"><SelectedAvatar width={69} height={69} /></g>
    </g>
    <g className={s.check}>
      <circle cx="163" cy="114" r="26" fill="#258265" />
      <circle cx="163" cy="110" r="26" fill="#39b989" />
      <path d="m151 110 8 8 16-17" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    {[125, 114, 103].map(y => <g key={y} transform={`translate(42 ${y})`}>
      <path d="M-25 0v10a25 7 0 0 0 50 0V0Z" fill="#f0a128" />
      <path d="M-16 3v11m5-10v11m5-9v9" stroke="#ffcf49" strokeWidth="3" />
      <ellipse rx="25" ry="7" fill="#ffe687" stroke="#ffd253" strokeWidth="2" />
    </g>)}
    <path d="m31 49 4 11 10 4-10 4-4 10-4-10-10-4 10-4zm158 12 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="white" />
    <circle cx="42" cy="27" r="4" fill="white" /><circle cx="191" cy="44" r="3" fill="white" />
  </svg>;
}

export default function PaymentCalendar({ day, payments, today, month, selected, onSelect, onMonthChange, disabled, toneFor, totals }: {
  day: number; payments: PlanningPayment[]; today: string; month: string; selected: string | null;
  onSelect: (date: string | null) => void; onMonthChange: (month: string, date?: string) => void;
  disabled: boolean; toneFor: (payment: PlanningPayment) => string; totals: string[];
}) {
  const { start, end } = summaryPeriod(month, day);
  const first = new Date(start + 'T00:00:00Z');
  const offset = (first.getUTCDay() + 6) % 7;
  const days = (Date.parse(end) - first.getTime()) / 86400000 + 1;
  const title = new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(month + '-01T00:00:00Z')).replace(' de ', ' ');
  const dates = new Map<string, string[]>();
  for (const payment of payments) {
    if (!payment.due_on) continue;
    const tones = dates.get(payment.due_on) ?? [];
    tones.push(toneFor(payment));
    dates.set(payment.due_on, tones);
  }

  return <section className={s.calendar} aria-labelledby="calendar-heading">
    <div className={s.summary}>
      <div className={s.copy}>
        <span>Total del mes</span>
        {totals.length ? totals.map(value => <strong key={value} data-long={value.length > 10}>{value}</strong>) : <strong>Sin pagos</strong>}
        <small>{payments.length === 1 ? '1 pago pendiente' : payments.length + ' pagos pendientes'}</small>
      </div>
      <CalendarArt />
    </div>
    <header>
      <div>
        <h2 id="calendar-heading" aria-live="polite">{title}</h2>
        {day !== 1 && <small>{formatPeriodRange(start, end, false)}</small>}
      </div>
      <div className={s.controls}>
        <button type="button" disabled={disabled || month <= '1000-01'} onClick={() => onMonthChange(shiftMonth(month, -1))} aria-label="Mes anterior">‹</button>
        <button type="button" disabled={disabled} onClick={() => onMonthChange(currentSummaryMonth(today, day), today)}>Hoy</button>
        <button type="button" disabled={disabled || month >= '9999-12'} onClick={() => onMonthChange(shiftMonth(month, 1))} aria-label="Mes siguiente">›</button>
      </div>
    </header>
    <div className={s.week} aria-hidden="true">{['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(label => <span key={label}>{label}</span>)}</div>
    <div className={s.grid} key={month}>
      {Array.from({length: offset}, (_, i) => <span key={i} />)}
      {Array.from({length: days}, (_, i) => {
        const cell = new Date(first.getTime() + i * 86400000);
        const value = cell.toISOString().slice(0, 10);
        const tones = dates.get(value) || [];
        const label = tones.length === 1 ? '1 pago pendiente' : tones.length + ' pagos pendientes';
        return <button type="button" key={value} disabled={disabled} className={`${s.day} ${palette.tone}`}
          data-tone={tones[0]} aria-pressed={selected === value} aria-current={value === today ? 'date' : undefined}
          aria-label={value + ', ' + label} onClick={() => onSelect(selected === value ? null : value)}>
          {cell.getUTCDate()}
          {tones.length > 0 && <span className={s.dots} aria-hidden="true">
            {tones.slice(0, 3).map((tone, index) => <i key={index} className={palette.tone} data-tone={tone} />)}
          </span>}
        </button>;
      })}
    </div>
    <div className={s.legend}><span>Hoy</span><span>Con pagos</span></div>
  </section>;
}
