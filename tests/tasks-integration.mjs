import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import nextEnv from '@next/env';
import { createDatabasePool } from '../src/lib/database.mjs';
import { readTasks, changeTask, TaskError, changeTaskCategory, readTaskCategories, seedTaskCategories } from '../src/lib/tasks.mjs';

nextEnv.loadEnvConfig(process.cwd());
if (process.env.DB_NAME !== 'u519053982_finanzas_test' || process.env.TEST_DB_NAME !== process.env.DB_NAME || process.env.DB_SSL !== 'true') {
  throw new Error('Usar únicamente la base exclusiva de pruebas con TLS.');
}

test('Las tareas son privadas, se pueden reabrir y resisten el reenvío del alta', async () => {
  const pool = createDatabasePool();
  const users = [randomUUID(), randomUUID()];
  const [a, b] = users;
  const id = randomUUID();
  const create = { type: 'create', id, value: 'Leer 📚', category: ' Estudio ', due_on: null };
  try {
    for (const user of users) {
      await pool.execute('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [user, `tasks-${user}@example.invalid`, 'not-a-login-hash']);
    }
    await changeTask(pool, a, create);
    assert.deepEqual(await readTasks(pool, b), []);
    await changeTask(pool, a, { type: 'stage', id, value: 'doing' });
    assert.deepEqual(await readTasks(pool, a), [{ id, title: 'Leer 📚', category: 'Estudio', done: false, in_progress: true, important: false, due_on: null }]);
    await assert.rejects(pool.execute('UPDATE personal_tasks SET done = 1 WHERE user_id = ? AND id = ?', [a, id]), { errno: 4025 });
    for (const [type, value] of [['edit', 'Leer dos capítulos'], ['important', true], ['stage', 'done']]) {
      const change = { type, id, value, due_on: '2028-02-29' };
      await assert.rejects(changeTask(pool, b, change), TaskError);
      await changeTask(pool, a, change);
    }
    await assert.rejects(changeTask(pool, b, { type: 'delete', id }), TaskError);
    await changeTask(pool, a, create);
    assert.deepEqual(await readTasks(pool, a), [{ id, title: 'Leer dos capítulos', category: null, done: true, in_progress: false, important: true, due_on: '2028-02-29' }]);
    await changeTask(pool, b, { ...create, due_on: '2027-01-01' });
    assert.equal((await readTasks(pool, b))[0].due_on, '2027-01-01');
    await changeTask(pool, b, { ...create, type: 'edit' });
    await changeTask(pool, a, { type: 'stage', id, value: 'todo' });
    assert.equal((await readTasks(pool, a))[0].done, false);
    await changeTask(pool, a, { type: 'delete', id });
    assert.deepEqual(await readTasks(pool, a), []);
    assert.deepEqual(await readTasks(pool, b), [{ id, title: 'Leer 📚', category: 'Estudio', done: false, in_progress: false, important: false, due_on: null }]);
  } finally {
    try {
      await pool.execute('DELETE FROM personal_tasks WHERE user_id IN (?, ?)', users);
      await pool.execute('DELETE FROM users WHERE id IN (?, ?)', users);
      for (const user of users) assert.deepEqual(await readTasks(pool, user), []);
    } finally { await pool.end(); }
  }
});

test('Categorías de tareas privadas, edición en cascada, aislamiento y borrado sin perder tareas', async () => {
  const pool = createDatabasePool();
  const users = [randomUUID(), randomUUID()];
  const [a, b] = users;
  const item = { type: 'create', id: randomUUID(), name: 'Música', icon: 'music', color: 'violet' };
  try {
    for (const id of users) {
      await pool.execute('INSERT INTO users (id,email,password_hash) VALUES (?,?,?)', [id, 'tasks-' + id + '@example.invalid', 'not-a-login-hash']);
      await seedTaskCategories(pool, id);
    }
    await changeTaskCategory(pool, a, item);
    await changeTaskCategory(pool, a, item);
    assert.equal((await readTaskCategories(pool, a)).length, 4);
    assert.equal((await readTaskCategories(pool, b)).length, 3);
    const task = { type: 'create', id: randomUUID(), value: 'Ensayar', category: item.name, categoryId: item.id, due_on: null };
    await assert.rejects(changeTask(pool, b, task), TaskError);
    await assert.rejects(changeTask(pool, a, { ...task, type: 'edit', categoryId: null, category: 'Otra' }), TaskError);
    assert.equal((await readTaskCategories(pool, a)).length, 4);
    await changeTask(pool, a, task);
    await changeTask(pool, a, { type: 'stage', id: task.id, value: 'doing' });
    await changeTask(pool, b, { ...task, categoryId: null });
    const edit = { ...item, type: 'edit', previous: item.name, name: 'Guitarra', icon: 'heart', color: 'red' };
    await assert.rejects(changeTaskCategory(pool, b, edit), TaskError);
    await changeTaskCategory(pool, a, edit);
    assert.equal((await readTasks(pool, a))[0].category, edit.name);
    assert.equal((await readTaskCategories(pool, a)).find(row => row.id === item.id).color, 'red');
    await assert.rejects(changeTaskCategory(pool, a, { ...edit, type: 'delete' }), TaskError);
    await assert.rejects(changeTaskCategory(pool, b, { ...item, type: 'delete', previous: item.name }), TaskError);
    await assert.rejects(pool.execute('UPDATE personal_tasks SET category=? WHERE user_id=? AND id=?', [edit.name, b, task.id]), { errno: 1452 });
    await changeTaskCategory(pool, a, { type: 'delete', id: item.id, previous: edit.name });
    await changeTask(pool, a, task);
    const [kept] = await readTasks(pool, a);
    assert.equal(kept.category, null);
    assert.equal(kept.in_progress, true);
    assert.equal((await readTasks(pool, b))[0].category, item.name);
    assert.equal((await readTaskCategories(pool, a)).length, 3);
    const [first] = await readTaskCategories(pool, a);
    await changeTaskCategory(pool, a, { type: 'delete', id: first.id, previous: first.name });
    assert.equal((await readTaskCategories(pool, a)).length, 2);
  } finally {
    try {
      await pool.execute('DELETE FROM personal_tasks WHERE user_id IN (?, ?)', users);
      await pool.execute('DELETE FROM users WHERE id IN (?, ?)', users);
    } finally { await pool.end(); }
  }
});
