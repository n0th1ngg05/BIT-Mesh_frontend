import { screen, within } from '@testing-library/react';
import ElectionsVoting from './index';
import { renderSection, stubRoutes } from '../shared/test-utils';
import { elections, pools, transactions, addr, poolId } from '../shared/fixtures';
import { short } from '../shared/format';

beforeEach(() => { stubRoutes({}); });
afterEach(() => vi.unstubAllGlobals());

describe('Elections & voting', () => {
  it('lists each election with its role list and how many nodes reported the same result', () => {
    const v = renderSection(<ElectionsVoting />);
    v.push('elections', elections);
    v.push('pools', pools);
    const row = screen.getByRole('row', { name: new RegExp(short(poolId)) });
    expect(within(row).getByText('2 validators')).toBeInTheDocument();
    expect(within(row).getByText('1 relayer')).toBeInTheDocument();
    expect(within(row).getByText('reported by 3 nodes')).toBeInTheDocument();
    // the address lists are the pool's current roles, not part of the election document
    expect(within(row).getByText(short(addr('a1')))).toBeInTheDocument();
    expect(within(row).getByText(short(addr('b2')))).toBeInTheDocument();
  });

  it('states that scores and ballot agreement are not provided by the service', () => {
    const v = renderSection(<ElectionsVoting />);
    v.push('elections', elections);
    expect(screen.getByText(/scores and ballot agreement are not provided/i)).toBeInTheDocument();
  });

  it('shows votes per transaction: yes/no counts, each vote, and the reason when rejected', () => {
    const v = renderSection(<ElectionsVoting />);
    v.push('transactions', transactions);
    const t1 = screen.getByRole('group', { name: new RegExp(short(transactions[0].tx_id)) });
    expect(within(t1).getByText('approved')).toBeInTheDocument();
    expect(within(t1).getByText('2 yes / 1 no')).toBeInTheDocument();
    expect(within(t1).getAllByText('approve')).toHaveLength(2);
    expect(within(t1).getByText('reject')).toBeInTheDocument();
    const t2 = screen.getByRole('group', { name: new RegExp(short(transactions[1].tx_id)) });
    expect(within(t2).getByText('rejected')).toBeInTheDocument();
    expect(within(t2).getByText(/insufficient_balance/)).toBeInTheDocument();
  });

  it('marks a transaction that only has votes as undecided', () => {
    const v = renderSection(<ElectionsVoting />);
    v.push('transactions', transactions);
    const t3 = screen.getByRole('group', { name: new RegExp(short(transactions[2].tx_id)) });
    expect(within(t3).getByText('votes only so far')).toBeInTheDocument();
  });

  it('shows two disagreeing results for the same pool and time without a duplicate-key warning', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const v = renderSection(<ElectionsVoting />);
    v.push('elections', [
      { pool_id: poolId, time_ms: 1_700_000_001_000, validators: 4, relayers: 2, reported_by: 1 },
      { pool_id: poolId, time_ms: 1_700_000_001_000, validators: 3, relayers: 2, reported_by: 1 },
    ]);
    expect(screen.getByText('4 validators')).toBeInTheDocument();
    expect(screen.getByText('3 validators')).toBeInTheDocument();
    expect(err.mock.calls.some((c) => String(c[0]).includes('same key'))).toBe(false);
    err.mockRestore();
  });
});
