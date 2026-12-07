import { useState } from 'react';
import { api } from '../shared/api';
import { Field, FormShell, positive, useAction } from './common';

export function LoadForm({ disabled }: { disabled: boolean }) {
  const [tps, setTps] = useState(''); const [seconds, setSeconds] = useState('');
  const act = useAction();
  const start = () => act.run(() => api.post('/api/testbench/load', { tps: positive('Transactions per second', tps), seconds: positive('Seconds', seconds) }));
  return (
    <FormShell name="Load" disabled={disabled} busy={act.busy} error={act.error} onSubmit={start} submitLabel="Start load" result={act.result}>
      <Field label="Transactions per second" value={tps} onChange={setTps} />
      <Field label="Seconds" value={seconds} onChange={setSeconds} />
    </FormShell>
  );
}
