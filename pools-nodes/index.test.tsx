import { screen, within } from '@testing-library/react';
import PoolsNodes from './index';
import { renderSection, stubRoutes } from '../shared/test-utils';
import { nodes, pools, addr } from '../shared/fixtures';
import { short } from '../shared/format';

beforeEach(() => { stubRoutes({}); });
afterEach(() => vi.unstubAllGlobals());

describe('Pools & nodes', () => {
  it('waits for live data before showing anything', () => {
    renderSection(<PoolsNodes />);
    expect(screen.getByText(/waiting for live data/i)).toBeInTheDocument();
  });

  it('shows each pool with size, state, formation time, primary and backups', () => {
    const v = renderSection(<PoolsNodes />);
    v.push('pools', pools);
    const row = screen.getByRole('row', { name: new RegExp(short(pools[0].pool_id)) });
    expect(within(row).getByText('active')).toBeInTheDocument();
    expect(within(row).getByText('2')).toBeInTheDocument(); // members
    expect(within(row).getByText(short(addr('a1')))).toBeInTheDocument(); // primary
    expect(within(row).getByText('1 backup')).toBeInTheDocument();
    expect(within(row).getByText(/2023-11-14 22:13:20 UTC/)).toBeInTheDocument(); // formed_ms 1_700_000_000_000
  });

  it('shows the node table with mode, roles, battery, central reachability, status and last seen', () => {
    const v = renderSection(<PoolsNodes />);
    v.push('nodes', nodes);
    const a = screen.getByRole('row', { name: new RegExp(short(addr('a1'))) });
    expect(within(a).getByText('POOLED')).toBeInTheDocument();
    expect(within(a).getByText('validator, primary')).toBeInTheDocument();
    expect(within(a).getByText('83%')).toBeInTheDocument();
    expect(within(a).getByText('central unreachable')).toBeInTheDocument();
    expect(within(a).getByText('online')).toBeInTheDocument();
    const b = screen.getByRole('row', { name: new RegExp(short(addr('b2'))) });
    expect(within(b).getByText('unreachable')).toBeInTheDocument();
    const c = screen.getByRole('row', { name: new RegExp(short(addr('c3'))) });
    expect(within(c).getByText('left')).toBeInTheDocument();
    expect(within(c).getByText('central reachable')).toBeInTheDocument();
  });

  it('replaces the document on a diff (no merging)', () => {
    const v = renderSection(<PoolsNodes />);
    v.push('nodes', nodes);
    v.push('nodes', [nodes[0]], 'diff');
    expect(screen.queryByText(short(addr('b2')))).not.toBeInTheDocument();
    expect(screen.getByText(short(addr('a1')))).toBeInTheDocument();
  });

  it('says that values may be overridden in testbench, and not in production', () => {
    const t = renderSection(<PoolsNodes />, { mode: 'testbench' });
    t.push('nodes', nodes);
    expect(screen.getByText(/override/i)).toBeInTheDocument();
    t.unmount();
    const p = renderSection(<PoolsNodes />, { mode: 'production' });
    p.push('nodes', nodes);
    expect(screen.queryByText(/override/i)).not.toBeInTheDocument();
  });
});
