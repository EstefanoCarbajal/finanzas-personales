import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { Task } from './task-list';
import { initialTaskCategories } from '@/lib/task-categories.mjs';
import { categoryToneFor } from '@/lib/category-icons.mjs';
import CategoryIcon from './category-icon';
import palette from './category-color.module.css';
import s from './task-categories.module.css';

export type TaskCategory = { id: string; name: string; icon: string; color: string };
export type TaskCategoryChange =
  | (TaskCategory & { type: 'create' })
  | (TaskCategory & { type: 'edit'; previous: string })
  | { type: 'delete'; id: string; previous: string };
export type SaveTaskCategory = (change: TaskCategoryChange) => Promise<string>;
export const TaskCatalog = createContext<Pick<TaskCategory, 'name' | 'color' | 'icon'>[]>(initialTaskCategories);

export function CategoryName({ name }: { name: string | null }) {
  const category = useContext(TaskCatalog).find(item => item.name === name);
  const label = name === null ? 'Todas' : name || 'Sin categoría';
  return <span className={s.name} title={label}>
    {name ? <span className={`${s.symbol} ${palette.tone}`} data-tone={category ? categoryToneFor(category) : 'teal'}>
      <CategoryIcon id={category?.icon ?? 'tag'} />
    </span> : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={name === null ? 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z' : 'M4 4l16 16M8 3h4l9 9-3 3M3 8v4l9 9 3-3'} />
    </svg>}
    <span>{label}</span>
  </span>;
}

export function TaskCategories({ tasks, categories, value, onChange, pending, manage }: {
  manage?: () => void;
  tasks: Task[]; categories: string[]; value: string | null; onChange: (value: string | null) => void; pending: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const [limit, setLimit] = useState(2);
  const counts = new Map<string, number>();
  for (const task of tasks) {
    const name = task.category ?? '';
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      // Leave room for the disclosure and keep the active filter visible on narrow screens.
      setLimit(Math.max(2, Math.floor((entry.contentRect.width - 60) / 145)));
    });
    observer.observe(bar.current!);
    return () => observer.disconnect();
  }, []);

  const options = [null, ...categories, ''];
  const overflow = options.length > limit;
  const visible = expanded ? options : options.slice(0, limit);
  if (!visible.includes(value)) visible[visible.length - 1] = value;

  return <div className={s.bar} data-expanded={expanded} ref={bar} role="group" aria-label="Filtrar por categoría">
    {overflow && <button type="button" className={s.expand} aria-expanded={expanded}
      aria-label={expanded ? 'Contraer categorías' : 'Mostrar todas las categorías'} onClick={() => setExpanded(!expanded)}>
      <span>{expanded ? 'Menos' : 'Más'}</span>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>}
    <div className={s.row}>
      {visible.map(name =>
        <button type="button" key={name === null ? 'all' : 'tag-' + name} aria-pressed={name === value}
          disabled={pending} onClick={() => { onChange(name); setExpanded(false); }}>
          <CategoryName name={name} />
          <b>{name === null ? tasks.length : counts.get(name) ?? 0}</b>
        </button>)}
    </div>
    {manage && <button type="button" className={s.manage} disabled={pending} onClick={manage}
      aria-label="Gestionar categorías de tareas" aria-haspopup="dialog" title="Gestionar categorías de tareas">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 7h3m6 0h9M3 17h9m6 0h3" /><circle cx="9" cy="7" r="3" /><circle cx="15" cy="17" r="3" />
      </svg><span>Categorías</span>
    </button>}
  </div>;
}
