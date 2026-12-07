import { Addr, NotProvided, Panel, Time, Waiting } from '../shared/Parts';
import { short } from '../shared/format';
import { useLiveData } from '../shared/live';
import { reasonText } from '../shared/reasons';
import type { LiveSync, LiveTx } from '../shared/types';

const state = (t: LiveTx) => (t.approved === null ? 'undecided' : t.approved ? 'approved' : 'rejected');

export default function TransactionsSync() {
  const txs = useLiveData<LiveTx[]>('transactions');
  const sync = useLiveData<LiveSync>('sync');
  const count = (s: string) => (txs ?? []).filter((t) => state(t) === s).length;
  return (
    <section>
      <h1>Transactions &amp; sync</h1>
      <Panel title="Transaction feed">
        {!txs ? <Waiting what="transactions" /> : txs.length === 0 ? <p>No transactions yet.</p> : (
          <>
            <p>{`Approved ${count('approved')} · Rejected ${count('rejected')} · Undecided ${count('undecided')}`}</p>
            <table>
              <thead><tr><th>Transaction</th><th>Result</th><th>Reason</th><th>Latency</th><th>Yes / no</th><th>Decided</th></tr></thead>
              <tbody>
                {txs.map((t) => (
                  <tr key={t.tx_id}>
                    <td><Addr value={t.tx_id} /></td>
                    <td>{state(t)}</td>
                    <td>{reasonText(t.reason)}</td>
                    <td>{t.latency_ms === null ? '—' : `${t.latency_ms} ms`}</td>
                    <td>{t.yes === null || t.no === null ? '—' : `${t.yes} / ${t.no}`}</td>
                    <td><Time ms={t.decided_ms} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        <NotProvided>Settled and flagged counts are not provided by the service; flagged transactions appear as reviews under Security &amp; audit [OPEN-088].</NotProvided>
      </Panel>
      <Panel title="Synchronisation">
        {!sync ? <Waiting what="sync progress" /> : (
          <>
            {sync.pools.length === 0 ? <p>No pool has reported sync progress.</p> : sync.pools.map((p) => (
              <div key={p.pool_id} role="group" aria-label={`Pool ${short(p.pool_id)}`}>
                <h3><Addr value={p.pool_id} /></h3>
                <p>
                  <span>{p.last_height === null ? 'no block yet' : `last block ${p.last_height}`}</span> · <span>{p.acked_height === null ? 'nothing acknowledged' : `acknowledged ${p.acked_height}`}</span>
                </p>
                <table>
                  <thead><tr><th>Node</th><th>Acked block</th><th>At</th></tr></thead>
                  <tbody>
                    {p.nodes.map((n) => (
                      <tr key={n.node}><td><Addr value={n.node} /></td><td>{n.acked_height}</td><td><Time ms={n.time_ms} /></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            <h3>Network interruptions</h3>
            {sync.interruptions.length === 0 ? <p>None reported.</p> : (
              <ul>
                {sync.interruptions.map((i) => (
                  <li key={`${i.node}-${i.time_ms}-${i.kind}`}><Addr value={i.node} /> <span>{i.kind.replace('_', ' ')}</span> <Time ms={i.time_ms} /></li>
                ))}
              </ul>
            )}
          </>
        )}
      </Panel>
    </section>
  );
}
