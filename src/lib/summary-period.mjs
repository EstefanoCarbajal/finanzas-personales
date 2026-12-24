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
  if (month === '9999-12' && day === 1) return { start, end: '9999-12-31' };
  const next = cutoff(shiftMonth(startMonth, 1), day);
  const last = new Date(next + 'T00:00:00Z');
  last.setUTCDate(last.getUTCDate() - 1);
  return { start, end: last.toISOString().slice(0, 10) };
}

export function selectedSummaryMonth(value, current, section) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value)) return null;
  return section === 'resumen' || value <= current ? value : null;
}

const shortMonths = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'set.', 'oct.', 'nov.', 'dic.'];

// Civil dates and literal separators keep server and browser output identical across ICU versions.
export function formatPeriodRange(start, end, includeYear = true) {
  const [firstYear, firstMonth, firstDay] = start.split('-').map(Number);
  const [lastYear, lastMonth, lastDay] = end.split('-').map(Number);
  let first = String(firstDay);
  if (firstMonth !== lastMonth || firstYear !== lastYear) first += ' de ' + shortMonths[firstMonth - 1];
  if (includeYear && firstYear !== lastYear) first += ' de ' + firstYear;
  const last = lastDay + ' de ' + shortMonths[lastMonth - 1];
  return first + ' – ' + last + (includeYear ? ' de ' + lastYear : '');
}
