import { stageFlags, validTaskDate } from './task-calendar.mjs';

export class TaskError extends Error {}

export function taskCategory(value) {
  if (value == null) return null;
  if (typeof value !== 'string' || value.trim().length > 40 || /[\u0000-\u001f]/.test(value)) {
    throw new TaskError('Escribe una categoría de hasta 40 caracteres.');
  }
  return value.trim() || null;
}

export function taskTitle(value) {
  const title = typeof value === 'string' ? value.trim() : '';
  if (!title || title.length > 120 || /[\u0000-\u001f]/.test(title)) {
    throw new TaskError('Escribe una tarea de hasta 120 caracteres.');
  }
  return title;
}

// El despliegue de Git y la migración 027 se realizan por separado.
export async function taskCategoriesAvailable(pool) {
  const [columns] = await pool.execute(
    "SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'personal_tasks' AND COLUMN_NAME = 'category'"
  );
  return columns.length > 0;
}

export async function readTasks(pool, userId, categoriesEnabled = true) {
  const [rows] = await pool.execute(
    `SELECT id, title, ${categoriesEnabled ? 'category' : 'NULL AS category'}, important, done, in_progress, due_on FROM personal_tasks WHERE user_id = ? ORDER BY created_at DESC, id`,
    [userId]
  );
  return rows.map(row => ({ ...row, important: Boolean(row.important), done: Boolean(row.done), in_progress: Boolean(row.in_progress) }));
}

export async function changeTask(pool, userId, change) {
  const { id, type, value } = change ?? {};
  if (typeof id !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)) {
    throw new TaskError('Identificador de tarea inválido.');
  }

  if ((type === 'create' || type === 'edit') && !validTaskDate(change.due_on)) {
    throw new TaskError('Elige una fecha válida o deja la tarea sin fecha.');
  }

  const owner = [userId, id];
  let result;
  if (type === 'create' || type === 'edit') {
    const title = taskTitle(value);
    const category = taskCategory(change.category);
    const enabled = await taskCategoriesAvailable(pool);
    if (!enabled && category !== null) throw new TaskError('Las categorías aún no están disponibles.');
    const fields = enabled ? [title, category, change.due_on] : [title, change.due_on];
    if (type === 'create') {
      // Una repetición del alta no debe sobrescribir una tarea editada.
      await pool.execute(enabled
        ? 'INSERT INTO personal_tasks (user_id, id, title, category, due_on) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE id = id'
        : 'INSERT INTO personal_tasks (user_id, id, title, due_on) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE id = id',
        [...owner, ...fields]);
      return;
    }
    [result] = await pool.execute(enabled
      ? 'UPDATE personal_tasks SET title = ?, category = ?, due_on = ? WHERE user_id = ? AND id = ?'
      : 'UPDATE personal_tasks SET title = ?, due_on = ? WHERE user_id = ? AND id = ?',
      [...fields, ...owner]);
  } else if (type === 'delete') {
    [result] = await pool.execute('DELETE FROM personal_tasks WHERE user_id = ? AND id = ?', owner);
  } else if (type === 'stage') {
    const flags = stageFlags(value);
    if (!flags) throw new TaskError('Elige un estado válido.');
    [result] = await pool.execute('UPDATE personal_tasks SET done = ?, in_progress = ? WHERE user_id = ? AND id = ?',
      [flags.done, flags.in_progress, ...owner]);
  } else if (type === 'important' && typeof value === 'boolean') {
    [result] = await pool.execute('UPDATE personal_tasks SET important = ? WHERE user_id = ? AND id = ?', [value, ...owner]);
  } else {
    throw new TaskError('Cambio de tarea inválido.');
  }
  if (!result.affectedRows) throw new TaskError('La tarea ya no está disponible. Recarga la lista.');
}
