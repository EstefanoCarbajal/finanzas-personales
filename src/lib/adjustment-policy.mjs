import { decimal, toCents } from './money.mjs';

export class AdjustmentError extends Error {}

export function prepareAdjustment(current, reserved, input) {
  if (input?.expectedBalance !== current) throw new AdjustmentError('El saldo cambió. Actualiza la página y revisa el importe antes de ajustar.');
  if (typeof input.reason !== 'string' || input.reason.length > 180) throw new AdjustmentError('El motivo admite hasta 180 caracteres.');
  let cents;
  try {
    const value = input.balance.trim().replace(',', '.');
    cents = value.startsWith('-') ? -toCents(value.slice(1)) : toCents(value);
  } catch { throw new AdjustmentError('Escribe un saldo válido con hasta dos decimales.'); }
  const newBalance = decimal(cents);
  if (current === newBalance) throw new AdjustmentError('El nuevo saldo es igual al actual.');
  const minimum = BigInt(reserved.replace('.', ''));
  if (minimum > 0n && cents < minimum) throw new AdjustmentError('El saldo no puede ser menor que lo reservado en alcancías.');
  return { previous_balance: current, new_balance: newBalance, reason: input.reason.trim() || null };
}
