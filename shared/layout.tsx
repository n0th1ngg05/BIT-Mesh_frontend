import type { ReactNode } from 'react';
import { ModeBanner } from './ModeBanner';
import type { Mode } from './types';

export const SECTIONS = [
  { id: 'pools-nodes', label: 'Pools & nodes' },
  { id: 'elections-voting', label: 'Elections & voting' },
  { id: 'transactions-sync', label: 'Transactions & sync' },
  { id: 'security-audit', label: 'Security & audit' },
  { id: 'system-status', label: 'System status' },
  { id: 'simulation', label: 'Simulation' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

interface LayoutProps {
  mode: Mode;
  section: SectionId;
  children: ReactNode;
}

export function Layout({ mode, section, children }: LayoutProps) {
  // Master 11.4 / plan constraints: the Simulation section is hidden in production.
  const visible = SECTIONS.filter((s) => s.id !== 'simulation' || mode === 'testbench');
  return (
    <div className="layout">
      <ModeBanner mode={mode} />
      <nav aria-label="Sections">
        {visible.map((s) => (
          <a key={s.id} href={`#/${s.id}`} aria-current={s.id === section ? 'page' : undefined}>{s.label}</a>
        ))}
      </nav>
      <main>{children}</main>
    </div>
  );
}
