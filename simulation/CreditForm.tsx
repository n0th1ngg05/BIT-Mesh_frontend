import { useState } from 'react';
import { api } from '../shared/api';
import { Field, FormShell, useAction, whole } from './common';

export function CreditForm({ disabled }: { disabled: boolean }) {
  const [address, setAddress] = useState(''); const [amount, setAmount] = useState('');
  const act = useAction();
  const credit = () => act.run(() => api.post('/api/testbench/credit', { address: address.trim(), amount: whole('Amount', amount) }));
  return (
    <FormShell name="Credit" disabled={disabled} busy={act.busy} error={act.error} onSubmit={credit} submitLabel="Credit account" result={act.result}>
      <Field label="Address" value={address} onChange={setAddress} />
      <Field label="Amount" value={amount} onChange={setAmount} />
    </FormShell>
  );
}
