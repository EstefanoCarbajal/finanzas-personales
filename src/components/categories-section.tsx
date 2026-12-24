'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { categoryToneFor, categoryIconFor } from '@/lib/category-icons.mjs';
import CategoryIcon from './category-icon';
import { CategoryInputs } from './category-fields';
import CategoryDeleteDialog from './category-delete-dialog';
import MovementModal from './movement-modal';
import { WalletCreateContext } from './wallet-create-modal';
import CategoryBudgets, { type BudgetProps } from './category-budgets';
import CategoryInsights from './category-insights';
import type { PrivateMovement } from '@/app/privado/movements-table';
import s from './categories.module.css';
import palette from './category-color.module.css';

export type CategoryItem = { id: string; name: string; kind: string; icon?: string | null; color?: string | null };
export type CategoryChange = { name: string; kind: string; icon: string; color: string };
type Result = { success: boolean; message: string };
export type EditCategory = (id: string, input: CategoryChange) => Promise<Result>;
export type RemoveCategory = (id: string) => Promise<Result>;

function CategoryEditor({ category, save, onSaved, pending, onPending, onDelete }: {
  category: CategoryItem; save: EditCategory; onSaved: (message: string) => void;
  pending: boolean; onPending: (pending: boolean) => void; onDelete: () => void;
}) {
  const [name, setName] = useState(category.name);
  const [kind, setKind] = useState(category.kind);
  const [icon, setIcon] = useState(categoryIconFor(category));
  const [color, setColor] = useState(category.color || 'auto');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    onPending(true);
    setError('');
    try {
      const result = await save(category.id, { name, kind, icon, color });
      if (result.success) onSaved(result.message);
      else setError(result.message);
    } catch {
      setError('No pudimos guardar la categoría. Inténtalo otra vez.');
    } finally {
      onPending(false);
    }
  }

  return <form onSubmit={submit} aria-label={`Editar categoría ${category.name}`} aria-busy={pending}>
    <fieldset disabled={pending} className={s.fields}>
      <CategoryInputs editing name={name} onNameChange={setName} kind={kind} onKindChange={setKind}
        icon={icon} onIconChange={setIcon} color={color} onColorChange={setColor} />
      <p role="status" className={s.message}>{error}</p>
      <div className={s.editorFooter}>
        <button type="button" className={s.removeButton} onClick={onDelete} aria-label="Eliminar categoría">Eliminar</button>
        <button className={s.save}>{pending ? 'Guardando…' : 'Guardar cambios'}<span aria-hidden="true">✓</span></button>
      </div>
    </fieldset>
  </form>;
}

const groups = [
  { kind: 'expense', label: 'Gastos', arrow: '↗' },
  { kind: 'income', label: 'Ingresos', arrow: '↙' },
];

export default function CategoriesSection({ upcoming, budgets, categories, creation, editCategory, removeCategory, movements, demo = false }: {
  budgets: BudgetProps; categories: CategoryItem[]; creation: ReactNode; editCategory: EditCategory;
  removeCategory: RemoveCategory; movements: PrivateMovement[]; upcoming: PrivateMovement[]; demo?: boolean;
}) {
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [removing, setRemoving] = useState(false);
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const tiles = useRef(new Map<string, HTMLButtonElement>());
  const creator = useRef<HTMLButtonElement>(null);
  const previous = useRef(categories);
  const focusId = useRef<string | null>(null);

  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(''), 2800);
    return () => clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    // Reveal a newly created category or one moved to a different group.
    const oldKinds = new Map(previous.current.map(item => [item.id, item.kind]));
    previous.current = categories;
    const added = categories.find(item => oldKinds.get(item.id) !== item.kind);
    if (added) setExpanded(current => ({ ...current, [added.kind]: true }));
  }, [categories]);

  useEffect(() => {
    if (!focusId.current || editing || saving) return;
    const button = tiles.current.get(focusId.current);
    if (button && !button.getClientRects().length) {
      const item = categories.find(category => category.id === focusId.current);
      if (item && !expanded[item.kind]) {
        setExpanded(current => ({ ...current, [item.kind]: true }));
        return;
      }
    }
    (button ?? Array.from(tiles.current.values()).find(node => node.getClientRects().length) ?? creator.current)?.focus();
    focusId.current = null;
  }, [editing, saving, categories, expanded]);

  function finishCreate() {
    setCreating(false);
    setFormKey(key => key + 1);
    setStatus('Categoría creada.');
  }

  function closeEditor(message = '') {
    focusId.current = editing?.id ?? null;
    setRemoving(false);
    setEditing(null);
    setStatus(message);
  }

  return <>
    <section className={s.section} aria-labelledby="categories-title">
      <header className={s.heading}>
        <h1 id="categories-title">Categorías</h1>
        {demo && <small>Demo · Se reinicia al recargar</small>}
        <button ref={creator} type="button" className={s.newCategoryButton} aria-haspopup="dialog"
          onClick={() => { setStatus(''); setCreating(true); }}>
          <span aria-hidden="true">+</span>Nueva categoría
        </button>
      </header>
      <div className={s.groups}>
        {groups.map(({ kind, label, arrow }) => {
          const items = categories.filter(category => category.kind === kind);
          const open = expanded[kind] ?? false;
          return <div key={kind} className={s.group}>
            <h2 className={s.groupTitle} data-kind={kind} id={kind + '-title'}>
              <span aria-hidden="true">{arrow}</span>{label}<b>{items.length}</b>
            </h2>
            <ul id={kind + '-categories'} aria-labelledby={kind + '-title'} className={s.tiles} data-open={open}>
              {items.map(category => <li key={category.id}>
                <button ref={node => { if (node) tiles.current.set(category.id, node); else tiles.current.delete(category.id); }}
                  type="button" className={`${s.tile} ${palette.tone}`} data-tone={categoryToneFor(category)}
                  aria-label={`Editar categoría ${category.name}`} title={`Editar · ${category.name}`} aria-haspopup="dialog"
                  onClick={() => { setEditing(category); setStatus(''); }}>
                  <span className={s.icon}><CategoryIcon id={categoryIconFor(category)} /></span>
                  <strong>{category.name}</strong>
                  <span className={s.editMark} aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                      <path d="m4 15 12-12a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1zM14 5l5 5" />
                    </svg>
                  </span>
                </button>
              </li>)}
              {!items.length && <li className={s.empty}>Sin categorías</li>}
            </ul>
            {items.length > 4 && <button type="button" className={s.more} data-mobile={items.length <= 6}
              aria-expanded={open} aria-controls={kind + '-categories'} aria-label={`${open ? 'Ver menos' : 'Ver más'} categorías de ${label.toLowerCase()}`}
              onClick={() => setExpanded(current => ({ ...current, [kind]: !open }))}>
              {open ? 'Ver menos' : 'Ver más'}
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
            </button>}
          </div>;
        })}
      </div>
      <div role="status" className={s.status}>{status}</div>
      <MovementModal open={creating} variant="category" heading="Nueva categoría" pending={saving} onClose={() => setCreating(false)}>
        <WalletCreateContext.Provider key={formKey} value={{ finish: finishCreate, setPending: setSaving }}>
          {creation}
        </WalletCreateContext.Provider>
      </MovementModal>
      <MovementModal open={!!editing && !removing} variant="category" heading="Editar categoría" pending={saving} onClose={() => closeEditor()}>
        {editing && <CategoryEditor key={editing.id} category={editing} save={editCategory} pending={saving}
          onPending={setSaving} onSaved={closeEditor} onDelete={() => setRemoving(true)} />}
      </MovementModal>
      {editing && removing && <CategoryDeleteDialog category={editing} remove={removeCategory} onBusy={setSaving}
        onClose={() => setRemoving(false)} onRemoved={closeEditor} />}
    </section>
    <CategoryBudgets {...budgets} categories={categories} movements={movements} demo={demo} />
    <CategoryInsights upcoming={upcoming} movements={movements} categories={categories} />
  </>;
}
