'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { changeTask, changeTaskCategory, TaskError } from '@/lib/tasks.mjs';
import type { TaskCategoryChange } from '@/components/task-categories';
import type { TaskChange } from '@/components/task-list';

export async function saveTask(change: TaskChange) {
  const user = await requireUser();
  try {
    await changeTask(db(), user.id, change);
  } catch (error) {
    return error instanceof TaskError ? error.message : 'No se pudo guardar. Inténtalo de nuevo.';
  }
  revalidatePath('/privado');
  return '';
}

export async function saveTaskCategory(change: TaskCategoryChange) {
  const user = await requireUser();
  try {
    await changeTaskCategory(db(), user.id, change);
  } catch (error) {
    return error instanceof TaskError ? error.message : 'No se pudo guardar la categoría. Inténtalo de nuevo.';
  }
  revalidatePath('/privado');
  return '';
}
