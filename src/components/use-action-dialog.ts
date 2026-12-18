import { useRef, useState, type FormEvent } from 'react';

type Result = { success: boolean; message: string };
export type DialogAction = (state: Result, form: FormData) => Promise<Result>;

export function useActionDialog(save: DialogAction, onSuccess: (message: string) => void) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  function close() {
    if (!busy.current) setOpen(false);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = new FormData(event.currentTarget);
    busy.current = true;
    setPending(true);
    setError('');
    try {
      const result = await save({ success: false, message: '' }, form);
      if (!result.success) return setError(result.message);
      setOpen(false);
      onSuccess(result.message);
    } catch {
      setError('No pudimos confirmar el guardado. Revisa los datos antes de volver a intentarlo.');
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return { open, pending, error, show: () => { setError(''); setOpen(true); }, close, submit };
}
