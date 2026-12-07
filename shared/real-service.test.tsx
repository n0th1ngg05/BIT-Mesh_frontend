// Renders every monitoring section from documents captured from the running dashboard service (shared/real-fixtures.json).
import { screen } from '@testing-library/react';
import real from './real-fixtures.json';
import PoolsNodes from '../pools-nodes';
import ElectionsVoting from '../elections-voting';
import TransactionsSync from '../transactions-sync';
import SecurityAudit from '../security-audit';
import SystemStatus from '../system-status';
import { renderSection, stubRoutes } from './test-utils';

const live = real.live as Record<string, unknown>;
function pushAll(v: ReturnType<typeof renderSection>) {
  for (const [section, data] of Object.entries(live)) v.push(section, data);
}

afterEach(() => vi.unstubAllGlobals());

describe('sections rendered from real service output', () => {
  it('Pools & nodes', () => {
    stubRoutes({});
    const v = renderSection(<PoolsNodes />); pushAll(v);
    expect(screen.getByText('POOLED')).toBeInTheDocument();
    expect(screen.getByText('83%')).toBeInTheDocument();
  });

  it('Elections & voting shows the counts the service sends and the role list from the pool', () => {
    stubRoutes({});
    const v = renderSection(<ElectionsVoting />); pushAll(v);
    expect(screen.getByText('4 validators')).toBeInTheDocument();
    expect(screen.getByText('2 relayers')).toBeInTheDocument();
    expect(screen.getByText('reported by 1 node')).toBeInTheDocument();
    expect(screen.getByText('approved')).toBeInTheDocument();
    expect(screen.getByText('4 yes / 0 no')).toBeInTheDocument();
  });

  it('Transactions & sync shows the reason as its named code and a fractional latency', () => {
    stubRoutes({});
    const v = renderSection(<TransactionsSync />); pushAll(v);
    expect(screen.getByText('ok')).toBeInTheDocument();
    expect(screen.getByText('142.5 ms')).toBeInTheDocument();
    expect(screen.getByText('last block 3')).toBeInTheDocument();
  });

  it('Security & audit with central down', async () => {
    stubRoutes({
      '/api/audit': { status: 503, body: { detail: 'central unreachable' } },
      '/api/reviews': { status: 503, body: { detail: 'central unreachable' } },
      '/api/central/status': { body: real.central_status },
    });
    const v = renderSection(<SecurityAudit />); pushAll(v);
    expect(screen.getByText('vote mismatch')).toBeInTheDocument();
    expect(await screen.findByText(/central unreachable.*never/i)).toBeInTheDocument();
  });

  it('System status with central down and no overrides', async () => {
    stubRoutes({ '/api/central/status': { body: real.central_status }, '/api/testbench/conditions': { body: real.conditions } });
    const v = renderSection(<SystemStatus />); pushAll(v);
    expect(await screen.findByText(/central unreachable/i)).toBeInTheDocument();
    expect(screen.getByText('Mode: testbench')).toBeInTheDocument();
    expect(await screen.findByText(/no condition overrides in force/i)).toBeInTheDocument();
  });
});
