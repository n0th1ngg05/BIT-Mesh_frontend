import { act, render, screen } from '@testing-library/react';
import { createLiveStore, useLiveFrom } from './live';

class FakeSocket {
  static last: FakeSocket;
  url: string;
  listeners: Record<string, ((e: any) => void)[]> = {};
  constructor(url: string) { this.url = url; FakeSocket.last = this; }
  addEventListener(t: string, fn: (e: any) => void) { (this.listeners[t] ||= []).push(fn); }
  close() {}
  emit(t: string, e: any = {}) { (this.listeners[t] || []).forEach((f) => f(e)); }
  message(obj: unknown) { this.emit('message', { data: JSON.stringify(obj) }); }
}

describe('live store', () => {
  it('connects to /api/live with the token in the query string', () => {
    const s = createLiveStore({ getToken: () => 'a b', socketImpl: FakeSocket as unknown as typeof WebSocket, baseUrl: 'ws://h' });
    s.connect();
    expect(FakeSocket.last.url).toBe('ws://h/api/live?token=a%20b');
  });

  it('keeps the latest message per section and tells that section only', () => {
    const s = createLiveStore({ getToken: () => 't', socketImpl: FakeSocket as unknown as typeof WebSocket, baseUrl: 'ws://h' });
    s.connect();
    const a = vi.fn(); const b = vi.fn();
    s.subscribe('pools', a); s.subscribe('nodes', b);
    FakeSocket.last.message({ type: 'snapshot', section: 'pools', data: { x: 1 } });
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).not.toHaveBeenCalled();
    expect(s.getMessage('pools')).toEqual({ type: 'snapshot', section: 'pools', data: { x: 1 } });
    expect(s.getMessage('nodes')).toBeNull();
  });

  it('ignores malformed messages', () => {
    const s = createLiveStore({ getToken: () => 't', socketImpl: FakeSocket as unknown as typeof WebSocket, baseUrl: 'ws://h' });
    s.connect();
    FakeSocket.last.emit('message', { data: 'not json' });
    FakeSocket.last.message({ nope: true });
    expect(s.getMessage('pools')).toBeNull();
  });

  it('reports the connection state', () => {
    const s = createLiveStore({ getToken: () => 't', socketImpl: FakeSocket as unknown as typeof WebSocket, baseUrl: 'ws://h' });
    expect(s.getConnection()).toBe('closed');
    s.connect();
    expect(s.getConnection()).toBe('connecting');
    FakeSocket.last.emit('open');
    expect(s.getConnection()).toBe('open');
    FakeSocket.last.emit('close');
    expect(s.getConnection()).toBe('closed');
  });

  it('does not re-render a component of another section when a message arrives', () => {
    const s = createLiveStore({ getToken: () => 't', socketImpl: FakeSocket as unknown as typeof WebSocket, baseUrl: 'ws://h' });
    s.connect();
    const renders = { pools: 0, nodes: 0 };
    function Probe({ section }: { section: 'pools' | 'nodes' }) {
      const { message } = useLiveFrom(s, section);
      renders[section]++;
      return <p>{section}:{message ? JSON.stringify(message.data) : 'none'}</p>;
    }
    render(<><Probe section="pools" /><Probe section="nodes" /></>);
    const before = { ...renders };
    act(() => FakeSocket.last.message({ type: 'diff', section: 'pools', data: 5 }));
    expect(screen.getByText('pools:5')).toBeInTheDocument();
    expect(renders.pools).toBe(before.pools + 1);
    expect(renders.nodes).toBe(before.nodes);
  });
});
