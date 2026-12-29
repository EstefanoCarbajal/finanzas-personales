'use client';

import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react';
import { currentSummaryMonth } from '@/lib/summary-period.mjs';
import { useWalletHistory } from './use-wallet-history';

type Period = {
  day: number;
  currentMonth: string;
  month: string;
  selectedMonth: string | null;
  today: string;
  saveDay: (day: number) => Promise<{ success: boolean; message: string }>;
  revision: number;
  viewingMovements: boolean;
  showMovements: (show: boolean) => void;
  allMovements: boolean;
  setAllMovements: (all: boolean) => void;
  selectMonth: (month: string | null) => void;
  sectionHref: (section: string) => string;
};

const PeriodContext = createContext<Period | null>(null);

export function useFinancialPeriod() {
  const period = useContext(PeriodContext);
  if (!period) throw new Error('Se requiere el período del panel financiero.');
  return period;
}

export function FinancialPeriodProvider({ day, today, saveDay, initialMonth = null, demo = false, children }: {
  day: number; today: string; saveDay: Period['saveDay']; initialMonth?: string | null; demo?: boolean; children: ReactNode;
}) {
  const currentMonth = currentSummaryMonth(today, day);
  const [summaryMonth, setSelectedMonth] = useState(initialMonth);
  const [revision, setRevision] = useState(0);
  const [allMovements, setAllMovements] = useState(false);
  const [detail, navigate] = useWalletHistory('summaryDetail');
  const viewingMovements = detail === 'movimientos';
  function showMovements(show: boolean) {
    setAllMovements(false);
    navigate(show ? 'movimientos' : null);
  }
  // Other sections (especially budgets and posted history) use actual periods only.
  const selectedMonth = summaryMonth && summaryMonth <= currentMonth ? summaryMonth : null;
  function selectMonth(value: string | null) {
    setAllMovements(false);
    setRevision(previous => previous + 1);
    setSelectedMonth(value);
  }
  // Back and Forward restore an older URL, but both views share the latest month.
  useLayoutEffect(() => {
    if (demo) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('mes') === summaryMonth) return;
    if (summaryMonth) url.searchParams.set('mes', summaryMonth);
    else url.searchParams.delete('mes');
    // Let Next track the new URL so a server action does not push the old month.
    const { summaryDetail, accountDetail, creditDetail } = window.history.state ?? {};
    window.history.replaceState({ summaryDetail, accountDetail, creditDetail }, '', url);
  }, [demo, summaryMonth, viewingMovements]);
  function sectionHref(section: string) {
    return '/privado?' + new URLSearchParams(summaryMonth ? { seccion: section, mes: summaryMonth } : { seccion: section });
  }
  return <PeriodContext.Provider value={{ day, today, saveDay, revision, viewingMovements, showMovements,
    allMovements, setAllMovements, currentMonth, selectedMonth, month: summaryMonth ?? currentMonth, selectMonth, sectionHref }}>
    {children}
  </PeriodContext.Provider>;
}
