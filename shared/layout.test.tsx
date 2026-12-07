import { render, screen } from '@testing-library/react';
import { Layout } from './layout';

const names = ['Pools & nodes', 'Elections & voting', 'Transactions & sync', 'Security & audit', 'System status'];

describe('Layout', () => {
  it('shows the banner on a page in testbench and links all six sections', () => {
    render(<Layout mode="testbench" section="pools-nodes"><p>page</p></Layout>);
    expect(screen.getByRole('status')).toHaveTextContent('TESTBENCH — simulated');
    for (const n of [...names, 'Simulation']) expect(screen.getByRole('link', { name: n })).toBeInTheDocument();
    expect(screen.getByText('page')).toBeInTheDocument();
  });

  it('hides the Simulation link in production and shows the PRODUCTION banner', () => {
    render(<Layout mode="production" section="pools-nodes"><p>page</p></Layout>);
    expect(screen.getByRole('status')).toHaveTextContent('PRODUCTION');
    expect(screen.queryByRole('link', { name: 'Simulation' })).not.toBeInTheDocument();
    for (const n of names) expect(screen.getByRole('link', { name: n })).toBeInTheDocument();
  });

  it('marks the current section', () => {
    render(<Layout mode="testbench" section="security-audit"><p>x</p></Layout>);
    expect(screen.getByRole('link', { name: 'Security & audit' })).toHaveAttribute('aria-current', 'page');
  });
});
