'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { validAvatar } from '@/lib/avatars.mjs';
import { saveAvatar, saveBalanceHidden, saveSummaryStartDay } from '@/lib/profile.mjs';

export async function updateAvatar(avatarId: string) {
  const user = await requireUser();
  if (!validAvatar(avatarId)) return { success: false, message: 'Elige uno de los avatares disponibles.' };
  try { await saveAvatar(db(), user.id, avatarId); }
  catch { return { success: false, message: 'No pudimos guardar tu avatar. Inténtalo de nuevo.' }; }
  revalidatePath('/privado');
  return { success: true, message: 'Avatar actualizado' };
}

export async function updateBalanceHidden(hidden: boolean) {
  const user = await requireUser();
  if (typeof hidden !== 'boolean') return { success: false, message: 'La preferencia no es válida.' };
  try { await saveBalanceHidden(db(), user.id, hidden); }
  catch { return { success: false, message: 'No pudimos guardar la preferencia. Inténtalo de nuevo.' }; }
  revalidatePath('/privado');
  return { success: true, message: '' };
}

export async function updateSummaryStartDay(day: number) {
  const user = await requireUser();
  try { await saveSummaryStartDay(db(), user.id, day); }
  catch { return { success: false, message: 'No se pudo guardar el inicio del mes. Inténtalo de nuevo.' }; }
  revalidatePath('/privado');
  return { success: true, message: '' };
}
