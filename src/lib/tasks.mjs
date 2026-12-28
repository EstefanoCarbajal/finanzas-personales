import { stageFlags, validTaskDate } from './task-calendar.mjs';

import { initialTaskCategories, taskCategory, TaskError, validateTaskCategory } from './task-categories.mjs';
export { taskCategory, TaskError };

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

async function hasCatalog(pool) {
  const [rows] = await pool.execute(
    "SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'personal_task_categories'"
  );
  return rows.length > 0;
}

export async function seedTaskCategories(connection, userId) {
  if (!await hasCatalog(connection)) return;
  for (const { name, icon, color } of initialTaskCategories) {
    await insertCategory(connection, userId, { id: crypto.randomUUID(), name, icon, color });
  }
}

async function catalogRows(connection, userId) {
  const [rows] = await connection.execute(
    'SELECT id,name,icon,color FROM personal_task_categories WHERE user_id = ? ORDER BY created_at, id', [userId]
  );
  return rows;
}

export async function readTaskCategories(pool, userId) {
  return await hasCatalog(pool) ? catalogRows(pool, userId) : null;
}

async function withTaskCatalog(pool, userId, action) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [userId]);
    const result = await action(connection, await catalogRows(connection, userId));
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') throw new TaskError('Ya tienes una categoría con ese nombre.');
    throw error;
  } finally { connection.release(); }
}

async function insertCategory(connection, userId, category) {
  await connection.execute('INSERT INTO personal_task_categories (user_id,id,name,icon,color) VALUES (?,?,?,?,?)',
    [userId, category.id, category.name, category.icon, category.color]);
}

export async function changeTaskCategory(pool, userId, change) {
  return withTaskCatalog(pool, userId, async (connection, categories) => {
    const item = validateTaskCategory(categories, change);
    if (change.type === 'create') {
      if (!categories.some(row => row.id === item.id)) await insertCategory(connection, userId, item);
    } else if (change.type === 'edit') {
      // The composite foreign key propagates this name only to this user's tasks.
      await connection.execute('UPDATE personal_task_categories SET name=?, icon=?, color=? WHERE user_id=? AND id=?',
        [item.name, item.icon, item.color, userId, item.id]);
    } else {
      await connection.execute('UPDATE personal_tasks SET category = NULL WHERE user_id = ? AND category = ?', [userId, item.name]);
      await connection.execute('DELETE FROM personal_task_categories WHERE user_id = ? AND id = ?', [userId, item.id]);
    }
  });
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
    async function write(connection) {
      const fields = enabled ? [title, category, change.due_on] : [title, change.due_on];
      if (type === 'create') {
        // Una repetición del alta no debe sobrescribir una tarea editada.
        await connection.execute(enabled
          ? 'INSERT INTO personal_tasks (user_id, id, title, category, due_on) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE id = id'
          : 'INSERT INTO personal_tasks (user_id, id, title, due_on) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE id = id',
          [...owner, ...fields]);
        return;
      }
      const [result] = await connection.execute(enabled
        ? 'UPDATE personal_tasks SET title = ?, category = ?, due_on = ? WHERE user_id = ? AND id = ?'
        : 'UPDATE personal_tasks SET title = ?, due_on = ? WHERE user_id = ? AND id = ?',
        [...fields, ...owner]);
      if (!result.affectedRows) throw new TaskError('La tarea ya no está disponible. Recarga la lista.');
    }
    if (!category || !await hasCatalog(pool)) return write(pool);
    return withTaskCatalog(pool, userId, async (connection, categories) => {
      if (type === 'create') {
        const [existing] = await connection.execute('SELECT id FROM personal_tasks WHERE user_id=? AND id=?', owner);
        if (existing.length) return;
      }
      const match = categories.find(item => item.name === category);
      if (change.categoryId != null && match?.id !== change.categoryId) {
        throw new TaskError('La categoría cambió. Vuelve a elegirla.');
      }
      if (!match) {
        const item = validateTaskCategory(categories, { type: 'create', id: crypto.randomUUID(), name: category, icon: 'tag', color: 'teal' });
        await insertCategory(connection, userId, item);
      }
      await write(connection);
    });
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
