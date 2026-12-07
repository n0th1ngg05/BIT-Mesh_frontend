import { useState, type FormEvent } from 'react';

let token: string | null = null;

/** The token lives in memory only: never in sessionStorage, localStorage or the URL (except the live WebSocket query, master 11.4). */
export const tokenStore = {
  get: (): string | null => token,
  set: (t: string): void => { token = t; },
  clear: (): void => { token = null; },
};

interface TokenScreenProps {
  onSubmit: (token: string) => void;
  error?: string | null;
  busy?: boolean;
}

export function TokenScreen({ onSubmit, error, busy }: TokenScreenProps) {
  const [value, setValue] = useState('');
  function submit(e: FormEvent) {
    e.preventDefault();
    if (value.trim()) onSubmit(value.trim());
  }
  return (
    <main className="token-screen">
      <h1>BIT-Mesh dashboard</h1>
      <form onSubmit={submit}>
        <label htmlFor="token">Access token (viewer or operator)</label>
        <input id="token" type="password" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} />
        <button type="submit" disabled={busy}>Connect</button>
        {error ? <p role="alert" className="error">{error}</p> : null}
      </form>
    </main>
  );
}
