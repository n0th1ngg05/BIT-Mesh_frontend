import { useState } from 'react';
import { api } from '../shared/api';
import { formatTime } from '../shared/format';
import { FormShell, Field, useAction } from './common';

interface RunRecord { id: string; label: string; mode: string; started_ms: number; stopped_ms: number | null; active?: boolean; events?: number; conditions_recorded?: number }

export function RunControls({ disabled }: { disabled: boolean }) {
  const [label, setLabel] = useState('');
  const [run, setRun] = useState<RunRecord | null>(null);
  const act = useAction();

  const send = (action: 'start' | 'stop') => act.run(async () => {
    const body: Record<string, string> = { action };
    if (action === 'start' && label.trim()) body.label = label.trim();
    const r = await api.post<RunRecord>('/api/testbench/runs', body);
    setRun(r);
    return undefined;
  });
  const refresh = () => act.run(async () => {
    if (run) setRun(await api.get<RunRecord>(`/api/testbench/runs/${encodeURIComponent(run.id)}`));
    return undefined;
  });

  return (
    <FormShell name="Recorded run" disabled={disabled} busy={act.busy} error={act.error} onSubmit={() => send('start')} submitLabel="Start run">
      <Field label="Run label (optional)" value={label} onChange={setLabel} />
      <button type="button" disabled={act.busy} onClick={() => send('stop')}>Stop run</button>
      {run ? (
        <div className="run-record">
          <p>{`Run ${run.id}${run.label ? ` (${run.label})` : ''}: ${run.stopped_ms ? `stopped ${formatTime(run.stopped_ms)}` : `recording since ${formatTime(run.started_ms)}`}`}</p>
          {run.events !== undefined ? <p>Events recorded: {run.events}</p> : null}
          {run.conditions_recorded !== undefined ? <p>Condition changes recorded: {run.conditions_recorded}</p> : null}
          <button type="button" disabled={act.busy} onClick={refresh}>Refresh run</button>
        </div>
      ) : null}
    </FormShell>
  );
}
