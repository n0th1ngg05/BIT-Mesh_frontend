import { screen } from '@testing-library/react';
import Simulation from './index';
import { renderSection, stubRoutes } from '../shared/test-utils';
import { conditionsNeutral } from '../shared/fixtures';

afterEach(() => vi.unstubAllGlobals());

const forms = ['Conditions', 'Single transaction', 'Load', 'Attack', 'Credit', 'Recorded run'];

describe('Simulation section', () => {
  it('in testbench shows all six controls, enabled', async () => {
    stubRoutes({ '/api/testbench/conditions': { body: conditionsNeutral } });
    renderSection(<Simulation />, { mode: 'testbench' });
    for (const n of forms) expect(screen.getByRole('form', { name: n })).toBeInTheDocument();
    await screen.findByLabelText('Delay (ms)');
    expect(screen.getByRole('button', { name: 'Send transaction' })).toBeEnabled();
    expect(screen.queryByText(/disabled/i)).not.toBeInTheDocument();
  });

  it('in production disables every control with a message and calls nothing', () => {
    const f = stubRoutes({});
    renderSection(<Simulation />, { mode: 'production' });
    expect(screen.getByText(/controls are disabled because the service reports production/i)).toBeInTheDocument();
    for (const b of screen.getAllByRole('button')) expect(b).toBeDisabled();
    expect(f).not.toHaveBeenCalled();
  });
});
