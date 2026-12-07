import { screen, within } from '@testing-library/react';
import TransactionsSync from './index';
import { renderSection, stubRoutes } from '../shared/test-utils';
import { transactions, sync, addr, poolId } from '../shared/fixtures';
import { short } from '../shared/format';

beforeEach(() => { stubRoutes({}); });
afterEach(() => vi.unstubAllGlobals());

describe('Transactions & sync', () => {
  it('shows the live feed with status, reason, latency and votes', () => {
    const v = renderSection(<TransactionsSync />);
    v.push('transactions', transactions);
    const r1 = screen.getByRole('row', { name: new RegExp(short(transactions[0].tx_id)) });
    expect(within(r1).getByText('approved')).toBeInTheDocument();
    expect(within(r1).getByText('42 ms')).toBeInTheDocument();
    expect(within(r1).getByText('2 / 1')).toBeInTheDocument();
    const r2 = screen.getByRole('row', { name: new RegExp(short(transactions[1].tx_id)) });
    expect(within(r2).getByText('rejected')).toBeInTheDocument();
    expect(within(r2).getByText('insufficient_balance')).toBeInTheDocument();
    expect(within(r1).getByText('ok')).toBeInTheDocument();
    const r3 = screen.getByRole('row', { name: new RegExp(short(transactions[2].tx_id)) });
    expect(within(r3).getByText('undecided')).toBeInTheDocument();
  });

  it('counts approved, rejected and undecided in the feed shown', () => {
    const v = renderSection(<TransactionsSync />);
    v.push('transactions', transactions);
    expect(screen.getByText('Approved 1 · Rejected 1 · Undecided 1')).toBeInTheDocument();
  });

  it('shows sync progress per pool and per node, and the interruptions', () => {
    const v = renderSection(<TransactionsSync />);
    v.push('sync', sync);
    const pool = screen.getByRole('group', { name: new RegExp(short(poolId)) });
    expect(within(pool).getByText('last block 12')).toBeInTheDocument();
    expect(within(pool).getByText('acknowledged 11')).toBeInTheDocument();
    expect(within(pool).getByText(short(addr('b2')))).toBeInTheDocument();
    expect(screen.getByText('network interruption')).toBeInTheDocument();
  });

  it('says that settled and flagged counts are not provided by the service', () => {
    const v = renderSection(<TransactionsSync />);
    v.push('transactions', transactions);
    expect(screen.getByText(/settled and flagged counts are not provided/i)).toBeInTheDocument();
  });
});
