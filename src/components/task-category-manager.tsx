'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { categoryToneFor } from '@/lib/category-icons.mjs';
import { TaskError, validateTaskCategory } from '@/lib/task-categories.mjs';
import { CategoryColorPicker, CategoryIconPicker } from './category-fields';
import CategoryIcon from './category-icon';
import MovementModal from './movement-modal';
import type { SaveTaskCategory, TaskCategory, TaskCategoryChange } from './task-categories';
import type { Task } from './task-list';
import palette from './category-color.module.css';
import fields from './categories.module.css';
import s from './task-category-manager.module.css';

export default function TaskCategoryManager({ categories, tasks, save, onSaved, onClose }: {
  categories: TaskCategory[]; tasks: Task[]; save: SaveTaskCategory;
  onSaved: (change: TaskCategoryChange) => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState<TaskCategory | null>(null);
  const [original, setOriginal] = useState<TaskCategory | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [pending, startSave] = useTransition();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const counts = new Map<string, number>();
  for (const { category } of tasks) {
    if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  const count = original ? counts.get(original.name) ?? 0 : 0;
  const heading = deleting ? '¿Eliminar categoría?' : original ? 'Editar categoría' : draft ? 'Nueva categoría' : 'Categorías de tareas';

  useEffect(() => {
    const node = panel.current!;
    node.closest('dialog')?.scrollTo(0, 0);
    node.querySelector<HTMLElement>(deleting ? '[data-cancel]' : draft ? 'input[name=name]' : '[data-new]')?.focus({ preventScroll: true });
  }, [draft?.id, deleting]);

  function edit(category: TaskCategory | null) {
    setNotice('');
    setError('');
    setOriginal(category);
    setDraft(category ?? { id: crypto.randomUUID(), name: '', icon: 'tag', color: 'teal' });
  }

  function back() {
    setError('');
    if (!deleting) {
      setOriginal(null);
      setDraft(null);
    }
    setDeleting(false);
  }

  function submit() {
    if (!draft || pending) return;
    const item = { ...draft, name: draft.name.trim() };
    const change: TaskCategoryChange = !original ? { ...item, type: 'create' }
      : deleting ? { type: 'delete', id: original.id, previous: original.name }
      : { ...item, type: 'edit', previous: original.name };
    setError('');
    startSave(async () => {
      try {
        validateTaskCategory(categories, change);
        const message = await save(change);
        if (message) { setError(message); return; }
        startSave(() => {
          onSaved(change);
          setDraft(null);
          setOriginal(null);
          setDeleting(false);
          setNotice(deleting ? 'Categoría eliminada.' : original ? 'Cambios guardados.' : 'Categoría creada.');
        });
      } catch (reason) {
        setError(reason instanceof TaskError ? reason.message : 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.');
      }
    });
  }

  return <MovementModal open variant="category" pending={pending} heading={heading} onClose={onClose}
    leading={draft && <button type="button" disabled={pending} className={s.back} aria-label="Volver" onClick={back}>
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>
    </button>}>
    <div className={s.panel} ref={panel}>
      {!draft ? <>
        <button type="button" data-new className={s.newCategory} onClick={() => edit(null)}>
          <span aria-hidden="true">＋</span>Nueva categoría
        </button>
        <p className={s.notice} role="status">{notice}</p>
        <ul className={s.list}>
          {categories.map(category => {
            const total = counts.get(category.name) ?? 0;
            return <li key={category.id}>
              <button type="button" onClick={() => edit(category)} aria-label={'Editar categoría ' + category.name}>
                <span className={`${s.tile} ${palette.tone}`} data-tone={categoryToneFor(category)}><CategoryIcon id={category.icon} /></span>
                <span className={s.copy}>{category.name}<small>{total === 1 ? '1 tarea' : total + ' tareas'}</small></span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 5l5 5M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1Z" /></svg>
              </button>
            </li>;
          })}
        </ul>
      </> : <form onSubmit={event => { event.preventDefault(); submit(); }} onChange={() => setError('')}>
        <fieldset className={fields.fields} disabled={pending}>
          {deleting && original ? <p className={s.confirm}>
            Se eliminará <strong>«{original.name}»</strong>.
            {count > 0 && (count === 1 ? ' La tarea se conservará en «Sin categoría».' : ' Las ' + count + ' tareas se conservarán en «Sin categoría».')}
          </p> : <>
            <div className={fields.identity}>
              <span className={`${fields.preview} ${palette.tone}`} data-tone={categoryToneFor(draft)}><CategoryIcon id={draft.icon} /></span>
              <label className={fields.nameLabel}>Nombre de la categoría
                <input name="name" required maxLength={40} value={draft.name} placeholder="Ej. Proyectos"
                  onChange={event => setDraft({ ...draft, name: event.target.value })} />
              </label>
            </div>
            <CategoryIconPicker icon={draft.icon} color={draft.color} onChange={icon => setDraft({ ...draft, icon })} />
            <CategoryColorPicker color={draft.color} onChange={color => setDraft({ ...draft, color })} />
          </>}
          {error && <p className={s.error} role="alert">{error}</p>}
          <div key={String(deleting)} className={s.actions}>
            {original && !deleting
              ? <button type="button" className={s.danger} onClick={() => { setDeleting(true); setError(''); }}>Eliminar</button>
              : <button data-cancel type="button" onClick={back}>Cancelar</button>}
            <button className={deleting ? s.danger : s.save} disabled={!deleting && !draft.name.trim()}>
              {pending ? 'Guardando…' : deleting ? 'Sí, eliminar' : original ? 'Guardar cambios' : 'Crear categoría'}
            </button>
          </div>
        </fieldset>
      </form>}
    </div>
  </MovementModal>;
}
