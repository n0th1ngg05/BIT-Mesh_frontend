import { Addr, Panel, Time, Waiting } from '../shared/Parts';
import { plural } from '../shared/format';
import { useLiveData } from '../shared/live';
import { useMode } from '../shared/status';
import type { LiveNode, LivePool } from '../shared/types';

export default function PoolsNodes() {
  const pools = useLiveData<LivePool[]>('pools');
  const nodes = useLiveData<LiveNode[]>('nodes');
  const mode = useMode();
  if (!pools && !nodes) return <section><h1>Pools &amp; nodes</h1><Waiting /></section>;
  return (
    <section>
      <h1>Pools &amp; nodes</h1>
      <Panel title="Pools">
        {!pools ? <Waiting what="pools" /> : pools.length === 0 ? <p>No pools yet.</p> : (
          <table>
            <thead><tr><th>Pool</th><th>State</th><th>Members</th><th>Formed</th><th>Primary</th><th>Backups</th><th>Last block</th></tr></thead>
            <tbody>
              {pools.map((p) => (
                <tr key={p.pool_id}>
                  <td><Addr value={p.pool_id} /></td>
                  <td>{p.active ? 'active' : 'inactive'}</td>
                  <td>{p.size}</td>
                  <td><Time ms={p.formed_ms} /></td>
                  <td><Addr value={p.primary} /></td>
                  <td>{plural(p.backups.length, 'backup')}</td>
                  <td>{p.last_height ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
      <Panel title="Nodes">
        {!nodes ? <Waiting what="nodes" /> : nodes.length === 0 ? <p>No nodes yet.</p> : (
          <>
            {mode === 'testbench' ? (
              <p className="override-note">Battery, central reachability and node state can be set by test overrides; the overrides in force are listed under System status.</p>
            ) : null}
            <table>
              <thead><tr><th>Node</th><th>Mode</th><th>Roles</th><th>Battery</th><th>Central</th><th>State</th><th>Last seen</th></tr></thead>
              <tbody>
                {nodes.map((n) => (
                  <tr key={n.node}>
                    <td><Addr value={n.node} /></td>
                    <td>{n.mode}</td>
                    <td>{n.roles.join(', ')}</td>
                    <td>{n.battery_pct}%</td>
                    <td>{n.central_reachable ? 'central reachable' : 'central unreachable'}</td>
                    <td>{n.status}</td>
                    <td><Time ms={n.last_seen_ms} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </Panel>
    </section>
  );
}
