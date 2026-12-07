import { render, screen } from '@testing-library/react';
import { ModeBanner } from './ModeBanner';

describe('ModeBanner', () => {
  it('shows PRODUCTION in production', () => {
    render(<ModeBanner mode="production" />);
    expect(screen.getByRole('status')).toHaveTextContent('PRODUCTION');
  });
  it('shows TESTBENCH — simulated in testbench', () => {
    render(<ModeBanner mode="testbench" />);
    expect(screen.getByRole('status')).toHaveTextContent('TESTBENCH — simulated');
  });
});
