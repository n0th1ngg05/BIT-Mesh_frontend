import { createContext, useCallback, useContext, useSyncExternalStore } from 'react';
import { tokenStore } from './auth';

/** Master 11.4 / plan task 5: `{"type":"snapshot"|"diff","section":"...","data":...}`.
 *  How a `diff` merges into a snapshot is not specified yet [OPEN-083]: the store keeps the latest message per section as received. */
export interface LiveMessage {
  type: 'snapshot' | 'diff';
  section: string;
  data: unknown;
}

export type Connection = 'closed' | 'connecting' | 'open';

export interface LiveStoreOptions {
  getToken: () => string | null;
  socketImpl?: typeof WebSocket;
  baseUrl?: string;
}

export function createLiveStore(opts: LiveStoreOptions) {
  let socket: WebSocket | null = null;
  let connection: Connection = 'closed';
  const messages = new Map<string, LiveMessage>();
  const sectionListeners = new Map<string, Set<() => void>>();
  const connectionListeners = new Set<() => void>();

  const setConnection = (c: Connection) => {
    if (c === connection) return;
    connection = c;
    connectionListeners.forEach((l) => l());
  };

  function onMessage(ev: { data: unknown }) {
    let m: unknown;
    try { m = JSON.parse(String(ev.data)); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const { type, section } = m as Partial<LiveMessage>;
    if ((type !== 'snapshot' && type !== 'diff') || typeof section !== 'string') return;
    messages.set(section, m as LiveMessage);
    sectionListeners.get(section)?.forEach((l) => l());
  }

  return {
    connect() {
      const token = opts.getToken();
      if (!token) return;
      socket?.close();
      const base = opts.baseUrl ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`;
      const Impl = opts.socketImpl ?? WebSocket;
      const s = new Impl(`${base}/api/live?token=${encodeURIComponent(token)}`);
      socket = s;
      setConnection('connecting');
      s.addEventListener('open', () => { if (socket === s) setConnection('open'); });
      s.addEventListener('close', () => { if (socket === s) setConnection('closed'); });
      s.addEventListener('error', () => { if (socket === s) setConnection('closed'); });
      s.addEventListener('message', onMessage);
    },
    disconnect() {
      const s = socket;
      socket = null;
      s?.close();
      messages.clear();
      setConnection('closed');
    },
    getConnection: () => connection,
    getMessage: (section: string): LiveMessage | null => messages.get(section) ?? null,
    subscribe(section: string, fn: () => void) {
      if (!sectionListeners.has(section)) sectionListeners.set(section, new Set());
      sectionListeners.get(section)!.add(fn);
      return () => { sectionListeners.get(section)?.delete(fn); };
    },
    subscribeConnection(fn: () => void) {
      connectionListeners.add(fn);
      return () => { connectionListeners.delete(fn); };
    },
  };
}

export type LiveStore = ReturnType<typeof createLiveStore>;

/** Subscribes one component to one section only; messages for other sections do not re-render it. */
export function useLiveFrom(store: LiveStore, section: string) {
  const subscribe = useCallback((fn: () => void) => store.subscribe(section, fn), [store, section]);
  const getSnapshot = useCallback(() => store.getMessage(section), [store, section]);
  const message = useSyncExternalStore(subscribe, getSnapshot);
  const connection = useSyncExternalStore(store.subscribeConnection, store.getConnection);
  return { connection, message };
}

export const liveStore = createLiveStore({ getToken: () => tokenStore.get() });

/** Sections read the store from context so tests can supply their own; the default is the app's shared store. */
export const LiveStoreContext = createContext<LiveStore>(liveStore);

export function useLiveStore(): LiveStore {
  return useContext(LiveStoreContext);
}

export function useLive(section: string) {
  return useLiveFrom(useLiveStore(), section);
}

/** The latest document of a section (snapshot and diff are both whole documents, OPEN-083), or null before the first one. */
export function useLiveData<T>(section: string): T | null {
  const { message } = useLive(section);
  return message ? (message.data as T) : null;
}
