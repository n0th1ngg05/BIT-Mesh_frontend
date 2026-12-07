import type { Mode } from './types';

export function ModeBanner({ mode }: { mode: Mode }) {
  const text = mode === 'production' ? 'PRODUCTION' : 'TESTBENCH — simulated';
  return <div role="status" className={`mode-banner mode-${mode}`}>{text}</div>;
}
