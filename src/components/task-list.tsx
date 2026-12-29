'use client';

import { useEffect, useOptimistic, useRef, useState, useTransition, type CSSProperties } from 'react';
import MovementModal from './movement-modal';
import { TopbarSlot } from './dashboard-shell';
import SelectedAvatar from './selected-avatar';
import TaskCalendar, { dateLabel } from './task-calendar';
import { CategoryName, TaskCatalog, TaskCategories, type SaveTaskCategory, type TaskCategory, type TaskCategoryChange } from './task-categories';
import { initialTaskCategories } from '@/lib/task-categories.mjs';
import TaskCategoryManager from './task-category-manager';
import TaskBoard, { type Stage } from './task-board';
import { stageFlags, taskViews, taskOrder } from '@/lib/task-calendar.mjs';
import s from './task-list.module.css';

export type Task = { id: string; title: string; category?: string | null; done: boolean; in_progress?: boolean; important: boolean; due_on: string | null };
export type TaskChange =
  | { type: 'create' | 'edit'; id: string; value: string; category: string | null; categoryId?: string; due_on: string | null }
  | { type: 'stage'; id: string; value: Stage }
  | { type: 'important'; id: string; value: boolean }
  | { type: 'delete'; id: string };

export function applyTaskChange(tasks: Task[], change: TaskChange): Task[] {
  const { id } = change;
  if (change.type === 'create') return [{ id, title: change.value, category: change.category, due_on: change.due_on, done: false, important: false }, ...tasks];
  if (change.type === 'delete') return tasks.filter(task => task.id !== id);
  if (change.type === 'stage') return tasks.map(task => task.id === id ? { ...task, ...stageFlags(change.value) } : task);
  return tasks.map(task => task.id !== id ? task : change.type === 'edit'
    ? { ...task, title: change.value, category: change.category, due_on: change.due_on }
    : { ...task, [change.type]: change.value });
}

function Icon({ name }: { name: 'check' | 'star' | 'edit' | 'plus' | 'board' | 'agenda' }) {
  const paths = {
    check: 'm5 12 5 5L20 7',
    star: 'm12 2 3.1 6.5 7 .9-5.1 5 1.2 7.1L12 18l-6.2 3.5L7 14.4l-5.1-5 7-.9Z',
    edit: 'M14 5l5 5M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1Z',
    plus: 'M12 5v14M5 12h14',
    board: 'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2zM8 8v8m4-8v4m4-4v6',
    agenda: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2-2v4m10-4v4M3 10h18M8 15h1m3 0h1',
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" strokeWidth={name === 'check' ? 3 : 1.9} strokeLinejoin="round" strokeLinecap="round" fill="none"><path d={paths[name]} /></svg>;
}

function Summit({ pulse }: { pulse: number }) {
  return <div className={s.scene} aria-hidden="true">
    <svg viewBox="0 0 400 190" fill="none">
      <circle cx="268" cy="132" r="118" fill="currentColor" opacity=".09" />
      <circle cx="268" cy="132" r="91" fill="currentColor" opacity=".12" />
      <path d="M0 190Q52 92 148 140T400 70V190Z" fill="currentColor" opacity=".24" />
      <path d="M16 190Q110 175 184 131Q295 72 400 159V190Z" fill="currentColor" opacity=".48" />
      <path d="M4 182C98 107 148 183 217 127S305 74 341 62" stroke="#fff" opacity=".75" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="4 8" />
      <g fill="#ffdc73">
        <path d="m135 46 4 13 13 4-13 4-4 13-4-13-13-4 13-4zM319 14l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" />
        <circle cx="100" cy="115" r="4" /><circle cx="181" cy="27" r="3" />
      </g>
      <path d="m353 100 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z" fill="white" />
      <g transform="translate(260 38) rotate(10)" strokeLinejoin="round">
        <path d="M9 15H-6q-1 33 28 33M65 15h15q1 33-28 33" stroke="#eca43a" strokeWidth="8"/>
        <path d="M30 52H44V75L59 80V87H15V80L30 75Z" fill="#efa635"/>
        <path d="M3 5H71Q71 62 37 62T3 5" fill="#ffd257"/>
        <path d="M6 5Q10 62 37 62Q52 62 61 45Q28 61 18 5Z" fill="#ffb337"/>
        <rect width="74" height="11" rx="5" fill="#ffe796"/>
        <path d="m38 17 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2Z" fill="#fff8d2"/>
      </g>
    </svg>
    <span key={pulse} className={pulse ? s.bounce : undefined}><SelectedAvatar /></span>
  </div>;
}

function Celebration({ finished }: { finished: string }) {
  return <div className={s.cheer} aria-hidden="true">
    {finished && Array.from({ length: 36 }, (_, i) =>
      <i key={i} style={{ left: (i * 37 % 100) + '%', animationDelay: (i % 9) * 52 + 'ms', '--drift': (i % 2 ? 1 : -1) * (20 + i * 3) + 'px' } as CSSProperties} />)}
    <strong><Icon name="check" />{finished || '¡Tarea completada!'}</strong>
  </div>;
}

const filters = ['Hoy', 'Pendientes', 'Próximas', 'Todas', 'Hechas'] as const;
type Filter = typeof filters[number] | 'Día';

type Editor = Pick<Task, 'title' | 'due_on' | 'category'> & { id: string | null };

export default function TaskList({ tasks, today: initialToday, save, demo = false, categoriesEnabled = true, catalog, saveCategory }: {
  catalog: TaskCategory[] | null; saveCategory: SaveTaskCategory;
  categoriesEnabled?: boolean;
  tasks: Task[]; today: string; save: (change: TaskChange) => Promise<string>; demo?: boolean;
}) {
  const [today, setToday] = useState(initialToday);
  const [agenda, setAgenda] = useState(false);
  useEffect(() => {
    if (demo) return;
    const lima = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
    });
    const refreshDay = () => setToday(lima.format(new Date()));
    const timer = setInterval(refreshDay, 60000);
    window.addEventListener('focus', refreshDay);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refreshDay);
    };
  }, [demo]);
  const [filter, setFilter] = useState<Filter>('Hoy');
  const [day, setDay] = useState(today);
  const selected = filter === 'Hoy' ? today : filter === 'Día' ? day : null;
  const tomorrow = new Date(Date.parse(today + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
  const [editing, setEditing] = useState<Editor | null>(null);
  const draft = useRef<Editor | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [pulse, setPulse] = useState(0);
  const [celebration, setCelebration] = useState('');
  const [fromBoard, setFromBoard] = useState(false);
  const [pending, startTransition] = useTransition();
  const [allTasks, optimistic] = useOptimistic(tasks, applyTaskChange);
  const addButton = useRef<HTMLButtonElement>(null);
  const request = useRef<string | null>(null);
  const checkboxes = useRef(new Map<string, HTMLButtonElement>());
  const focusAfterSave = useRef<string | null>(null);
  useEffect(() => {
    if (pending || editing || focusAfterSave.current === null) return;
    const target = checkboxes.current.get(focusAfterSave.current) ?? addButton.current;
    target?.focus();
    focusAfterSave.current = null;
  }, [pending, editing]);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [managing, setManaging] = useState(false);
  const categories = Array.from(new Set([...(catalog ?? initialTaskCategories).map(item => item.name),
    ...tasks.map(task => task.category || '').filter(Boolean), ...(categoryFilter ? [categoryFilter] : [])]));
  const list = categoryFilter === null ? allTasks : allTasks.filter(task => (task.category ?? '') === categoryFilter);

  const defaultDate = agenda ? selected ?? (filter === 'Próximas' ? tomorrow : today) : today;
  function categorySaved(change: TaskCategoryChange) {
    if (change.type === 'create') return;
    const next = change.type === 'delete' ? null : change.name;
    if (categoryFilter === change.previous) setCategoryFilter(next ?? '');
    if (draft.current?.category === change.previous) draft.current.category = next;
  }
  function openEditor(task?: Task) {
    setEditing(task ?? draft.current ?? { id: null, title: '', category: categoryFilter, due_on: defaultDate });
    setError('');
    setFromBoard(false);
  }

  const views = taskViews(list, today, selected);
  const scope: Task[] = agenda && selected ? views[filter] : list;
  const done = scope.filter(task => task.done).length;
  const progressText = scope.length === 1 ? 'cumplida' : 'cumplidas';
  const left = scope.length - done;
  const finished = scope.length > 0 && !left;
  const percent = finished ? 100 : Math.min(99, Math.round(done * 100 / (scope.length || 1)));
  const headline = finished ? '¡Lo lograste!' : !scope.length ? (selected ? '¡Día libre!' : 'Tu primera tarea') :
    !done ? '¡Vamos a empezar!' : left === 1 ? '¡Solo falta una!' : '¡Vas muy bien!';
  const visible: Task[] = agenda ? [...views[filter]].sort(taskOrder) : [];
  const shortDate = (date: string) => dateLabel(date, { day: 'numeric', month: 'short', year: date.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric' });
  const when = (date: string | null) => !date ? 'Sin fecha' : date === today ? 'Hoy' : date === tomorrow ? 'Mañana' : shortDate(date);

  function choose(next: Filter, date = today) {
    if (pending) return;
    setPulse(0);
    setDay(date);
    setFilter(next);
  }

  function selectDate(date: string) {
    choose(date === today ? 'Hoy' : 'Día', date);
  }

  useEffect(() => {
    if (!pulse || pending) return;
    const timer = setTimeout(() => setPulse(0), 2400);
    return () => clearTimeout(timer);
  }, [pulse, pending]);

  useEffect(() => {
    if (!fromBoard || !error) return;
    const timer = setTimeout(() => setError(''), 5500);
    return () => clearTimeout(timer);
  }, [fromBoard, error]);

  function closeEditor(keepDraft = true) {
    if (editing?.id === null) {
      draft.current = keepDraft && editing.title.trim() ? editing : null;
      if (!draft.current) request.current = null;
    }
    setEditing(null);
    setDeleting(false);
    setError('');
  }

  function updateEditor(fields: Partial<Editor>) {
    if (!editing) return;
    if (!editing.id) request.current = null;
    setEditing({ ...editing, ...fields });
    setError('');
  }

  function submit(change: TaskChange, board = false) {
    if (pending) return;
    setError('');
    setFromBoard(board);
    setPulse(0);
    const index = visible.findIndex(task => task.id === change.id);
    const adjacent = visible[index + 1] ?? visible[index - 1];
    startTransition(async () => {
      if (change.type === 'stage' || change.type === 'important') optimistic(change);
      let message;
      try {
        message = await save(change);
      } catch {
        message = 'No se pudo guardar. Revisa tu conexión y vuelve a intentarlo.';
      }
      if (message) {
        setError(message);
        return;
      }
      if (change.type === 'create' || change.type === 'edit' || change.type === 'delete') {
        // Close with the refreshed list so focus returns to an enabled control.
        startTransition(() => {
          if (change.type !== 'delete') {
            if (categoryFilter !== null) setCategoryFilter(change.category ?? '');
            const changedDate = change.due_on !== tasks.find(task => task.id === change.id)?.due_on;
            if (agenda && changedDate) {
              if (!change.due_on) choose(change.type === 'create' ? 'Pendientes' : 'Todas');
              else if (change.type === 'edit' || filter === 'Hechas' || change.due_on !== defaultDate) selectDate(change.due_on);
            }
          }
          closeEditor(false);
        });
      }
      if (change.type === 'stage' && change.value === 'done') {
        const date = tasks.find(task => task.id === change.id)?.due_on;
        const remaining = tasks.filter(task => task.id !== change.id && !task.done);
        setCelebration(!remaining.length ? '¡Lista completa!' :
          date && !remaining.some(task => task.due_on === date) ? '¡Día completo!' : '');
        setPulse(Date.now());
      }
      if (change.type === 'delete' || (!board && change.type === 'stage' && !selected && filter !== 'Todas')) {
        focusAfterSave.current = adjacent?.id ?? '';
      }
    });
  }

  return <TaskCatalog.Provider value={catalog ?? initialTaskCategories}><section className={s.workspace} aria-label="Mis tareas">
    <header className={s.title}>
      <div className={s.name}>
        <h1>Mis tareas</h1>
        {demo && <small>Demo · Se reinicia al recargar</small>}
      </div>
      <div className={s.views} role="group" aria-label="Vista de tareas">
        <button type="button" aria-pressed={!agenda} disabled={pending} onClick={() => setAgenda(false)}><Icon name="board" />Tablero</button>
        <button type="button" aria-pressed={agenda} disabled={pending} onClick={() => setAgenda(true)}><Icon name="agenda" />Agenda</button>
      </div>
      {!agenda && <TopbarSlot>
        <div className={s.summary}>
          <SelectedAvatar width={40} height={40} />
          <div>
            <span>{scope.length ? <><b>{done} de {scope.length}</b> {progressText}</> : 'Sin tareas'}</span>
            <div className={s.meter} role="progressbar" aria-label="Progreso del tablero" aria-valuenow={percent}>
              <div style={{ width: percent + '%' }} />
            </div>
          </div>
        </div>
      </TopbarSlot>}
      <button ref={addButton} type="button" aria-haspopup="dialog" disabled={pending} className={s.newTask} onClick={() => openEditor()}>
        <Icon name="plus" />Nueva tarea
      </button>
    </header>
    {categoriesEnabled && <TaskCategories categories={categories} value={categoryFilter}
      onChange={setCategoryFilter} pending={pending} manage={catalog ? () => setManaging(true) : undefined} />}
    {managing && catalog && <TaskCategoryManager categories={catalog} tasks={tasks} save={saveCategory}
      onSaved={categorySaved} onClose={() => setManaging(false)} />}
    {!editing && error && <p role="alert" className={fromBoard ? s.boardError : s.error}>{error}</p>}
    {!agenda ? <TaskBoard tasks={list} today={today} when={when} pending={pending}
      edit={openEditor} toggleImportant={task => submit({ type: 'important', id: task.id, value: !task.important }, true)}
      move={(id, value) => submit({ type: 'stage', id, value }, true)} /> : <>
      <div className={s.hero}>
        <div className={s.progress}>
          <span>{selected ? (selected === today ? 'HOY · ' : '') + dateLabel(selected, { weekday: 'long', day: 'numeric', month: 'short' }) : 'PROGRESO TOTAL'}</span>
          <h2>{headline}</h2>
          <div className={s.stats}>
            <span>{scope.length ? `${done} de ${scope.length} ${scope.length === 1 ? 'completada' : 'completadas'}` : selected ? 'Sin tareas para este día' : 'Tu lista está vacía'}</span>
            <b>{percent}%</b>
          </div>
          <div className={s.track} role="progressbar" aria-label="Tareas completadas" aria-valuenow={percent}>
            <div style={{ width: percent + '%' }} />
          </div>
        </div>
        <Summit pulse={pulse} />
      </div>
      <div className={s.agenda}>
        <TaskCalendar tasks={list} today={today} selected={selected} select={selectDate} pending={pending} />
        <div className={s.column}>
          <div className={s.filters} role="group" aria-label="Filtrar tareas">
            {filters.map(label => <button key={label} type="button" aria-pressed={filter === label} aria-disabled={pending} onClick={() => choose(label)}>
              {label}<span>{views[label].length}</span>
            </button>)}
          </div>
          {filter === 'Día' && <h3 className={s.dayTitle}>{dateLabel(day, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>}
          <ul key={filter + selected} className={s.list} aria-label="Lista de tareas" aria-busy={pending}>
            {visible.map(task => <li key={task.id} className={s.row} data-done={task.done}>
              <button type="button" className={s.check} role="checkbox" aria-label={task.title} aria-description={selected ? undefined : when(task.due_on)} aria-checked={task.done} aria-disabled={pending}
                ref={button => { if (button) checkboxes.current.set(task.id, button); else checkboxes.current.delete(task.id); }}
                onClick={() => submit({ type: 'stage', id: task.id, value: task.done ? 'todo' : 'done' })}>
                <i>{task.done && <Icon name="check" />}</i>
                <span className={s.copy}><b>{task.title}</b>{task.category && <small><CategoryName name={task.category} /></small>}
                  {(!selected || task.in_progress) && <small data-late={!task.done && !!task.due_on && task.due_on < today}>
                    {task.in_progress && 'En curso'}{task.in_progress && !selected && ' · '}
                    {!selected && !task.done && task.due_on && task.due_on < today && 'Atrasada · '}{!selected && when(task.due_on)}
                  </small>}
                </span>
              </button>
              <button type="button" className={s.star} title={task.important ? 'Quitar de importantes' : 'Marcar como importante'}
                aria-label={'Importante: ' + task.title} aria-pressed={task.important} aria-disabled={pending}
                onClick={() => submit({ type: 'important', id: task.id, value: !task.important })}><Icon name="star" /></button>
              <button type="button" className={s.edit} title="Editar o eliminar" aria-label={'Editar o eliminar: ' + task.title}
                disabled={pending} onClick={() => openEditor(task)}><Icon name="edit" /></button>
            </li>)}
          </ul>
          {!visible.length && <div className={s.empty}><SelectedAvatar width={56} height={56} />
            <strong>{selected || !list.length ? 'Añade algo que quieras lograr.' : filter === 'Próximas' ? 'Sin tareas próximas.' : finished ? '¡Todo listo!' : 'Aquí verás las tareas que completes.'}</strong>
          </div>}
        </div>
      </div>
    </>}
    <div role="status" className={pending && !editing ? s.saving : s.sr}>
      {pending ? 'Guardando…' : !scope.length ? 'Sin tareas' : (finished ? '¡Lo lograste! ' : '') + done + ' de ' + scope.length + ' ' + progressText}
    </div>
    {!!pulse && !pending && <Celebration key={pulse} finished={celebration} />}
    <MovementModal open={!!editing} demo={demo} pending={pending} onClose={() => closeEditor()} variant="category"
      leading={<span className={s.editorIcon}><Icon name={editing?.id ? 'edit' : 'plus'} /></span>}
      heading={deleting ? '¿Eliminar tarea?' : editing?.id ? 'Editar tarea' : 'Nueva tarea'}>
      {editing && <form className={s.editor} onSubmit={event => {
        event.preventDefault();
        if (deleting && editing.id) {
          submit({ type: 'delete', id: editing.id });
        } else if (editing.title.trim()) {
          const id = editing.id ?? (request.current ??= crypto.randomUUID());
          const category = editing.category?.trim() || null;
          const categoryId = catalog?.find(item => item.name === category)?.id;
          submit({ type: editing.id ? 'edit' : 'create', id, value: editing.title.trim(), category, categoryId, due_on: editing.due_on });
        }
      }}>
        <fieldset disabled={pending}>
          {deleting ? <p>{tasks.find(task => task.id === editing.id)?.title}</p> : <>
            <label>Nombre de la tarea
              <input name="name" maxLength={120} value={editing.title} placeholder="¿Qué quieres hacer?"
                onChange={event => updateEditor({ title: event.target.value })} />
            </label>
            {categoriesEnabled && <div>
              <label>Categoría (opcional)
                <input list="task-categories" placeholder="Elige o escribe una categoría" maxLength={40} value={editing.category ?? ''}
                  onChange={event => updateEditor({ category: event.target.value })} />
              </label>
              <datalist id="task-categories">{categories.map(name => <option key={name} value={name} />)}</datalist>
              <div className={s.options} role="group" aria-label="Categorías sugeridas">
                {categories.map(name =>
                  <button key={name} type="button" aria-pressed={editing.category === name}
                    onClick={() => updateEditor({ category: editing.category === name ? null : name })}>
                    <CategoryName name={name} />
                  </button>)}
              </div>
            </div>}
            <div>
              <label>Fecha de la tarea
                <input type="date" min="1000-01-01" max="9999-12-31" value={editing.due_on ?? ''}
                  onChange={event => updateEditor({ due_on: event.target.value || null })} />
              </label>
              <div className={s.options} role="group" aria-label="Fechas sugeridas">
                {[today, tomorrow, null].map(date => <button key={date ?? 'none'} type="button"
                  aria-pressed={editing.due_on === date} onClick={() => updateEditor({ due_on: date })}>{when(date)}</button>)}
              </div>
            </div>
          </>}
          {error && <p className={s.error} role="alert">{error}</p>}
          <div className={s.actions} key={String(deleting)}>
            {editing.id ? <button type="button" className={deleting ? s.cancel : s.danger}
              onClick={() => { setDeleting(!deleting); setError(''); }}>{deleting ? 'Cancelar' : 'Eliminar'}</button>
              : <button type="button" className={s.cancel} onClick={() => closeEditor(false)}>Cancelar</button>}
            <button disabled={!deleting && !editing.title.trim()} className={deleting ? s.danger : s.primary}>
              {pending ? 'Guardando…' : deleting ? 'Sí, eliminar' : editing.id ? 'Guardar' : 'Añadir tarea'}
            </button>
          </div>
        </fieldset>
      </form>}
    </MovementModal>
  </section></TaskCatalog.Provider>;
}
