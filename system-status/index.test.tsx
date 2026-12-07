import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SystemStatus from './index';
import { renderSection, stubRoutes } from '../shared/test-utils';
import { centralUp, centralDown, conditionsNeutral } from '../shared/fixtures';
import { formatTime } from '../shared/format';

afterEach(() => vi.unstubAllGlobals());

const status = { mode: 'testbench', nodes: 10, pools: 1, central_reachable: false, run_active: true };

describe('System status', () => {
  it('shows central reachability with the last answer time', async () => {
    stubRoutes({ '/api/central/status': { body: centralUp }, '/api/testbench/conditions': { body: conditionsNeutral } });
    renderSection(<SystemStatus />);
    expect(await screen.findByText('Central reachable')).toBeInTheDocument();
    expect(screen.getByText(new RegExp(formatTime(centralUp.last_success_ms!)))).toBeInTheDocument();
  });

  it('shows "central unreachable" with the last known time when central is down', async () => {
    stubRoutes({ '/api/central/status': { body: centralDown }, '/api/testbench/conditions': { body: conditionsNeutral } });
    renderSection(<SystemStatus />);
    expect(await screen.findByText(/central unreachable/i)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(formatTime(centralDown.last_success_ms!)))).toBeInTheDocument();
  });

  it('shows mode, node and pool counts and run state from the live status', async () => {
    stubRoutes({ '/api/central/status': { body: centralUp }, '/api/testbench/conditions': { body: conditionsNeutral } });
    const v = renderSection(<SystemStatus />);
    v.push('status', status);
    expect(await screen.findByText('Mode: testbench')).toBeInTheDocument();
    expect(screen.getByText('Nodes: 10')).toBeInTheDocument();
    expect(screen.getByText('Pools: 1')).toBeInTheDocument();
    expect(screen.getByText('Run: recording')).toBeInTheDocument();
  });

  it('labels every condition in force as an override in testbench', async () => {
    stubRoutes({
      '/api/central/status': { body: centralUp },
      '/api/testbench/conditions': { body: { ...conditionsNeutral, delay_ms: 200, loss_pct: 5, battery: { '2': 15 }, offline_nodes: [4], central_reachable: { '*': true, '3': false } } },
    });
    renderSection(<SystemStatus />);
    expect(await screen.findByText('Delay 200 ms (override)')).toBeInTheDocument();
    expect(screen.getByText('Loss 5% (override)')).toBeInTheDocument();
    expect(screen.getByText('Node 2 battery 15% (override)')).toBeInTheDocument();
    expect(screen.getByText('Node 4 offline (override)')).toBeInTheDocument();
    expect(screen.getByText('Node 3 cannot reach central (override)')).toBeInTheDocument();
  });

  it('says no overrides are in force when conditions are neutral', async () => {
    stubRoutes({ '/api/central/status': { body: centralUp }, '/api/testbench/conditions': { body: conditionsNeutral } });
    renderSection(<SystemStatus />);
    expect(await screen.findByText(/no condition overrides in force/i)).toBeInTheDocument();
  });

  it('does not ask for testbench conditions in production', async () => {
    const f = stubRoutes({ '/api/central/status': { body: centralUp } });
    renderSection(<SystemStatus />, { mode: 'production' });
    await screen.findByText('Central reachable');
    expect(f.mock.calls.some((c) => String(c[0]).includes('/api/testbench'))).toBe(false);
  });

  it('shows a clean message when the token cannot read the conditions', async () => {
    stubRoutes({ '/api/central/status': { body: centralUp }, '/api/testbench/conditions': { status: 401, body: { code: 2, detail: 'unauthorised' } } });
    renderSection(<SystemStatus />);
    await waitFor(() => expect(screen.getByText(/overrides cannot be read with this token/i)).toBeInTheDocument());
  });

  it('lists a node that is made reachable while all others are not', async () => {
    stubRoutes({
      '/api/central/status': { body: centralUp },
      '/api/testbench/conditions': { body: { ...conditionsNeutral, central_reachable: { '*': false, '3': true } } },
    });
    renderSection(<SystemStatus />);
    expect(await screen.findByText('All nodes cannot reach central (override)')).toBeInTheDocument();
    expect(screen.getByText('Node 3 can reach central (override)')).toBeInTheDocument();
  });

  it('says that configuration-file overrides are not shown, and does not call simulated conditions the whole of them', async () => {
    stubRoutes({ '/api/central/status': { body: centralUp }, '/api/testbench/conditions': { body: conditionsNeutral } });
    renderSection(<SystemStatus />);
    expect(await screen.findByText(/BITMESH_OVERRIDES.*not shown/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /simulated conditions/i })).toBeInTheDocument();
  });

  it('keeps the last data but shows the error when a refresh fails', async () => {
    let n = 0;
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const path = String(url).split('?')[0];
      if (path === '/api/central/status') {
        n += 1;
        if (n === 1) return new Response(JSON.stringify(centralUp), { status: 200 });
        throw new TypeError('Failed to fetch');
      }
      return new Response(JSON.stringify(conditionsNeutral), { status: 200 });
    }));
    renderSection(<SystemStatus />);
    expect(await screen.findByText('Central reachable')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/refresh failed/i);
    expect(screen.getByText('Central reachable')).toBeInTheDocument(); // last loaded data is still shown, now flagged
  });
});
