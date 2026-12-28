import { FinancialPeriodProvider } from '@/components/financial-period';
import { currentSummaryMonth, selectedSummaryMonth } from '@/lib/summary-period.mjs';
import SummaryGoal from '@/components/summary-goal';
import CreditCards from '@/components/credit-cards';
import { creditCards } from '@/lib/credit.mjs';
import { addCreditCard, updateCreditCard, removeCreditCard } from './credit-actions';
import { addMovement, addBudget, manageBudget } from './actions';
import { readPiggybanks } from '@/lib/piggybanks.mjs';
import { addPiggybank, freePiggybank, increasePiggybank, changePiggybankName } from './piggybank-actions';
import UserDirectory from '@/components/user-directory';
import UserCreateForm from '@/components/user-create-form';
import { editOrDeleteUser, addPrivateUser } from './user-actions';
import { readManagedUsers, isUserAdmin } from '@/lib/user-management.mjs';
import SettingsWorkspace from '@/components/settings-workspace';
import { saveCredentials } from './settings-actions';
import { randomUUID } from 'node:crypto';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { readDashboard, todayLima } from '@/lib/repository.mjs';
import { soles, decimal, toCents } from '@/lib/money.mjs';
import { readBudgetLimits, readScheduledPayments } from '@/lib/planning.mjs';
import { readGoals } from '@/lib/goals.mjs';
import { readHabitDashboard } from '@/lib/habits.mjs';
import { signOut } from '@/app/login/actions';
import MovementsWorkspace from '@/components/movements-workspace';
import SetupForms from './setup-forms';
import MovementsTable from './movements-table';
import SummaryWithRegistration from './summary-with-registration';
import PlanningPanel from './planning-panel';
import GoalsPanel from './goals-panel';
import HabitsRewards from './habits-rewards';
import TaskList from '@/components/task-list';
import { readTasks, readTaskCategories, taskCategoriesAvailable } from '@/lib/tasks.mjs';
import { saveTask, saveTaskCategory } from './task-actions';
import PrivateDashboardShell from './private-dashboard-shell';
import AccountsWorkspace from '@/components/accounts-workspace';
import CategoriesSection from '@/components/categories-section';
import { readAvatar, readBalanceHidden, readSummaryStartDay } from '@/lib/profile.mjs';
import { updateAvatar, updateBalanceHidden, updateSummaryStartDay } from './profile-actions';
import { updateAccountOrder, editCategory, removeCategory, editAccount, adjustAccount, removeAccount, toggleAccountSummary } from './actions';

export const dynamic = 'force-dynamic';
const sections = ['resumen', 'movimientos', 'cuentas', 'categorias', 'metas', 'pagos', 'tareas', 'configuracion'] as const;
type Section = typeof sections[number];

export default async function PrivatePage({ searchParams }: { searchParams: Promise<{ seccion?: string | string[]; mes?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const rawSection = Array.isArray(params.seccion) ? params.seccion[0] : params.seccion;
  const requested = rawSection === 'planificacion' || rawSection === 'habitos' ? 'metas' : rawSection;
  const section: Section = sections.includes(requested as Section) ? requested as Section : 'resumen';
  const canCreateUsers = section === 'configuracion' && await isUserAdmin(db(), user.id);
  const taskCategories = section === 'tareas' && await taskCategoriesAvailable(db());
  const managedUsers = canCreateUsers ? await readManagedUsers(db(), user.id) : [];
  const avatar = await readAvatar(db(), user.id);
  const balanceHidden = section === 'resumen' ? await readBalanceHidden(db(), user.id) : false;
  const summaryDay = await readSummaryStartDay(db(), user.id);
  const today = todayLima();
  const currentMonth = currentSummaryMonth(today, summaryDay);
  const selectedMonth = selectedSummaryMonth(params.mes);
  const month = selectedMonth && selectedMonth <= currentMonth ? selectedMonth : currentMonth;
  const data = await readDashboard(db(), user.id, section === 'cuentas', today);
  const cashAccounts = data.accounts.filter((account: { account_type: string }) => account.account_type !== 'credit');
  const piggybanks = section === 'cuentas' ? await readPiggybanks(db(), user.id) : [];
  const cards = creditCards(data.accounts, data.movements);
  const availableByCurrency = Object.fromEntries(['PEN', 'USD'].map(currency => [currency, decimal(cards.filter((card: { currency?: string; available: string }) => (card.currency || 'PEN') === currency).reduce((sum: bigint, card: { available: string }) => sum + toCents(card.available), BigInt(0)))]));
  const cardWorkspace = <CreditCards movements={data.movements} update={updateCreditCard} remove={removeCreditCard} cards={cards} accounts={cashAccounts} today={today} create={addCreditCard} pay={async (form: FormData) => { 'use server'; return addMovement({ message: '', success: false }, form); }} />;
  const limits = section === 'categorias' ? await readBudgetLimits(db(), user.id) : [];
  const payments = section === 'pagos' ? await readScheduledPayments(db(), user.id) : [];
  const [goals, habits] = await Promise.all([
    section === 'metas' || section === 'resumen' ? readGoals(db(), user.id) : null,
    section === 'metas' ? readHabitDashboard(db(), user.id, today) : null,
  ]);

  return <FinancialPeriodProvider day={summaryDay} saveDay={updateSummaryStartDay} today={today} initialMonth={selectedMonth}><PrivateDashboardShell active={section} avatar={avatar} saveAvatarAction={updateAvatar} accounts={data.accounts} categories={data.categories} today={today} requestId={randomUUID()} sessionAction={<form action={signOut}><button type="submit">Cerrar sesión</button></form>}>
      <div className="content">
        {section === 'tareas' && <TaskList today={today} categoriesEnabled={taskCategories}
          catalog={await readTaskCategories(db(), user.id)} saveCategory={saveTaskCategory}
          tasks={await readTasks(db(), user.id, taskCategories)} save={saveTask} />}
        {section === 'resumen' && data && <>
          <section className="page-heading" id="resumen"><h1>Tu resumen</h1></section>
          <SummaryWithRegistration upcoming={data.upcoming} categories={data.categories} initialBalanceHidden={balanceHidden} saveBalanceHidden={updateBalanceHidden} movements={data.movements} today={today} balances={data.totals.byCurrency ?? {}} />
          <SummaryGoal goal={goals?.[0]} />
        </>}
        {section === 'movimientos' && data && <>
          <MovementsWorkspace><MovementsTable movements={data.movements} upcoming={data.upcoming} accounts={data.accounts} categories={data.categories} today={today} /></MovementsWorkspace>
        </>}
        {section === 'cuentas' && data && <>

          <AccountsWorkspace adjustments={data.adjustments} adjustAccount={adjustAccount} movements={data.movements} piggybanks={piggybanks} piggybankActions={{ create: addPiggybank, release: freePiggybank, topUp: increasePiggybank, rename: changePiggybankName }} today={today} creditSection={cardWorkspace} currencyTotals={data.totals.byCurrency || {}} availableByCurrency={availableByCurrency} accounts={cashAccounts} balances={data.totals.accounts} saveOrder={updateAccountOrder} toggleSummaryAccount={toggleAccountSummary} renameAccount={editAccount} removeAccount={removeAccount} accountForm={<SetupForms />} />
        </>}
        {section === 'categorias' && <CategoriesSection upcoming={data.upcoming} budgets={{ limits, save: addBudget, manage: manageBudget }} categories={data.categories} movements={data.movements} creation={<SetupForms category />} editCategory={editCategory} removeCategory={removeCategory} />}
        {section === 'metas' && goals && habits && <HabitsRewards data={habits} today={today}>
          <GoalsPanel accounts={cashAccounts} goals={goals} today={today} />
        </HabitsRewards>}
        {section === 'pagos' && <PlanningPanel accounts={data.accounts} categories={data.categories} payments={payments} month={month} today={today} />}
        {section === 'configuracion' && <SettingsWorkspace userCreation={canCreateUsers ? <UserCreateForm create={addPrivateUser}><UserDirectory users={managedUsers} manage={editOrDeleteUser} /></UserCreateForm> : undefined} email={user.email} saveAction={saveCredentials} creditCards={cardWorkspace} />}
      </div>
  </PrivateDashboardShell></FinancialPeriodProvider>;
}
