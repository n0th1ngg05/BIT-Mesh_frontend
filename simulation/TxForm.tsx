import { useState } from 'react';
import { api } from '../shared/api';
import { Field, FormShell, useAction, whole } from './common';

export function TxForm({ disabled }: { disabled: boolean }) {
  const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [amount, setAmount] = useState('');
  const act = useAction();
  const send = () => act.run(() => api.post('/api/testbench/transactions', {
    from: whole('From', from), to: whole('To', to), amount: whole('Amount', amount),
  }));
  return (
    <FormShell name="Single transaction" disabled={disabled} busy={act.busy} error={act.error} onSubmit={send} submitLabel="Send transaction" result={act.result}>
      <Field label="From (node index)" value={from} onChange={setFrom} />
      <Field label="To (node index)" value={to} onChange={setTo} />
      <Field label="Amount" value={amount} onChange={setAmount} />
    </FormShell>
  );
}
