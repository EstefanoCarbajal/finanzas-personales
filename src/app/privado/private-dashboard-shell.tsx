'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ComponentProps } from 'react';
import DashboardShell from '@/components/dashboard-shell';
import MovementModal from '@/components/movement-modal';
import MovementForm from './movement-form';

const RegistrationContext = createContext<{ open: () => void; notice: string } | null>(null);

export function useMovementRegistration() {
  const registration = useContext(RegistrationContext);
  if (!registration) throw new Error('Movement registration requires the private dashboard shell.');
  return registration;
}

type Props = Omit<ComponentProps<typeof DashboardShell>, 'onNewMovement'> & Pick<ComponentProps<typeof MovementForm>, 'accounts' | 'categories' | 'today' | 'requestId'>;

export default function PrivateDashboardShell({ accounts, categories, today, requestId, children, ...shell }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const openForm = useCallback(() => { setNotice(''); setOpen(true); }, []);
  const saved = useCallback((message: string) => { setOpen(false); setNotice('✓ ' + message); }, []);
  useEffect(() => {
    if (!notice || shell.active === 'resumen') return;
    const timer = window.setTimeout(() => setNotice(''), 6000);
    return () => window.clearTimeout(timer);
  }, [notice, shell.active]);

  return <RegistrationContext.Provider value={{ open: openForm, notice }}>
    <DashboardShell {...shell} onNewMovement={openForm}>
      {shell.active !== 'resumen' && notice && <p role="status" className="notice">{notice}</p>}
      {children}
      <MovementModal open={open} onClose={() => setOpen(false)} pending={pending}>
        <MovementForm open={open} accounts={accounts} categories={categories} today={today} requestId={requestId} modal onSuccess={saved} onPendingChange={setPending} />
      </MovementModal>
    </DashboardShell>
  </RegistrationContext.Provider>;
}
