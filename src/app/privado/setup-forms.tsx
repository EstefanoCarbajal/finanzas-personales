'use client';

import { useActionState, useEffect, useEffectEvent, useState } from 'react';
import { addAccount, addCategory } from './actions';
import AccountSetupFields from '@/components/account-setup-fields';
import { useWalletCreate } from '@/components/wallet-create-modal';

const initial = { message: '', success: false };

export default function SetupForms({ category = false }: { category?: boolean }) {
  const modal = useWalletCreate();
  const [name, setName] = useState('');
  const [kind, setKind] = useState('expense');
  const [icon, setIcon] = useState('tag');
  const [draftCurrency, setCurrency] = useState<string | null>(null);
  const currency = draftCurrency ?? modal?.currency ?? 'PEN';
  const [bank, setBank] = useState('');
  const [openingBalance, setOpeningBalance] = useState('');
  const [state, action, pending] = useActionState(category ? addCategory : addAccount, initial);
  const finish = useEffectEvent(() => {
    setName('');
    setCurrency(null);
    setBank('');
    setOpeningBalance('');
    modal?.finish(category ? undefined : currency);
  });

  // Close after the refreshed list and the successful action render together.
  useEffect(() => { if (state.success) finish(); }, [state]);

  useEffect(() => { modal?.setPending(pending); }, [pending, modal?.setPending]);

  return <form action={action}>
    <AccountSetupFields category={category} name={name} onNameChange={setName} currency={currency} onCurrencyChange={setCurrency} bank={bank} onBankChange={setBank} openingBalance={openingBalance} onOpeningBalanceChange={setOpeningBalance} kind={kind} onKindChange={setKind} icon={icon} onIconChange={setIcon} pending={pending} message={state.message} success={state.success} />
  </form>;
}
