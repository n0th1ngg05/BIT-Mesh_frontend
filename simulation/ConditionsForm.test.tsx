import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConditionsForm } from './ConditionsForm';
import { renderSection, stubRoutes } from '../shared/test-utils';
import { conditionsNeutral } from '../shared/fixtures';

afterEach(() => vi.unstubAllGlobals());

/** The delay field once the current conditions have loaded (the form is disabled while loading). */
async function loaded(): Promise<HTMLElement> {
  await waitFor(() => expect(screen.getByLabelText('Delay (ms)')).toBeEnabled());
  return screen.getByLabelText('Delay (ms)'); // queried again: the form is rebuilt once the conditions have loaded
}

describe('ConditionsForm', () => {
  it('loads the current conditions into the fields', async () => {
    stubRoutes({ '/api/testbench/conditions': { body: { ...conditionsNeutral, delay_ms: 150, battery: { '2': 15 }, offline_nodes: [4, 5], partitions: [[0, 1], [2]] } } });
    renderSection(<ConditionsForm disabled={false} />);
    const d = await loaded();
    expect(d).toHaveValue('150');
    expect(screen.getByLabelText(/All nodes can reach central/)).toBeChecked();
    expect(screen.getByLabelText(/Offline nodes/)).toHaveValue('4, 5');
    expect(screen.getByLabelText(/Battery/)).toHaveValue('2=15');
    expect(screen.getByLabelText(/Partitions/)).toHaveValue('0, 1; 2');
  });

  it('sends exactly the master 11.5 document with PUT', async () => {
    let sent: unknown = null;
    stubRoutes({ '/api/testbench/conditions': (init) => {
      if (init.method === 'PUT') { sent = JSON.parse(String(init.body)); return { body: sent }; }
      return { body: conditionsNeutral };
    } });
    renderSection(<ConditionsForm disabled={false} />);
    const delay = await loaded();
    await userEvent.click(screen.getByLabelText(/All nodes can reach central/));
    await userEvent.type(screen.getByLabelText(/Cannot reach central/), '3');
    await userEvent.type(screen.getByLabelText(/^Can reach central/), '5');
    await userEvent.clear(delay); await userEvent.type(delay, '200');
    await userEvent.clear(screen.getByLabelText('Jitter (ms)')); await userEvent.type(screen.getByLabelText('Jitter (ms)'), '10');
    await userEvent.clear(screen.getByLabelText('Loss (%)')); await userEvent.type(screen.getByLabelText('Loss (%)'), '5');
    await userEvent.type(screen.getByLabelText(/Partitions/), '0,1,2; 3,4');
    await userEvent.type(screen.getByLabelText(/Offline nodes/), '7');
    await userEvent.type(screen.getByLabelText(/Battery/), '2=15, 3=40');
    await userEvent.click(screen.getByRole('button', { name: 'Apply conditions' }));
    await waitFor(() => expect(sent).not.toBeNull());
    expect(sent).toEqual({
      central_reachable: { '*': false, '3': false, '5': true },
      delay_ms: 200, jitter_ms: 10, loss_pct: 5,
      partitions: [[0, 1, 2], [3, 4]], battery: { '2': 15, '3': 40 }, offline_nodes: [7],
    });
  });

  it('sends the neutral document unchanged when nothing was edited', async () => {
    let sent: unknown = null;
    stubRoutes({ '/api/testbench/conditions': (init) => {
      if (init.method === 'PUT') { sent = JSON.parse(String(init.body)); return { body: sent }; }
      return { body: conditionsNeutral };
    } });
    renderSection(<ConditionsForm disabled={false} />);
    await loaded();
    await userEvent.click(screen.getByRole('button', { name: 'Apply conditions' }));
    await waitFor(() => expect(sent).toEqual(conditionsNeutral));
  });

  it('refuses text that is not a number and sends nothing', async () => {
    const f = stubRoutes({ '/api/testbench/conditions': { body: conditionsNeutral } });
    renderSection(<ConditionsForm disabled={false} />);
    const delay = await loaded();
    await userEvent.clear(delay); await userEvent.type(delay, 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Apply conditions' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/delay/i);
    expect(f.mock.calls.some((c) => (c[1] as RequestInit | undefined)?.method === 'PUT')).toBe(false);
  });

  it("shows the service's 422 reason and keeps the form", async () => {
    stubRoutes({ '/api/testbench/conditions': (init) => init.method === 'PUT' ? { status: 422, body: { detail: 'loss_pct must be 0-100' } } : { body: conditionsNeutral } });
    renderSection(<ConditionsForm disabled={false} />);
    await loaded();
    await userEvent.click(screen.getByRole('button', { name: 'Apply conditions' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('loss_pct must be 0-100');
  });

  it('is disabled and does not call the service when disabled', () => {
    const f = stubRoutes({});
    renderSection(<ConditionsForm disabled />);
    expect(screen.getByRole('button', { name: 'Apply conditions' })).toBeDisabled();
    expect(f).not.toHaveBeenCalled();
  });
});
