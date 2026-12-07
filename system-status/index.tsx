import { Panel, Time, Waiting } from '../shared/Parts';
import { ApiError } from '../shared/api';
import { useLiveData } from '../shared/live';
import { useRest } from '../shared/rest';
import { useMode } from '../shared/status';
import type { CentralStatus, Conditions, DashboardStatus } from '../shared/types';

/** Conditions that differ from "nothing simulated" (all reachable, no delay, jitter, loss, partition, battery or offline node).
 *  These are the neutral values of master 11.5, not tunable parameters; every other value is an override and is labelled so. */
export function overrideLines(c: Conditions): string[] {
  const out: string[] = [];
  if (c.central_reachable['*'] === false) out.push('All nodes cannot reach central (override)');
  for (const [k, v] of Object.entries(c.central_reachable)) {
    if (k === '*') continue;
    if (v === false) out.push(`Node ${k} cannot reach central (override)`);
    else if (c.central_reachable['*'] === false) out.push(`Node ${k} can reach central (override)`);
  }
  if (c.delay_ms > 0) out.push(`Delay ${c.delay_ms} ms (override)`);
  if (c.jitter_ms > 0) out.push(`Jitter ${c.jitter_ms} ms (override)`);
  if (c.loss_pct > 0) out.push(`Loss ${c.loss_pct}% (override)`);
  c.partitions.forEach((g, i) => out.push(`Partition ${i + 1}: nodes ${g.join(', ')} (override)`));
  for (const [k, v] of Object.entries(c.battery)) out.push(`Node ${k} battery ${v}% (override)`);
  for (const n of c.offline_nodes) out.push(`Node ${n} offline (override)`);
  return out;
}

export default function SystemStatus() {
  const mode = useMode();
  const status = useLiveData<DashboardStatus>('status');
  const central = useRest<CentralStatus>('/api/central/status');
  const conditions = useRest<Conditions>(mode === 'testbench' ? '/api/testbench/conditions' : null);

  return (
    <section>
      <h1>System status</h1>
      <button type="button" onClick={() => { central.reload(); conditions.reload(); }}>Refresh</button>
      <Panel title="Central server">
        {central.data ? (
          central.data.reachable ? (
            <>
              <p>Central reachable</p>
              <p>Last answer: <Time ms={central.data.last_success_ms} /></p>
            </>
          ) : (
            <p className="central-down">
              Central unreachable. Last answer from central: {central.data.last_success_ms ? <Time ms={central.data.last_success_ms} /> : 'never'}
              {central.data.error ? ` (${central.data.error})` : ''}
            </p>
          )
        ) : central.error ? <p role="alert" className="error">Cannot read central status: {central.error.message}</p> : <p>Loading…</p>}
        {central.data && central.error ? <p role="alert" className="error">Refresh failed: {central.error.message}. Showing the last data that was loaded.</p> : null}
      </Panel>
      <Panel title="Dashboard">
        {!status ? <Waiting /> : (
          <ul>
            <li>Mode: {status.mode}</li>
            <li>Nodes: {String(status.nodes)}</li>
            <li>Pools: {String(status.pools)}</li>
            <li>Run: {status.run_active ? 'recording' : 'not recording'}</li>
          </ul>
        )}
      </Panel>
      {mode === 'testbench' ? (
        <Panel title="Simulated conditions in force">
          <p className="not-provided">Overrides from the configuration file (BITMESH_OVERRIDES) are not shown: the service does not expose them [OPEN-092].</p>
          {conditions.data ? (
            overrideLines(conditions.data).length === 0 ? <p>No condition overrides in force.</p> : (
              <ul>{overrideLines(conditions.data).map((l) => <li key={l}>{l}</li>)}</ul>
            )
          ) : conditions.error ? (
            <p>{conditions.error instanceof ApiError && [401, 403].includes(conditions.error.status)
              ? 'Overrides cannot be read with this token.' : `Overrides cannot be read: ${conditions.error.message}`}</p>
          ) : <p>Loading…</p>}
          {conditions.data && conditions.error ? <p role="alert" className="error">Refresh failed: {conditions.error.message}. Showing the last data that was loaded.</p> : null}
        </Panel>
      ) : null}
    </section>
  );
}
