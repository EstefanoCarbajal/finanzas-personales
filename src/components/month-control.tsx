'use client';

import { useEffect, useRef, useState, useTransition, type KeyboardEvent } from 'react';
import { currentSummaryMonth, formatPeriodRange, shiftMonth, summaryPeriod } from '@/lib/summary-period.mjs';
import { useFinancialPeriod } from './financial-period';
import MovementModal from './movement-modal';
import s from './month-control.module.css';

const monthFormatter = new Intl.DateTimeFormat('es-PE', { month: 'long', timeZone: 'UTC' });
const months = Array.from({ length: 12 }, (_, index) => {
  const name = monthFormatter.format(new Date(Date.UTC(2000, index, 1)));
  return name[0].toUpperCase() + name.slice(1);
});
const monthIndex = (value: string) => Number(value.slice(5)) - 1;
const monthTitle = (value: string) => months[monthIndex(value)] + ' ' + value.slice(0, 4);

function CalendarArt() {
  return <svg className={s.calendar} viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <g transform="rotate(-6 23 24)">
      <rect x="4" y="9" width="36" height="34" rx="9" fill="var(--theme-shade)" />
      <rect x="4" y="6" width="36" height="34" rx="9" fill="var(--theme-raised, white)" stroke="var(--theme-shade)" strokeWidth="1.5" />
      <path d="M4 15a9 9 0 0 1 9-9h18a9 9 0 0 1 9 9v2H4Z" fill="var(--theme-deep)" />
      <path d="M14 4v6m16-6v6" stroke="var(--theme-accent)" strokeWidth="4" strokeLinecap="round" />
      <path d="M12 23h1m7 0h1m7 0h1m-17 8h1m7 0h1" stroke="var(--theme-muted)" strokeWidth="4" strokeLinecap="round" />
    </g>
    <circle cx="35" cy="34" r="10.5" fill="var(--theme-accent)" stroke="var(--theme-shade)" strokeWidth="1.5" />
    <path d="m30.5 34 3 3 6-6" stroke="var(--theme-deep)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

function Chevron({ direction }: { direction: 'left' | 'right' | 'down' }) {
  return <svg className={s.chevron} data-direction={direction} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 6 6 6-6 6" />
  </svg>;
}

function MonthGrid({ showAll, onChoose }: { showAll: boolean; onChoose: (value: string) => void }) {
  const { month, currentMonth } = useFinancialPeriod();
  const [year, setYear] = useState(Number(month.slice(0, 4)));
  const [cursor, setCursor] = useState(monthIndex(month));

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const targets: Record<string, number> = {
      ArrowLeft: index - 1, ArrowRight: index + 1, ArrowUp: index - 3, ArrowDown: index + 3,
      Home: 0, End: 11,
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    const next = targets[event.key];
    event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus();
  }

  return <>
    <div className={s.year}>
      <button type="button" aria-label="Año anterior" disabled={year === 1000} onClick={() => setYear(year - 1)}><Chevron direction="left" /></button>
      <strong aria-live="polite">{year}</strong>
      <button type="button" aria-label="Año siguiente" disabled={year === 9999} onClick={() => setYear(year + 1)}><Chevron direction="right" /></button>
    </div>
    <div className={s.months} role="group" aria-label={`Meses de ${year}`}>
      {months.map((name, index) => {
        const value = year + '-' + String(index + 1).padStart(2, '0');
        const actual = currentMonth === value;
        const selected = !showAll && month === value;
        return <button type="button" key={name} tabIndex={cursor === index ? 0 : -1}
          aria-pressed={selected} aria-current={actual ? 'date' : undefined}
          aria-label={`${name} ${year}${actual ? ', mes actual' : ''}`}
          onFocus={() => setCursor(index)} onKeyDown={event => navigate(event, index)} onClick={() => onChoose(value)}>
          <span>{name}</span><abbr aria-hidden="true">{name.slice(0, 3)}</abbr>
          {selected && <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 8 3.5 3.5L13 5" /></svg>}
        </button>;
      })}
    </div>
  </>;
}

export default function MonthControl({ movements }: { movements: boolean }) {
  const { day, today, saveDay, month, currentMonth, selectMonth, allMovements, setAllMovements } = useFinancialPeriod();
  const showAll = movements && allMovements;
  const { start, end } = summaryPeriod(month, day);
  const [view, setView] = useState<'months' | 'settings' | null>(null);
  const [savingDay, startSaveDay] = useTransition();
  const [dayError, setDayError] = useState('');
  const [draft, setDraft] = useState(day);
  const panel = useRef<HTMLDivElement>(null);
  const settings = view === 'settings';
  const label = showAll ? 'Todos los meses' : monthTitle(month);
  const range = showAll ? 'Historial completo' : formatPeriodRange(start, end, false);
  const previewMonth = currentSummaryMonth(today, draft);
  const preview = summaryPeriod(previewMonth, draft);

  useEffect(() => {
    if (!view) return;
    panel.current?.querySelector<HTMLElement>(view === 'settings' ? 'input:checked' : '[tabindex="0"]')?.focus();
  }, [view]);

  function choose(value: string) {
    if (showAll || month !== value) selectMonth(value === currentMonth ? null : value);
    setView(null);
  }

  function changeDay() {
    setDayError('');
    startSaveDay(async () => {
      try {
        const result = await saveDay(draft);
        if (!result.success) { setDayError(result.message); return; }
        // Keep the dialog pending until the refreshed period and its range render together.
        startSaveDay(() => {
          selectMonth(null);
          setView(null);
        });
      } catch { setDayError('No se pudo guardar el inicio del mes. Inténtalo de nuevo.'); }
    });
  }

  return <>
    <div className={s.monthControl} role="group" aria-label="Navegación mensual">
      <button className={s.arrow} type="button" aria-label="Ver mes anterior" disabled={month <= '1000-01'} onClick={() => choose(shiftMonth(month, -1))}>
        <Chevron direction="left" />
      </button>
      <button type="button" className={s.trigger} title="Elegir mes o ajustar el período" aria-haspopup="dialog" aria-expanded={view !== null}
        aria-label={`Elegir mes, ${label}, ${range}`} onClick={() => setView('months')}>
        <CalendarArt />
        <span className={s.copy} aria-live="polite" aria-atomic="true">
          <strong>{label}</strong>
          <small>{range}</small>
        </span>
        <Chevron direction="down" />
      </button>
      <button className={s.arrow} type="button" aria-label="Ver mes siguiente" disabled={month >= '9999-12'} onClick={() => choose(shiftMonth(month, 1))}>
        <Chevron direction="right" />
      </button>
    </div>
    <MovementModal open={view !== null} onClose={() => setView(null)} pending={savingDay} variant="period"
      heading={settings ? 'Inicio del mes' : 'Elegir mes'}
      leading={settings
        ? <button type="button" className={s.back} aria-label="Volver al selector de mes" disabled={savingDay} onClick={() => setView('months')}><Chevron direction="left" /></button>
        : <CalendarArt />}>
      <div className={s.panel} ref={panel}>
        {view && <div className={s.picker} hidden={settings}>
          <MonthGrid showAll={showAll} onChoose={choose} />
          <div className={s.shortcuts}>
            {(!showAll || month !== currentMonth) && <button type="button" onClick={() => choose(currentMonth)}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2.5" fill="currentColor" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3" /></svg>
              Mes actual
            </button>}
            {movements && <button type="button" onClick={() => { setAllMovements(!showAll); setView(null); }}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8m0-5v5h5m4-1v5l3 2" />
              </svg>
              {showAll ? 'Volver a ' + monthTitle(month).toLowerCase() : 'Todos los meses'}
            </button>}
          </div>
          <button type="button" className={s.settings} onClick={() => { setDraft(day); setDayError(''); setView('settings'); }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M3 7h3m6 0h9M3 17h9m6 0h3" /><circle cx="9" cy="7" r="3" /><circle cx="15" cy="17" r="3" />
            </svg>
            Inicio del mes <span>Día {day}</span><Chevron direction="right" />
          </button>
        </div>}
        {settings && <fieldset disabled={savingDay} className={s.editor} onChange={() => setDayError('')}>
          <legend>¿Cuándo empieza tu mes?</legend>
          <div className={s.modes}>
            <label><input type="radio" name="summary-mode" checked={draft === 1} onChange={() => setDraft(1)} /><span><b>Mes calendario</b><small>Del primer al último día del mes</small></span></label>
            <label><input type="radio" name="summary-mode" checked={draft !== 1} onChange={() => setDraft(day > 1 ? day : 25)} /><span><b>Según mi día de pago</b><small>Elijo otro día de inicio</small></span></label>
          </div>
          {draft > 1 && <label className={s.dayField}>Día de inicio <select value={draft} onChange={event => setDraft(Number(event.target.value))}>
            {Array.from({ length: 30 }, (_, index) => index + 2).map(value => <option key={value} value={value}>{value}</option>)}
          </select></label>}
          {draft >= 29 && <small>En meses más cortos se usa el último día disponible.</small>}
          <div className={s.preview} aria-live="polite" aria-atomic="true">
            <CalendarArt />
            <div><small>Mes actual · {monthTitle(previewMonth)}</small><strong>{formatPeriodRange(preview.start, preview.end)}</strong></div>
          </div>
          {dayError && <p className={s.error} role="alert">{dayError}</p>}
          <div className={s.actions}>
            <button type="button" onClick={() => setView('months')}>Cancelar</button>
            <button type="button" className={s.save} disabled={day === draft} onClick={changeDay}>{savingDay ? 'Guardando…' : 'Guardar período'}</button>
          </div>
        </fieldset>}
      </div>
    </MovementModal>
  </>;
}
