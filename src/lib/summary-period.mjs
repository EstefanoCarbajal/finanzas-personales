export function shiftMonth(month, delta) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + delta, 1)).toISOString().slice(0, 7);
}

function cutoff(month, day) {
  const [year, number] = month.split('-').map(Number);
  const last = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return month + '-' + String(Math.min(day, last)).padStart(2, '0');
}

export function currentSummaryMonth(today, day) {
  const month = today.slice(0, 7);
  return day > 1 && today >= cutoff(month, day) ? shiftMonth(month, 1) : month;
}

export function summaryPeriod(month, day) {
  const startMonth = day === 1 ? month : shiftMonth(month, -1);
  const start = cutoff(startMonth, day);
  const next = cutoff(shiftMonth(startMonth, 1), day);
  const last = new Date(next + 'T00:00:00Z');
  last.setUTCDate(last.getUTCDate() - 1);
  return { start, end: last.toISOString().slice(0, 10) };
}
