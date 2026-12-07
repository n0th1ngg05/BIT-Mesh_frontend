import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TxForm } from './TxForm';
import { LoadForm } from './LoadForm';
import { AttackForm } from './AttackForm';
import { CreditForm } from './CreditForm';
import { RunControls } from './RunControls';
import { renderSection, stubRoutes } from '../shared/test-utils';
import { addr } from '../shared/fixtures';

afterEach(() => vi.unstubAllGlobals());

function capture(path: string, answer: unknown = { ok: true }, status = 200) {
  const sent: { body: unknown } = { body: null };
  const f = stubRoutes({ [path]: (init) => { sent.body = JSON.parse(String(init.body)); return { status, body: answer }; } });
  return { sent, f };
}

describe('TxForm', () => {
  it('posts {from, to, amount} as numbers and shows the launcher result', async () => {
    const { sent } = capture('/api/testbench/transactions', { approved: true, latency_ms: 31 });
    renderSection(<TxForm disabled={false} />);
    await userEvent.type(screen.getByLabelText(/^From/), '1');
    await userEvent.type(screen.getByLabelText(/^To/), '2');
    await userEvent.type(screen.getByLabelText('Amount'), '50');
    await userEvent.click(screen.getByRole('button', { name: 'Send transaction' }));
    await waitFor(() => expect(sent.body).toEqual({ from: 1, to: 2, amount: 50 }));
    expect(await screen.findByText(/"latency_ms": 31/)).toBeInTheDocument();
  });

  it('shows not_testbench cleanly', async () => {
    capture('/api/testbench/transactions', { code: 5, detail: 'not_testbench' }, 403);
    renderSection(<TxForm disabled={false} />);
    await userEvent.type(screen.getByLabelText(/^From/), '1');
    await userEvent.type(screen.getByLabelText(/^To/), '2');
    await userEvent.type(screen.getByLabelText('Amount'), '5');
    await userEvent.click(screen.getByRole('button', { name: 'Send transaction' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/not a testbench/i);
  });

  it('shows "launcher unreachable" from the service', async () => {
    capture('/api/testbench/transactions', { detail: 'launcher unreachable' }, 503);
    renderSection(<TxForm disabled={false} />);
    await userEvent.type(screen.getByLabelText(/^From/), '1');
    await userEvent.type(screen.getByLabelText(/^To/), '2');
    await userEvent.type(screen.getByLabelText('Amount'), '5');
    await userEvent.click(screen.getByRole('button', { name: 'Send transaction' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('launcher unreachable');
  });

  it('refuses empty or non-numeric fields without calling the service', async () => {
    const f = stubRoutes({});
    renderSection(<TxForm disabled={false} />);
    await userEvent.type(screen.getByLabelText(/^From/), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Send transaction' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(f).not.toHaveBeenCalled();
  });
});

describe('LoadForm', () => {
  it('posts {tps, seconds}', async () => {
    const { sent } = capture('/api/testbench/load');
    renderSection(<LoadForm disabled={false} />);
    await userEvent.type(screen.getByLabelText('Transactions per second'), '5');
    await userEvent.type(screen.getByLabelText('Seconds'), '10');
    await userEvent.click(screen.getByRole('button', { name: 'Start load' }));
    await waitFor(() => expect(sent.body).toEqual({ tps: 5, seconds: 10 }));
  });
});

describe('AttackForm', () => {
  it('posts {kind, from, to} with the chosen kind', async () => {
    const { sent } = capture('/api/testbench/attack');
    renderSection(<AttackForm disabled={false} />);
    await userEvent.selectOptions(screen.getByLabelText('Attack kind'), 'forge_h3');
    await userEvent.type(screen.getByLabelText(/^From/), '0');
    await userEvent.type(screen.getByLabelText(/^To/), '1');
    await userEvent.click(screen.getByRole('button', { name: 'Run attack' }));
    await waitFor(() => expect(sent.body).toEqual({ kind: 'forge_h3', from: 0, to: 1 }));
  });

  it('offers exactly the four kinds of master 11.5', () => {
    stubRoutes({});
    renderSection(<AttackForm disabled={false} />);
    const kinds = screen.getAllByRole('option').map((o) => (o as HTMLOptionElement).value);
    expect(kinds).toEqual(['replay', 'tamper_h2', 'forge_h3', 'wrong_epoch']);
  });
});

describe('CreditForm', () => {
  it('posts {address, amount}', async () => {
    const { sent } = capture('/api/testbench/credit', { address: addr('a1'), balance: 1000 });
    renderSection(<CreditForm disabled={false} />);
    await userEvent.type(screen.getByLabelText('Address'), addr('a1'));
    await userEvent.type(screen.getByLabelText('Amount'), '1000');
    await userEvent.click(screen.getByRole('button', { name: 'Credit account' }));
    await waitFor(() => expect(sent.body).toEqual({ address: addr('a1'), amount: 1000 }));
    expect(await screen.findByText(/"balance": 1000/)).toBeInTheDocument();
  });
});

describe('RunControls', () => {
  it('starts a run with a label and shows its id', async () => {
    const { sent } = capture('/api/testbench/runs', { id: 'run-1', label: 'outage', mode: 'testbench', started_ms: 1_700_000_000_000, stopped_ms: null });
    renderSection(<RunControls disabled={false} />);
    await userEvent.type(screen.getByLabelText(/Run label/), 'outage');
    await userEvent.click(screen.getByRole('button', { name: 'Start run' }));
    await waitFor(() => expect(sent.body).toEqual({ action: 'start', label: 'outage' }));
    expect(await screen.findByText(/run-1/)).toBeInTheDocument();
  });

  it('omits the label when it is empty and can stop', async () => {
    const { sent } = capture('/api/testbench/runs', { id: 'run-1', label: '', mode: 'testbench', started_ms: 1, stopped_ms: 2 });
    renderSection(<RunControls disabled={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Stop run' }));
    await waitFor(() => expect(sent.body).toEqual({ action: 'stop' }));
  });

  it("shows the service's 409 when a run is already active", async () => {
    capture('/api/testbench/runs', { detail: 'a run is already active' }, 409);
    renderSection(<RunControls disabled={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Start run' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('a run is already active');
  });

  it('reads the run record on refresh', async () => {
    stubRoutes({
      '/api/testbench/runs': { body: { id: 'run-7', label: '', mode: 'testbench', started_ms: 1_700_000_000_000, stopped_ms: null } },
      '/api/testbench/runs/run-7': { body: { id: 'run-7', label: '', mode: 'testbench', started_ms: 1_700_000_000_000, stopped_ms: null, active: true, events: 120, conditions_recorded: 3 } },
    });
    renderSection(<RunControls disabled={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Start run' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Refresh run' }));
    expect(await screen.findByText('Events recorded: 120')).toBeInTheDocument();
    expect(screen.getByText('Condition changes recorded: 3')).toBeInTheDocument();
  });
});
