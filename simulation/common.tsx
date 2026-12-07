import { useCallback, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError } from '../shared/api';

/** A mistake in what the person typed; shown next to the form and nothing is sent. */
export class FormError extends Error {}

export function errorText(e: unknown): string {
  if (e instanceof FormError) return e.message;
  if (e instanceof ApiError) {
    if (e.code === 'not_testbench') return 'The service says this is not a testbench (not_testbench): simulation controls do not work here.';
    return e.message;
  }
  return 'Unexpected error';
}

export function whole(label: string, text: string): number {
  const t = text.trim();
  if (!/^-?\d+$/.test(t)) throw new FormError(`${label} must be a whole number`);
  const n = Number(t);
  if (!Number.isSafeInteger(n)) throw new FormError(`${label} is too large for this form`);
  return n;
}

/** Amounts, rates and durations: digits with an optional decimal part [OPEN-089]. */
export function positive(label: string, text: string): number {
  const t = text.trim();
  if (!/^\d+(\.\d+)?$/.test(t)) throw new FormError(`${label} must be a number`);
  return Number(t);
}

/** "3, 5" -> [3, 5]; empty -> []. */
export function indexList(label: string, text: string): number[] {
  return text.split(/[,\s]+/).filter(Boolean).map((p) => whole(label, p));
}

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<unknown>(undefined);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      setResult(await fn());
    } catch (e) {
      setResult(undefined);
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, result, error, run };
}

interface FormShellProps {
  name: string;
  disabled: boolean;
  busy: boolean;
  error: string | null;
  onSubmit: () => void;
  submitLabel: string;
  children: ReactNode;
  result?: unknown;
}

/** One control: a named form, its fields, one button, the service's answer or error. Calls can take up to 30 s (backend update 1). */
export function FormShell({ name, disabled, busy, error, onSubmit, submitLabel, children, result }: FormShellProps) {
  function submit(e: FormEvent) {
    e.preventDefault();
    onSubmit();
  }
  return (
    <form aria-label={name} onSubmit={submit} className="sim-form">
      <fieldset disabled={disabled}>
        <legend><h2>{name}</h2></legend>
        {children}
        <button type="submit" disabled={busy}>{submitLabel}</button>
        {busy ? <span> Working…</span> : null}
        {error ? <p role="alert" className="error">{error}</p> : null}
        {result !== undefined && !error ? <pre className="result">{JSON.stringify(result, null, 2)}</pre> : null}
      </fieldset>
    </form>
  );
}

export function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="field">{label} <input type="text" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} /></label>
  );
}
