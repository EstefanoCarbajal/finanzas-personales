import { soles } from '@/lib/money.mjs';

export function walletMoney(value: string, currency?: string) {
  const formatted = soles(value);
  return currency === 'USD' ? formatted.replace('S/', 'US$') : formatted;
}
