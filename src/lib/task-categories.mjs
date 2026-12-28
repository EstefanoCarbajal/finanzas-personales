import { validCategoryColor, validCategoryIcon } from './category-icons.mjs';

export const initialTaskCategories = [
  { name: 'Personales', icon: 'heart', color: 'pink' },
  { name: 'Trabajo', icon: 'work', color: 'blue' },
  { name: 'Estudio', icon: 'education', color: 'violet' },
];

export class TaskError extends Error {}

export function taskCategory(value) {
  if (value == null) return null;
  if (typeof value !== 'string' || value.trim().length > 40 || /[\u0000-\u001f]/.test(value)) {
    throw new TaskError('Escribe una categoría de hasta 40 caracteres.');
  }
  return value.trim() || null;
}

const key = name => name.normalize('NFC').toLocaleLowerCase('es-PE');

export function validateTaskCategory(categories, change) {
  const { type, id, icon, color } = change ?? {};
  if (!['create', 'edit', 'delete'].includes(type) || typeof id !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)) {
    throw new TaskError('Categoría inválida.');
  }
  const current = categories.find(item => item.id === id);
  if (type !== 'create' && (!current || current.name !== change.previous)) {
    throw new TaskError('La categoría cambió o ya no existe. Actualiza la página.');
  }
  if (type === 'delete') return current;
  const name = taskCategory(change.name);
  if (!name) throw new TaskError('Escribe un nombre para la categoría.');
  if (!validCategoryIcon(icon) || !(color === 'auto' || validCategoryColor(color))) {
    throw new TaskError('Elige un icono y un color válidos.');
  }
  if (current?.name !== name) {
    if (['todas', 'sin categoría'].includes(key(name))) throw new TaskError('Ese nombre está reservado para los filtros.');
    if (categories.some(item => item.id !== id && key(item.name) === key(name))) {
      throw new TaskError('Ya tienes una categoría con ese nombre.');
    }
  }
  if (type === 'create' && current && (current.name !== name || current.icon !== icon || current.color !== color)) {
    throw new TaskError('Esta categoría ya se guardó. Actualiza la página.');
  }
  return { id, name, icon, color };
}
