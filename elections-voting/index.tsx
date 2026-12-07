import { Addr, NotProvided, Panel, Time, Waiting } from '../shared/Parts';
import { plural } from '../shared/format';
import { useLiveData } from '../shared/live';
import { reasonText } from '../shared/reasons';
import type { LiveElection, LivePool, LiveTx } from '../shared/types';
import { short } from '../shared/format';

function verdict(t: LiveTx): string {
  return t.approved === null ? 'votes only so far' : t.approved ? 'approved' : 'rejected';
}

export default function ElectionsVoting() {
  const elections = useLiveData<LiveElection[]>('elections');
  const txs = useLiveData<LiveTx[]>('transactions');
  const pools = useLiveData<LivePool[]>('pools');
  return (
    <section>
      <h1>Elections &amp; voting</h1>
      <Panel title="Elections">
        {!elections ? <Waiting what="elections" /> : elections.length === 0 ? <p>No elections yet.</p> : (
          <table>
            <thead><tr><th>Pool</th><th>Time</th><th>Validators</th><th>Relayers</th><th>Agreement</th><th>Roles now (from the pool)</th></tr></thead>
            <tbody>
              {elections.map((e) => {
                const pool = pools?.find((p) => p.pool_id === e.pool_id);
                return (
                  <tr key={`${e.pool_id}-${e.time_ms}-${e.validators}-${e.relayers}`}>
                    <td><Addr value={e.pool_id} /></td>
                    <td><Time ms={e.time_ms} /></td>
                    <td>{plural(e.validators, 'validator')}</td>
                    <td>{plural(e.relayers, 'relayer')}</td>
                    <td>reported by {plural(e.reported_by, 'node')}</td>
                    <td>
                      {pool ? (
                        <ul>
                          {pool.validators.map((v) => <li key={`v${v}`}><Addr value={v} /> validator</li>)}
                          {pool.relayers.map((v) => <li key={`r${v}`}><Addr value={v} /> relayer</li>)}
                        </ul>
                      ) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <NotProvided>Scores and ballot agreement are not provided by the service; only how many nodes reported the same result is shown [OPEN-087].</NotProvided>
      </Panel>
      <Panel title="Votes per transaction">
        {!txs ? <Waiting what="transactions" /> : txs.length === 0 ? <p>No transactions yet.</p> : txs.map((t) => (
          <div key={t.tx_id} role="group" aria-label={`Transaction ${short(t.tx_id)}`} className="tx-votes">
            <h3><Addr value={t.tx_id} /></h3>
            <p><span>{verdict(t)}</span>{t.approved !== null ? <> <span>{t.yes ?? 0} yes / {t.no ?? 0} no</span></> : null}</p>
            {t.reason ? <p>Reason: {reasonText(t.reason)}</p> : null}
            {t.votes.length > 0 ? (
              <ul>
                {t.votes.map((v) => (
                  <li key={`${v.node}-${v.time_ms}`}><Addr value={v.node} /> <span>{v.approve ? 'approve' : 'reject'}</span></li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </Panel>
    </section>
  );
}
