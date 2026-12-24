import { decimal, totals } from './money.mjs';

export const todayLima = () => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date());

export function movementDateError(date, confirmation, today) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < '1900-01-01') return 'Selecciona una fecha válida.';
  const parsed = new Date(date + 'T00:00:00Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return 'La fecha no existe.';
  if (date > today && confirmation !== date) return 'Confirma la fecha futura antes de programar el movimiento.';
  if (date <= today && confirmation) return 'La fecha ya no es futura. Actualiza la página y vuelve a revisarla.';
  return '';
}

// Each Lima date takes effect as a unit. Check today and every change of day,
// so a later deposit or card payment cannot mask an earlier shortfall.
export function* balanceTimeline(movements, accounts, adjustments, today) {
  const current = [];
  const upcoming = new Map();
  for (const movement of movements) {
    const date = movement.occurred_on;
    if (date <= today) current.push(movement);
    else {
      if (!upcoming.has(date)) upcoming.set(date, []);
      upcoming.get(date).push(movement);
    }
  }
  const balances = totals(current, accounts, adjustments).accounts;
  yield { date: today, balances: { ...balances } };
  for (const date of [...upcoming.keys()].sort()) {
    const changes = totals(upcoming.get(date)).accounts;
    for (const [id, amount] of Object.entries(changes)) {
      balances[id] = decimal(BigInt((balances[id] || '0.00').replace('.', '')) + BigInt(amount.replace('.', '')));
    }
    yield { date, balances: { ...balances } };
  }
}
