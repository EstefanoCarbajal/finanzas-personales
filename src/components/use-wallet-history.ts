import { useLayoutEffect, useState } from 'react';

const changed = 'wallet-navigation';

function subscribe(update: () => void) {
  window.addEventListener('popstate', update);
  window.addEventListener(changed, update);
  return () => {
    window.removeEventListener('popstate', update);
    window.removeEventListener(changed, update);
  };
}

export function useWalletHistory(key: 'demoSection' | 'accountDetail' | 'creditDetail' | 'summaryDetail') {
  // A server refresh can replace history.state without navigating away.
  // Only a navigation event should change the open section or detail.
  const [value, setValue] = useState<string | null>(null);
  useLayoutEffect(() => {
    function readEntry() {
      const entry = window.history.state?.[key];
      setValue(typeof entry === 'string' ? entry : null);
    }
    readEntry();
    return subscribe(readEntry);
  }, [key]);

  function navigate(next: string | null) {
    if (value === next) return;
    if (next === null) {
      window.history.back();
      return;
    }
    window.history.pushState({ demoSection: window.history.state?.demoSection, [key]: next }, '');
    window.dispatchEvent(new Event(changed));
  }
  return [value, navigate] as const;
}
