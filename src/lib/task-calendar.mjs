export function stageOf(task) {
  return task.done ? 'done' : task.in_progress ? 'doing' : 'todo';
}

export function stageFlags(stage) {
  if (!['todo', 'doing', 'done'].includes(stage)) return null;
  return { done: stage === 'done', in_progress: stage === 'doing' };
}

export function validTaskDate(value) {
  if (value === null) return true;
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function taskViews(tasks, today, selected) {
  return {
    Hoy: tasks.filter(task => task.due_on === today),
    Pendientes: tasks.filter(task => !task.done),
    Próximas: tasks.filter(task => !task.done && task.due_on > today),
    Todas: tasks,
    Hechas: tasks.filter(task => task.done),
    Día: tasks.filter(task => task.due_on === selected),
  };
}

export function taskOrder(a, b) {
  return Number(a.done) - Number(b.done)
    || (a.due_on ?? '').localeCompare(b.due_on ?? '')
    || Number(b.important) - Number(a.important);
}

export function calendarDays(month) {
  const first = new Date(month + '-01T00:00:00Z');
  const offset = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) => {
    const date = new Date(first.getTime() + (i - offset) * 86400000);
    return date.toISOString().slice(0, 10);
  });
}
