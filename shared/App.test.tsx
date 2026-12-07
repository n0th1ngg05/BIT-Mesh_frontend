import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { tokenStore } from './auth';

function stubFetch(status: number, body: unknown) {
  const f = vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
  vi.stubGlobal('fetch', f);
  return f;
}

beforeEach(() => {
  tokenStore.clear();
  window.location.hash = '';
  sessionStorage.clear();
  // the live connection is not under test here
  vi.stubGlobal('WebSocket', class { close() {} addEventListener() {} } as unknown as typeof WebSocket);
});
afterEach(() => vi.unstubAllGlobals());

describe('App', () => {
  it('asks for a token first and calls nothing before it is entered', () => {
    const f = stubFetch(200, {});
    render(<App />);
    expect(screen.getByLabelText(/token/i)).toBeInTheDocument();
    expect(f).not.toHaveBeenCalled();
  });

  it('with a good token loads the status and shows the mode banner', async () => {
    const f = stubFetch(200, { mode: 'testbench', nodes: 0, pools: 0, central_reachable: true, run_active: false });
    render(<App />);
    await userEvent.type(screen.getByLabelText(/token/i), 'op-secret');
    await userEvent.click(screen.getByRole('button', { name: /connect/i }));
    expect(await screen.findByRole('status')).toHaveTextContent('TESTBENCH — simulated');
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer op-secret');
    expect(tokenStore.get()).toBe('op-secret');
  });

  it('with a rejected token shows a clear message and stores nothing', async () => {
    stubFetch(401, { detail: 'unauthorized' });
    render(<App />);
    await userEvent.type(screen.getByLabelText(/token/i), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /connect/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/rejected/i);
    expect(tokenStore.get()).toBeNull();
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('wrong');
    expect(JSON.stringify({ ...localStorage })).not.toContain('wrong');
  });

  it('says so when the dashboard service cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    render(<App />);
    await userEvent.type(screen.getByLabelText(/token/i), 'x');
    await userEvent.click(screen.getByRole('button', { name: /connect/i }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/dashboard service/i));
    expect(tokenStore.get()).toBeNull();
  });

  it('shows "not available in production" instead of Simulation when production', async () => {
    stubFetch(200, { mode: 'production', nodes: 0, pools: 0, central_reachable: true, run_active: false });
    window.location.hash = '#/simulation';
    render(<App />);
    await userEvent.type(screen.getByLabelText(/token/i), 't');
    await userEvent.click(screen.getByRole('button', { name: /connect/i }));
    expect(await screen.findByText(/not available in production/i)).toBeInTheDocument();
  });

  it('shows the live connection state and gives the sections the mode', async () => {
    stubFetch(200, { mode: 'testbench', nodes: 0, pools: 0, central_reachable: true, run_active: false });
    window.location.hash = '#/pools-nodes';
    render(<App />);
    await userEvent.type(screen.getByLabelText(/token/i), 't');
    await userEvent.click(screen.getByRole('button', { name: /connect/i }));
    expect(await screen.findByText(/^Live: /)).toBeInTheDocument();
  });
});
