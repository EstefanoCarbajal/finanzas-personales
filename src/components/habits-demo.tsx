'use client';

import { useState, type ReactNode } from 'react';
import HabitsBoard, { shiftHabitDay, type HabitData } from './habits-board';
import type { DialogAction } from './use-action-dialog';

const today = '2026-11-11';
const names = ['Tomé agua', 'Alcancé mis pasos diarios', 'Leí mis páginas', 'Ahorré hoy', 'Comí saludable'];
const initial: HabitData = {
  habits: names.map((name, index) => ({ id: String(index), name })),
  history: [{ habit_id: '0', completed_on: today, points: 10 }, { habit_id: '2', completed_on: today, points: 10 }, ...[1, 2, 3].flatMap(offset => ['0', '1'].map(habit_id => ({ habit_id, completed_on: shiftHabitDay(today, -offset), points: 10 })))],
  rewards: [{ id: 'movie', name: 'Una tarde de películas', cost_points: 60 }, { id: 'rest', name: 'Tiempo solo para mí', cost_points: 100 }, { id: 'adventure', name: 'Una escapada de fin de semana', cost_points: 250 }],
  points: 80, earned: 80, spent: 0, redeemedThisWeek: false,
};

export default function HabitsDemo({ children }: { children: ReactNode }) {
  const [data, setData] = useState(initial);
  const complete: DialogAction = async (_, form) => {
    const id = String(form.get('habit_id')), day = String(form.get('day'));
    if (data.history.some(h => h.habit_id === id && h.completed_on === day)) return { success: false, message: 'Ya registraste este hábito.' };
    setData(current => ({
      ...current, history: [...current.history, { habit_id: id, completed_on: day, points: 10 }],
      points: current.points + 10, earned: current.earned + 10,
    }));
    return { success: true, message: '¡Hábito cumplido! Sumaste 10 puntos.' };
  };
  const redeem: DialogAction = async (_, form) => {
    const reward = data.rewards.find(item => item.id === form.get('reward_id'));
    if (!reward || data.redeemedThisWeek || data.points < reward.cost_points) return { success: false, message: 'Canje no disponible.' };
    setData(current => ({ ...current, points: current.points - reward.cost_points, spent: current.spent + reward.cost_points, redeemedThisWeek: true }));
    return { success: true, message: 'Recompensa canjeada en la demo.' };
  };
  function create(kind: 'habit' | 'reward'): DialogAction {
    return async (_, form) => {
      const name = String(form.get('name') || '').trim();
      const cost = Number(form.get('cost_points'));
      if (!name || name.length > (kind === 'habit' ? 80 : 100)) return { success: false, message: 'Escribe un nombre válido.' };
      if (kind === 'reward' && (!Number.isInteger(cost) || cost < 10 || cost > 999999)) return { success: false, message: 'Elige entre 10 y 999 999 puntos.' };
      const entries = kind === 'habit' ? data.habits : data.rewards;
      if (entries.some(item => item.name.toLocaleLowerCase('es-PE') === name.toLocaleLowerCase('es-PE'))) {
        return { success: false, message: 'Ya tienes un elemento con ese nombre en la demo.' };
      }
      const id = crypto.randomUUID();
      setData(current => kind === 'habit'
        ? { ...current, habits: [...current.habits, { id, name }] }
        : { ...current, rewards: [...current.rewards, { id, name, cost_points: cost }].sort((a, b) => a.cost_points - b.cost_points) });
      return { success: true, message: kind === 'habit' ? 'Hábito añadido a la demo.' : 'Recompensa añadida a la demo.' };
    };
  }
  return <HabitsBoard demo data={data} today={today} goals={children} createHabit={create('habit')}
    createReward={create('reward')} complete={complete} redeem={redeem} />;
}
