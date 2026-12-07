import { useEffect, useState, type ComponentType } from 'react';
import { api, ApiError } from './api';
import { TokenScreen, tokenStore } from './auth';
import { Layout, SECTIONS, type SectionId } from './layout';
import { liveStore } from './live';
import { LiveStatus } from './LiveStatus';
import { ModeContext } from './status';
import type { DashboardStatus } from './types';
import PoolsNodes from '../pools-nodes';
import ElectionsVoting from '../elections-voting';
import TransactionsSync from '../transactions-sync';
import SecurityAudit from '../security-audit';
import SystemStatus from '../system-status';
import Simulation from '../simulation';

const PAGES: Record<SectionId, ComponentType> = {
  'pools-nodes': PoolsNodes,
  'elections-voting': ElectionsVoting,
  'transactions-sync': TransactionsSync,
  'security-audit': SecurityAudit,
  'system-status': SystemStatus,
  simulation: Simulation,
};

function sectionFromHash(): SectionId {
  const id = window.location.hash.replace(/^#\//, '');
  return SECTIONS.some((s) => s.id === id) ? (id as SectionId) : 'pools-nodes';
}

function useHashSection(): SectionId {
  const [section, setSection] = useState<SectionId>(sectionFromHash);
  useEffect(() => {
    const on = () => setSection(sectionFromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return section;
}

function loginMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401 || e.status === 403) return 'Token rejected by the dashboard service. Check it and try again.';
    if (e.status === 0) return 'The dashboard service cannot be reached. Is it running?';
    return `The dashboard service answered: ${e.message}`;
  }
  return 'Unexpected error while connecting.';
}

export function App() {
  const [status, setStatus] = useState<DashboardStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const section = useHashSection();

  async function login(token: string) {
    setBusy(true);
    setError(null);
    tokenStore.set(token);
    try {
      const s = await api.get<DashboardStatus>('/api/status');
      setStatus(s);
      liveStore.connect();
    } catch (e) {
      tokenStore.clear(); // nothing is kept for a token that failed
      setError(loginMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (!status) return <TokenScreen onSubmit={login} error={error} busy={busy} />;

  const Page = PAGES[section];
  const blocked = section === 'simulation' && status.mode === 'production';
  return (
    <ModeContext.Provider value={status.mode}>
      <Layout mode={status.mode} section={section}>
        <LiveStatus />
        {blocked ? <p>The Simulation section is not available in production.</p> : <Page />}
      </Layout>
    </ModeContext.Provider>
  );
}
