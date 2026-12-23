'use client';
import { useWalletHistory } from './use-wallet-history';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import AccountDetail, { type Piggybank, type PiggybankActions } from './account-detail';
import { CreditCardView, CreditCurrency } from './credit-cards';
import type { PrivateMovement } from '@/app/privado/movements-table';
import { walletMoney } from './wallet-money';
import { accountAllocation } from '@/lib/piggybank-policy.mjs';
import AccountCards from './account-cards';
import s from './accounts.module.css';
import w from './wallet.module.css';
import type { Adjustment, AdjustAccount, RenameAccount, RemoveAccount } from './account-actions';
import WalletCreateModal, { WalletCreateContext } from './wallet-create-modal';
import { bankOf, orderedAccounts, reorderBankAccounts, reorderBanks } from '@/lib/wallet-order.mjs';

export type Account = { id: string; name: string; bank_code?: string | null; currency?: string; opening_balance?: string; sort_order?: number | null; summary_selected?: boolean };
function WalletIcon({ name }: { name: 'wallet' | 'debt' | 'credit' | 'sort' }) {
  const paths = {
    wallet: 'M18 8V4L5 6q-2 .3-2 3v9q0 2 2 2h14q2 0 2-2V10q0-2-2-2H4m17 4h-5a2 2 0 0 0 0 4h5',
    debt: 'M6 18 18 6M7 6h11v11',
    credit: 'M3 10h18M6 5h12q3 0 3 3v8q0 3-3 3H6q-3 0-3-3V8q0-3 3-3Zm1 10h4',
    sort: 'M7 20V4L3 8m4-4 4 4m6-4v16l4-4m-4 4-4-4',
  };
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export default function AccountsWorkspace({ accounts, balances, accountForm, saveOrder, toggleSummaryAccount, adjustments, adjustAccount, renameAccount, removeAccount, creditSection, currencyTotals, availableByCurrency, movements, piggybanks, piggybankActions, today, notice, demo = false }: {
  movements: PrivateMovement[]; piggybanks: Piggybank[]; piggybankActions: PiggybankActions; today: string; notice?: string; demo?: boolean;
  creditSection: ReactNode; currencyTotals: Record<string, { cash: string; debt: string }>; availableByCurrency: Record<string, string>;
  accounts: Account[]; balances: Record<string, string>;
  accountForm: ReactNode;
  adjustments: Adjustment[]; adjustAccount: AdjustAccount;
  renameAccount: RenameAccount; removeAccount: RemoveAccount;
  saveOrder: (ids: string[]) => Promise<{ success: boolean; message: string }>;
  toggleSummaryAccount: (id: string, selected: boolean) => Promise<{ success: boolean; message: string }>;
}) {
  const [currency, setCurrency] = useState('PEN');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [accountPending, setAccountPending] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [accountOrder, setAccountOrder] = useState(() => [...accounts].sort((a, b) => (a.sort_order ?? Infinity) - (b.sort_order ?? Infinity)).map(account => account.id));
  const [orderSaving, setOrderSaving] = useState(false);
  const [orderMessage, setOrderMessage] = useState('');
  const orderSavingRef = useRef(false);
  const orderRef = useRef(accountOrder);
  const [selectedAccount, setSelectedAccount] = useWalletHistory("accountDetail");
  const container = useRef<HTMLDivElement>(null);
  const lastAccount = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (selectedAccount) {
      container.current?.querySelector<HTMLElement>('#account-detail-title')?.focus({ preventScroll: true });
      container.current?.scrollIntoView({ block: 'start' });
    }
    else if (lastAccount.current) container.current?.querySelector<HTMLElement>(`[data-account-card="${lastAccount.current}"]`)?.focus({ preventScroll: true });
  }, [selectedAccount]);
  useEffect(() => {
    // Keep Forward working after a private piggybank action refreshes this entry.
    if (!demo && selectedAccount && !window.history.state?.accountDetail) {
      window.history.replaceState({ ...window.history.state, accountDetail: selectedAccount }, '');
    }
  }, [demo, piggybanks, selectedAccount]);

  const [selectionOverrides, setSelectionOverrides] = useState<Record<string, boolean>>({});
  const accountsWithSelection = orderedAccounts(accounts, accountOrder).map(account => ({ ...account, summary_selected: selectionOverrides[account.id] ?? account.summary_selected ?? true }));
  const visibleAccounts = accountsWithSelection.filter(account => (account.currency || 'PEN') === currency);
  const selectedAccounts = visibleAccounts.filter(account => account.summary_selected !== false);
  const allocations = Object.fromEntries(accounts.map(account => [account.id, accountAllocation(balances[account.id] || '0.00', piggybanks.filter(bank => bank.account_id === account.id))]));
  const favoritesTotal = selectedAccounts.reduce((sum, account) => sum + BigInt((balances[account.id] || '0.00').replace('.', '')), BigInt(0));
  const favoriteAmount = `${favoritesTotal < 0 ? '-' : ''}${((favoritesTotal < 0 ? -favoritesTotal : favoritesTotal) / BigInt(100)).toString()}.${((favoritesTotal < 0 ? -favoritesTotal : favoritesTotal) % BigInt(100)).toString().padStart(2, '0')}`;
  const bankGroups = [...new Set(visibleAccounts.map(bankOf))] as string[];
  async function persistOrder(ids: string[]) {
    if (orderSavingRef.current) return { success: false, message: 'Espera a que termine de guardarse el orden.' };
    const previous = orderedAccounts(accounts, orderRef.current).map(account => account.id);
    orderSavingRef.current = true;
    setOrderSaving(true);
    orderRef.current = ids;
    setAccountOrder(ids);
    try {
      const result = await saveOrder(ids);
      if (!result.success) throw new Error(result.message);
      setOrderMessage('');
      return result;
    } catch (error) {
      orderRef.current = previous;
      setAccountOrder(previous);
      const message = error instanceof Error ? error.message : 'No pudimos guardar el orden.';
      setOrderMessage(message);
      return { success: false, message };
    } finally { orderSavingRef.current = false; setOrderSaving(false); }
  }
  async function saveGroupOrder(bank: string, ids: string[]) {
    try {
      const current = orderedAccounts(accounts, orderRef.current);
      const visibleIds = new Set(visibleAccounts.filter(account => bankOf(account) === bank).map(account => account.id));
      const visibleOrder = new Set(ids);
      if (ids.length !== visibleIds.size || visibleOrder.size !== visibleIds.size || ids.some(id => !visibleIds.has(id))) throw new Error('Las cuentas cambiaron. Actualiza la página.');
      let index = 0;
      const groupIds = current.filter(account => bankOf(account) === bank).map(account => visibleIds.has(account.id) ? ids[index++] : account.id);
      return await persistOrder(reorderBankAccounts(current, bank, groupIds));
    } catch (error) { return { success: false, message: error instanceof Error ? error.message : 'No pudimos guardar el orden.' }; }
  }
  const selectedTotals = currencyTotals[currency] || { cash: '0.00', debt: '0.00' };
  const selectedAvailable = availableByCurrency[currency] || '0.00';
  async function toggleSelection(id: string, selected: boolean) {
    const previous = accountsWithSelection.find(account => account.id === id)?.summary_selected ?? true;
    setSelectionOverrides(current => ({ ...current, [id]: selected }));
    try {
      const result = await toggleSummaryAccount(id, selected);
      if (!result.success) setSelectionOverrides(current => ({ ...current, [id]: previous }));
      return result;
    } catch {
      setSelectionOverrides(current => ({ ...current, [id]: previous }));
      return { success: false, message: 'No pudimos actualizar el total de cuentas.' };
    }
  }
  const active = accounts.find(account => account.id === selectedAccount);
  if (active) return <div ref={container} className={w.accountDetail}><AccountDetail key={active.id} adjustments={adjustments.filter(row => row.account_id === active.id)} account={active} balance={balances[active.id] || '0.00'} movements={movements} banks={piggybanks.filter(bank => bank.account_id === active.id)} today={today} actions={piggybankActions} demo={demo} onBack={() => setSelectedAccount(null)} /></div>;
  return <CreditCardView cards={creditSection}><div ref={container} className={s.workspace}>
    <WalletCreateModal open={creatingAccount} onClose={() => setCreatingAccount(false)} pending={accountPending} kind="account">
      <WalletCreateContext.Provider value={{ currency, setPending: setAccountPending, finish: code => {
        setCreatingAccount(false);
        if (code) setCurrency(code);
        setReordering(false);
        setOrderMessage('');
      } }}>
        {accountForm}
      </WalletCreateContext.Provider>
    </WalletCreateModal>
    <section className={w.wallet} aria-labelledby="wallet-title">
      <header className={w.heading}>
        <h1 id="wallet-title">Cuentas</h1>
        {demo && <small role="status">{notice || 'Demo · Se reinicia al recargar'}</small>}
        <button type="button" className={w.createAccount} aria-haspopup="dialog" onClick={() => setCreatingAccount(true)}>
          <span aria-hidden="true">+</span> Nueva cuenta
        </button>
      </header>

      <div className={w.balances}>
        <dl className={w.overview}>
          <div className={w.cashTotal}>
            <dt><WalletIcon name="wallet" />Saldo seleccionado</dt>
            <dd aria-live="polite">{walletMoney(favoriteAmount, currency)}</dd>
          </div>
          <div>
            <dt><WalletIcon name="debt" />Deuda en tarjetas</dt>
            <dd>{walletMoney(selectedTotals.debt, currency)}</dd>
          </div>
          <div>
            <dt><WalletIcon name="credit" />Crédito disponible</dt>
            <dd>{walletMoney(selectedAvailable, currency)}</dd>
          </div>
        </dl>
        <div className={w.currency} role="group" aria-label="Filtrar por moneda">
          {['PEN', 'USD'].map(code => <button key={code} type="button" aria-pressed={currency === code}
            disabled={orderSaving} onClick={() => { setCurrency(code); setReordering(false); setOrderMessage(''); }}>{code}</button>)}
        </div>
      </div>

      <section className={w.cashGroup} aria-labelledby="accounts-list-title">
        <header className={`${w.groupHeading} ${w.cashHeading}`}>
          <div className={w.cashTitle}>
            <h2 id="accounts-list-title">Dinero libre</h2>
            <button type="button" className={w.helpButton} aria-label="¿Qué es el dinero libre?"
              aria-controls="cash-help" aria-expanded={showHelp} onClick={() => setShowHelp(open => !open)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-9v.3" />
              </svg>
            </button>
          </div>
          {!!visibleAccounts.length && !reordering && <span className={w.selection} role="status">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <rect x="1" y="1" width="18" height="18" rx="6" fill="currentColor" />
              <path d="m5.5 10 3 3 6-6" stroke="var(--theme-raised, #fff)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {selectedAccounts.length} de {visibleAccounts.length} en el saldo
          </span>}
          {(visibleAccounts.length > 1 || reordering) &&
            <button type="button" className={w.reorderButton} aria-pressed={reordering} disabled={orderSaving} onClick={() => setReordering(value => !value)}>
              <WalletIcon name="sort" />{reordering ? 'Listo' : 'Ordenar'}
            </button>}
        </header>
        <p id="cash-help" hidden={!showHelp} className={w.help}>
          El dinero libre excluye lo que guardaste en alcancías. El saldo seleccionado suma las cuentas marcadas con sus alcancías.
        </p>
        {reordering && visibleAccounts.length > 1 && <p className={w.sortHint}>
          {bankGroups.length === visibleAccounts.length
            ? 'Usa las flechas para mover los bancos.'
            : 'Usa las flechas para ordenar. También puedes arrastrar cuentas del mismo banco.'}
        </p>}
        {!visibleAccounts.length && <div className={w.emptyCash}>
          <WalletIcon name="wallet" />
          <p>Sin cuentas en {currency}</p>
          <button type="button" aria-haspopup="dialog" onClick={() => setCreatingAccount(true)}>Crear cuenta en {currency}</button>
        </div>}
        <div className={w.groups}>
          {bankGroups.map((bank, index) => {
            const members = visibleAccounts.filter(account => bankOf(account) === bank);
            return <div key={bank} data-bank={bank} className={w.bankGroup}>
              {bankGroups.length > 1 &&
                <div className={w.bankHeading}>
                  <h3>{bank}</h3>
                  {reordering && <>
                    <button type="button" aria-label={`Subir ${bank}`} disabled={orderSaving || index === 0}
                      onClick={() => void persistOrder(reorderBanks(orderedAccounts(accounts, orderRef.current), bank, bankGroups[index - 1]))}>↑</button>
                    <button type="button" aria-label={`Bajar ${bank}`} disabled={orderSaving || index === bankGroups.length - 1}
                      onClick={() => void persistOrder(reorderBanks(orderedAccounts(accounts, orderRef.current), bank, bankGroups[index + 1]))}>↓</button>
                  </>}
                </div>}
              <AccountCards adjustAccount={adjustAccount} accounts={members} balances={balances} allocations={allocations} saveOrder={ids => saveGroupOrder(bank, ids)}
                toggleSummaryAccount={toggleSelection} renameAccount={renameAccount} removeAccount={removeAccount}
                reordering={reordering} onOpenAccount={id => { lastAccount.current = id; setSelectedAccount(id); }} />
            </div>;
          })}
        </div>
        <p className={s.orderNote} role="status">{orderSaving ? 'Guardando orden…' : orderMessage}</p>
      </section>
      <CreditCurrency.Provider value={currency}>{creditSection}</CreditCurrency.Provider>
    </section>
  </div></CreditCardView>;
}
