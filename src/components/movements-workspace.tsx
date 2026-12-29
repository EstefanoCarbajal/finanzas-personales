'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useFinancialPeriod } from './financial-period';
import s from './movements.module.css';

export default function MovementsWorkspace({ children }: { children: ReactNode }) {
  const { sectionHref, viewingMovements, showMovements } = useFinancialPeriod();
  const container = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    container.current?.querySelector('h1')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);

  return <div className={s.workspace} ref={container}>
    {viewingMovements
      ? <button type="button" className={s.back} onClick={() => showMovements(false)}>‹ Volver al resumen</button>
      : <a className={s.back} href={sectionHref('resumen')}>‹ Volver al resumen</a>}
    {children}
  </div>;
}
