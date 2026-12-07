import { act, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { createLiveStore, LiveStoreContext, type LiveStore } from './live';
import { ModeContext } from './status';
import { tokenStore } from './auth';
import type { Mode } from './types';

class FakeSocket {
  static last: FakeSocket;
  listeners: Record<string, ((e: unknown) => void)[]> = {};
  constructor(public url: string) { FakeSocket.last = this; }
  addEventListener(t: string, fn: (e: unknown) => void) { (this.listeners[t] ||= []).push(fn); }
  close() {}
  emit(t: string, e: unknown = {}) { (this.listeners[t] || []).forEach((f) => f(e)); }
}

export interface Harness { store: LiveStore; push: (section: string, data: unknown, type?: 'snapshot' | 'diff') => void; open: () => void }

export function renderSection(ui: ReactElement, opts: { mode?: Mode; token?: string } = {}) {
  tokenStore.set(opts.token ?? 'tok');
  const store = createLiveStore({ getToken: () => tokenStore.get(), socketImpl: FakeSocket as unknown as typeof WebSocket, baseUrl: 'ws://h' });
  store.connect();
  const harness: Harness = {
    store,
    push: (section, data, type = 'snapshot') => act(() => { FakeSocket.last.emit('message', { data: JSON.stringify({ type, section, data }) }); }),
    open: () => act(() => { FakeSocket.last.emit('open'); }),
  };
  const view = render(
    <ModeContext.Provider value={opts.mode ?? 'testbench'}>
      <LiveStoreContext.Provider value={store}>{ui}</LiveStoreContext.Provider>
    </ModeContext.Provider>,
  );
  return { ...view, ...harness };
}

/** Stub fetch with a route table: path (without query) -> {status, body} or a function. */
export function stubRoutes(routes: Record<string, { status?: number; body: unknown } | ((init: RequestInit) => { status?: number; body: unknown })>) {
  const f = vi.fn(async (url: string, init: RequestInit = {}) => {
    const path = url.split('?')[0];
    const r = routes[path];
    if (!r) return new Response(JSON.stringify({ detail: `no stub for ${path}` }), { status: 404 });
    const { status = 200, body } = typeof r === 'function' ? r(init) : r;
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  });
  vi.stubGlobal('fetch', f);
  return f;
}
