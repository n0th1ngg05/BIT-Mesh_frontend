import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LiveStatus } from './LiveStatus';
import { renderSection, stubRoutes } from './test-utils';

beforeEach(() => { stubRoutes({}); });
afterEach(() => vi.unstubAllGlobals());

describe('LiveStatus', () => {
  it('shows connecting, then open', () => {
    const v = renderSection(<LiveStatus />);
    expect(screen.getByText('Live: connecting')).toBeInTheDocument();
    v.open();
    expect(screen.getByText('Live: open')).toBeInTheDocument();
  });

  it('shows closed with a manual reconnect button that reconnects', async () => {
    const v = renderSection(<LiveStatus />);
    v.open();
    const spy = vi.spyOn(v.store, 'connect');
    act(() => v.store.disconnect());
    expect(await screen.findByText('Live: closed')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /reconnect/i }));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Live: connecting')).toBeInTheDocument();
  });

  it('hides the reconnect button while the connection is open', () => {
    const v = renderSection(<LiveStatus />);
    v.open();
    expect(screen.queryByRole('button', { name: /reconnect/i })).not.toBeInTheDocument();
  });
});
