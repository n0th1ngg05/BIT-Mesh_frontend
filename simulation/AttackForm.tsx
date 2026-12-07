import { useState } from 'react';
import { api } from '../shared/api';
import { Field, FormShell, useAction, whole } from './common';

/** The four attack kinds of master 11.5. */
const KINDS = ['replay', 'tamper_h2', 'forge_h3', 'wrong_epoch'] as const;

export function AttackForm({ disabled }: { disabled: boolean }) {
  const [kind, setKind] = useState<string>(KINDS[0]);
  const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const act = useAction();
  const run = () => act.run(() => api.post('/api/testbench/attack', { kind, from: whole('From', from), to: whole('To', to) }));
  return (
    <FormShell name="Attack" disabled={disabled} busy={act.busy} error={act.error} onSubmit={run} submitLabel="Run attack" result={act.result}>
      <label className="field">Attack kind <select value={kind} onChange={(e) => setKind(e.target.value)}>
        {KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
      </select></label>
      <Field label="From (node index)" value={from} onChange={setFrom} />
      <Field label="To (node index)" value={to} onChange={setTo} />
    </FormShell>
  );
}
