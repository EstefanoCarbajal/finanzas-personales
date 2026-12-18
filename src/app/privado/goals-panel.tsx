'use client';

import GoalsWorkspace, { type SavingsGoal } from '@/components/goals-workspace';
import { changeGoal, addGoal, addGoalContribution } from './actions';

export default function GoalsPanel({ accounts, goals, today }: {
  accounts: { id: string; name: string }[]; goals: SavingsGoal[]; today: string;
}) {
  return <GoalsWorkspace goals={goals} accounts={accounts} today={today}
    manage={changeGoal} create={addGoal} contribute={addGoalContribution} />;
}
