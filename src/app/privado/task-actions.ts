'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { changeTask, TaskError } from '@/lib/tasks.mjs';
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
