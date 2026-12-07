import type { ReactNode } from 'react';
import { formatTime, short } from './format';

export function Addr({ value }: { value: string | null | undefined }) {
  if (!value) return <span>—</span>;
  return <span title={value}>{short(value)}</span>;
}

export function Time({ ms }: { ms: number | null | undefined }) {
  return <span>{ms == null ? '—' : formatTime(ms)}</span>;
}

export function Waiting({ what = 'data' }: { what?: string }) {
  return <p className="waiting">Waiting for live {what}…</p>;
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** A note about something the service does not provide, so the page never invents it. */
export function NotProvided({ children }: { children: ReactNode }) {
  return <p className="not-provided">{children}</p>;
}
