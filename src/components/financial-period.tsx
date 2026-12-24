'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { currentSummaryMonth } from '@/lib/summary-period.mjs';

type Period = {
  day: number;
  currentMonth: string;
  month: string;
  selectedMonth: string | null;
  summaryMonth: string | null;
  selectMonth: (month: string | null) => void;
  sectionHref: (section: string) => string;
};

const PeriodContext = createContext<Period | null>(null);

export function useFinancialPeriod() {
  const period = useContext(PeriodContext);
  if (!period) throw new Error('Se requiere el período del panel financiero.');
  return period;
}

export function FinancialPeriodProvider({ day, today, initialMonth = null, demo = false, children }: {
  day: number; today: string; initialMonth?: string | null; demo?: boolean; children: ReactNode;
}) {
  const currentMonth = currentSummaryMonth(today, day);
  const [summaryMonth, setSelectedMonth] = useState(initialMonth);
  // Other sections (especially budgets and posted history) use actual periods only.
  const selectedMonth = summaryMonth && summaryMonth <= currentMonth ? summaryMonth : null;
  function selectMonth(value: string | null) {
    setSelectedMonth(value);
    if (!demo) {
      const url = new URL(window.location.href);
      if (value) url.searchParams.set('mes', value);
      else url.searchParams.delete('mes');
      window.history.replaceState(window.history.state, '', url);
    }
  }
  function sectionHref(section: string) {
    return '/privado?' + new URLSearchParams(selectedMonth ? { seccion: section, mes: selectedMonth } : { seccion: section });
  }
  return <PeriodContext.Provider value={{ day, currentMonth, summaryMonth, selectedMonth, month: selectedMonth ?? currentMonth, selectMonth, sectionHref }}>{children}</PeriodContext.Provider>;
}
