import { useState } from 'react';
import { api, ApiError } from '../shared/api';
import { Addr, Panel, Time, Waiting } from '../shared/Parts';
import { formatTime } from '../shared/format';
import { useLiveData } from '../shared/live';
import { useRest } from '../shared/rest';
import type { AuditRow, CentralStatus, LiveSuspicious, ReviewRow } from '../shared/types';

function ReviewCard({ review, onDecided }: { review: ReviewRow; onDecided: () => void }) {
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function decide(action: 'approve' | 'reject' | 'hold') {
    setBusy(true);
    setError(null);
    try {
      await api.post(`/api/reviews/${review.id}/decision`, { action, notes });
      onDecided();
    } catch (e) {
      // central's own reason (409 already decided, 422 insufficient balance, 404 unknown) is shown as it came
      setError(e instanceof ApiError ? e.message : 'Decision failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="group" aria-label={`Review ${review.id}`} className="review">
      <h3>Review {review.id}</h3>
      <p>Transaction <Addr value={review.tx_id} /> · <span>{review.state}</span> · created <Time ms={review.created_ms} /></p>
      <p>{review.reason}</p>
      {review.state === 'open' ? (
        <>
          <label>Notes <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
          <button type="button" disabled={busy} onClick={() => decide('approve')}>Approve</button>
          <button type="button" disabled={busy} onClick={() => decide('reject')}>Reject</button>
          <button type="button" disabled={busy} onClick={() => decide('hold')}>Hold</button>
        </>
      ) : (
        <p>{review.decided_by ? `Decided by ${review.decided_by}` : null}{review.notes ? ` — ${review.notes}` : null}</p>
      )}
      {error ? <p role="alert" className="error">{error}</p> : null}
    </div>
  );
}

export default function SecurityAudit() {
  const suspicious = useLiveData<LiveSuspicious[]>('suspicious');
  const audit = useRest<AuditRow[]>('/api/audit');
  const reviews = useRest<ReviewRow[]>('/api/reviews');
  const failed = audit.error !== null || reviews.error !== null;
  const central = useRest<CentralStatus>(failed ? '/api/central/status' : null);
  const unreachable = (audit.error?.status === 503 || reviews.error?.status === 503);

  function refresh() { audit.reload(); reviews.reload(); central.reload(); }
  // Never claim "never" before central's status has actually been read.
  const lastAnswer = central.data
    ? (central.data.last_success_ms ? formatTime(central.data.last_success_ms) : 'never')
    : central.error ? 'unknown' : 'loading…';

  return (
    <section>
      <h1>Security &amp; audit</h1>
      <button type="button" onClick={refresh}>Refresh central data</button>
      {unreachable ? (
        <p role="status" className="central-down">
          {`Central unreachable. Last answer from central: ${lastAnswer}`}
        </p>
      ) : null}
      {!unreachable && (audit.error || reviews.error) ? (
        <p role="alert" className="error">Central data could not be loaded: {(audit.error ?? reviews.error)!.message}</p>
      ) : null}

      <Panel title="Suspicious events">
        {!suspicious ? <Waiting what="events" /> : suspicious.length === 0 ? <p>None reported.</p> : (
          <table>
            <thead><tr><th>Node</th><th>Detail</th><th>Time</th><th>Pool</th></tr></thead>
            <tbody>
              {suspicious.map((s) => (
                <tr key={`${s.node}-${s.time_ms}-${s.detail}`}>
                  <td><Addr value={s.node} /></td><td>{s.detail}</td><td><Time ms={s.time_ms} /></td><td><Addr value={s.pool_id} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="Audit log (from central)">
        {audit.data ? (
          audit.data.length === 0 ? <p>No audit records.</p> : (
            <table>
              <thead><tr><th>#</th><th>Kind</th><th>Time</th><th>Subject</th><th>Pool</th><th>Detail</th></tr></thead>
              <tbody>
                {audit.data.map((a) => (
                  <tr key={a.id}>
                    <td>{a.id}</td><td>{a.kind}</td><td><Time ms={a.time_ms} /></td>
                    <td><Addr value={a.subject} /></td><td><Addr value={a.pool_id} /></td><td>{JSON.stringify(a.detail)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : audit.loading ? <p>Loading…</p> : <p>Not loaded.</p>}
      </Panel>

      <Panel title="Review queue (from central)">
        {reviews.data ? (
          reviews.data.length === 0 ? <p>No reviews.</p> : reviews.data.map((r) => <ReviewCard key={r.id} review={r} onDecided={refresh} />)
        ) : reviews.loading ? <p>Loading…</p> : <p>Not loaded.</p>}
        <p className="hint">Decisions are made by central; this page only forwards them. Long ids are shortened, hover for the full value.</p>
      </Panel>
    </section>
  );
}
