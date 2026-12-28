import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { validateTaskCategory } from '../src/lib/task-categories.mjs';
import { taskTitle, taskCategory, changeTask, readTasks, taskCategoriesAvailable, TaskError } from '../src/lib/tasks.mjs';
import { calendarDays, taskViews, taskOrder, validTaskDate, stageFlags, stageOf } from '../src/lib/task-calendar.mjs';

test('Las tareas conservan acentos y espacios internos y tienen un máximo de 120 caracteres', () => {
  assert.equal(taskTitle('  Leer un capítulo 📚   '), 'Leer un capítulo 📚');
  assert.equal(taskTitle('a'.repeat(120)).length, 120);
  for (const value of [null, 5, '', '   ', 'a'.repeat(121), 'x\ny']) {
    assert.throws(() => taskTitle(value), TaskError);
  }
});

test('Se rechazan los cambios de tarea inválidos antes de consultar la base', async () => {
  const id = randomUUID();
  for (const change of [null, { type: 'delete', id: 'x' }, { type: 'create', id, value: ' ', due_on: null },
    { type: 'edit', id, value: 'Leer', due_on: '2026-02-29' }, { type: 'create', id, value: 'Leer', due_on: '2027-04-31' },
    { type: 'stage', id, value: 'unknown' }, { type: 'important', id, value: 1 }, { type: 'user_id', id, value: true }]) {
    await assert.rejects(changeTask(null, randomUUID(), change), TaskError);
  }
});

test('El tablero mantiene un único estado por tarea y las tareas sin fecha siguen disponibles', () => {
  for (const stage of ['todo', 'doing', 'done']) {
    const flags = stageFlags(stage);
    assert.equal(stageOf(flags), stage);
    assert.equal(flags.done && flags.in_progress, false);
    const views = taskViews([{ ...flags, due_on: null }], '2026-12-17', '2026-12-18');
    assert.equal(views.Hoy.length + views.Día.length + views.Próximas.length, 0);
    assert.equal(views.Pendientes.length, stage === 'done' ? 0 : 1);
    assert.equal(views.Hechas.length, stage === 'done' ? 1 : 0);
  }
});

test('El calendario respeta lunes, meses cortos, años bisiestos y el cambio de año', () => {
  assert.equal(validTaskDate(null), true);
  assert.equal(validTaskDate('2028-02-29'), true);
  for (const value of [undefined, '', '2026-02-29', '2027-00-02', '2028-2-28', '2029-01-01T00:00Z']) assert.equal(validTaskDate(value), false);
  assert.equal(calendarDays('2027-02').length, 28);
  assert.ok(calendarDays('2028-02').includes('2028-02-29'));
  assert.equal(calendarDays('2027-01')[0], '2026-12-28');
  assert.equal(calendarDays('2026-11').length, 42);
});

test('Hoy y cada día incluyen las hechas, próximas solo las futuras abiertas y pendientes conserva las sin fecha', () => {
  const tasks = [null, '2026-12-30', '2026-12-31', '2026-12-31', '2027-01-01', '2027-01-01', '2026-12-31']
    .map((due_on, id) => ({ id, due_on, done: id === 3 || id === 5, important: id === 6 }));
  const views = taskViews(tasks, '2026-12-31', '2027-01-01');
  const ids = list => [...list].sort(taskOrder).map(task => task.id);
  assert.deepEqual(ids(views.Hoy), [6, 2, 3]);
  assert.deepEqual(ids(views.Pendientes), [0, 1, 6, 2, 4]);
  assert.deepEqual(ids(views.Próximas), [4]);
  assert.deepEqual(ids(views.Día), [4, 5]);
  assert.deepEqual(ids(views.Hechas), [3, 5]);
});

test('Categoría opcional de tarea', () => {
  assert.equal(taskCategory('  Música  '), 'Música');
  assert.equal(taskCategory(' '), null);
  assert.equal(taskCategory(null), null);
  for (const value of [false, 'a'.repeat(41), 'a\nb']) assert.throws(() => taskCategory(value), TaskError);
});

test('Las categorías de tareas validan nombre, estilo y coincidencia antes de guardar', () => {
  const change = { type: 'create', id: randomUUID(), name: '  Paseos  ', icon: 'pet', color: 'auto' };
  const saved = validateTaskCategory([], change);
  assert.equal(saved.name, 'Paseos');
  for (const extra of [{ name: '  ' }, { name: 'Todas' }, { name: 'Sin categoría' }, { icon: 'other' }, { color: '#eee' }, { type: 'edit' }, { type: 'delete' }, { id: 'abc' }]) {
    assert.throws(() => validateTaskCategory([], { ...change, ...extra }), TaskError);
  }
  assert.throws(() => validateTaskCategory([saved], { ...change, name: 'paseos', id: randomUUID() }), TaskError);
});

test('Antes de la migración 027 las tareas se leen y guardan sin perder categorías en silencio', async () => {
  const id = randomUUID(), owner = randomUUID(), written = [];
  const pool = { async execute(sql, args) {
    if (sql.includes('information_schema.COLUMNS')) return [[]];
    if (sql.startsWith('SELECT')) {
      assert.match(sql, /NULL AS category/);
      assert.deepEqual(args, [owner]);
      return [[]];
    }
    assert.doesNotMatch(sql, /category/);
    written.push(args);
    return [{ affectedRows: 1 }];
  } };
  const enabled = await taskCategoriesAvailable(pool);
  assert.equal(enabled, false);
  assert.deepEqual(await readTasks(pool, owner, enabled), []);
  for (const type of ['create', 'edit']) {
    const change = { type, id, value: 'Leer', due_on: null };
    await changeTask(pool, owner, change);
    await assert.rejects(changeTask(pool, owner, { ...change, category: 'Estudio' }), TaskError);
  }
  assert.deepEqual(written, [[owner, id, 'Leer', null], ['Leer', null, owner, id]]);
});
