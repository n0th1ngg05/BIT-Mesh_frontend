import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SecurityAudit from './index';
import { renderSection, stubRoutes } from '../shared/test-utils';
import { suspicious, audit, reviews, centralUp, centralDown, addr } from '../shared/fixtures';
import { short, formatTime } from '../shared/format';

afterEach(() => vi.unstubAllGlobals());

const ok = () => ({
  '/api/audit': { body: audit }, '/api/reviews': { body: reviews }, '/api/central/status': { body: centralUp },
});

describe('Security & audit', () => {
  it('shows suspicious events from the live feed', async () => {
    stubRoutes(ok());
    const v = renderSection(<SecurityAudit />);
    v.push('suspicious', suspicious);
    const row = screen.getByRole('row', { name: /replayed transaction/ });
    expect(within(row).getByText(short(addr('b2')))).toBeInTheDocument();
    await screen.findByText('tx_flagged'); // let the central lists settle
  });

  it('loads the audit log and review queue from central through the service', async () => {
    const f = stubRoutes(ok());
    renderSection(<SecurityAudit />);
    expect(await screen.findByText('tx_flagged')).toBeInTheDocument();
    expect(screen.getByText('auth_failed')).toBeInTheDocument();
    expect(screen.getByText('insufficient balance at central')).toBeInTheDocument();
    const paths = f.mock.calls.map((c) => String(c[0]).split('?')[0]);
    expect(paths).toEqual(expect.arrayContaining(['/api/audit', '/api/reviews']));
  });

  it('offers approve, reject and hold only for open reviews', async () => {
    stubRoutes(ok());
    renderSection(<SecurityAudit />);
    const open = await screen.findByRole('group', { name: /review 3/i });
    expect(within(open).getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    expect(within(open).getByRole('button', { name: 'Reject' })).toBeInTheDocument();
    expect(within(open).getByRole('button', { name: 'Hold' })).toBeInTheDocument();
    const closed = screen.getByRole('group', { name: /review 2/i });
    expect(within(closed).queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(within(closed).getByText('approved')).toBeInTheDocument();
  });

  it('posts the operator decision with its notes and reloads the queue', async () => {
    let decided: unknown = null;
    const f = stubRoutes({
      ...ok(),
      '/api/reviews/3/decision': (init) => { decided = JSON.parse(String(init.body)); return { body: { ...reviews[0], state: 'approved' } }; },
    });
    renderSection(<SecurityAudit />);
    const open = await screen.findByRole('group', { name: /review 3/i });
    await userEvent.type(within(open).getByLabelText(/notes/i), 'checked with both users');
    await userEvent.click(within(open).getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(decided).toEqual({ action: 'approve', notes: 'checked with both users' }));
    const calls = f.mock.calls.filter((c) => String(c[0]).startsWith('/api/reviews') && !String(c[0]).includes('decision'));
    await waitFor(() => expect(calls.length).toBeGreaterThanOrEqual(1));
  });

  it("shows central's own reason when the decision is refused with 409", async () => {
    stubRoutes({ ...ok(), '/api/reviews/3/decision': { status: 409, body: { detail: 'review already decided' } } });
    renderSection(<SecurityAudit />);
    const open = await screen.findByRole('group', { name: /review 3/i });
    await userEvent.click(within(open).getByRole('button', { name: 'Reject' }));
    expect(await within(open).findByRole('alert')).toHaveTextContent('review already decided');
  });

  it('shows "central unreachable" with the last known time instead of failing', async () => {
    stubRoutes({
      '/api/audit': { status: 503, body: { detail: 'central unreachable' } },
      '/api/reviews': { status: 503, body: { detail: 'central unreachable' } },
      '/api/central/status': { body: centralDown },
    });
    const v = renderSection(<SecurityAudit />);
    v.push('suspicious', suspicious); // live part keeps working
    expect(await screen.findByText(/central unreachable/i)).toBeInTheDocument();
    expect(await screen.findByText(new RegExp(formatTime(centralDown.last_success_ms!)))).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /replayed transaction/ })).toBeInTheDocument();
  });

  it('refreshes the central lists on request', async () => {
    const f = stubRoutes(ok());
    renderSection(<SecurityAudit />);
    await screen.findByText('tx_flagged');
    const before = f.mock.calls.length;
    await userEvent.click(screen.getByRole('button', { name: /refresh/i }));
    await waitFor(() => expect(f.mock.calls.length).toBeGreaterThan(before));
  });
});
