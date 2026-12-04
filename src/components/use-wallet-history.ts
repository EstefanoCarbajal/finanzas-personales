import { useSyncExternalStore } from 'react';

const changed = 'wallet-navigation';

function subscribe(update: () => void) {
  window.addEventListener('popstate', update);
  window.addEventListener(changed, update);
  return () => {
    window.removeEventListener('popstate', update);
    window.removeEventListener(changed, update);
  };
}

const empty = () => null;

export function useWalletHistory(key: 'demoSection' | 'accountDetail' | 'creditDetail') {
  const value = useSyncExternalStore(subscribe, () => {
    const entry = window.history.state?.[key];
    return typeof entry === 'string' ? entry : null;
  }, empty);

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
