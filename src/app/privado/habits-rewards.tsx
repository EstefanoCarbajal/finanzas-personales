'use client';

import type { ReactNode } from 'react';
import { addHabit, changeHabit, changeReward, addPersonalReward, completeHabit, redeemReward } from './actions';
import HabitsBoard, { type HabitData } from '@/components/habits-board';

export default function HabitsRewards({ data, today, children }: { data: HabitData; today: string; children: ReactNode }) {
  return <HabitsBoard data={data} today={today} goals={children}
    changeHabit={changeHabit} createHabit={addHabit} changeReward={changeReward} createReward={addPersonalReward} complete={completeHabit} redeem={redeemReward} />;
}
