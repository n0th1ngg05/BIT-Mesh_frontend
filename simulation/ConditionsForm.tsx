import { useState } from 'react';
import { api } from '../shared/api';
import { useRest } from '../shared/rest';
import type { Conditions } from '../shared/types';
import { Field, FormError, FormShell, indexList, useAction, whole } from './common';

const group = (g: number[]) => g.join(', ');

function parsePartitions(text: string): number[][] {
  return text.split(';').map((g) => indexList('Partitions', g)).filter((g) => g.length > 0);
}

function parseBattery(text: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const part of text.split(/[,\s]+/).filter(Boolean)) {
    const m = /^(\d+)=(\d+)$/.exec(part);
    if (!m) throw new FormError('Battery must look like 2=15, 3=40 (node index = percent)');
    out[String(whole('Battery', m[1]))] = whole('Battery', m[2]);
  }
  return out;
}

function initialState(c: Conditions | null) {
  const entries = c ? Object.entries(c.central_reachable) : [];
  return {
    all: c ? (c.central_reachable['*'] ?? true) : true,
    cannot: entries.filter(([k, v]) => k !== '*' && v === false).map(([k]) => k).join(', '),
    can: entries.filter(([k, v]) => k !== '*' && v === true).map(([k]) => k).join(', '),
    delay: c ? String(c.delay_ms) : '',
    jitter: c ? String(c.jitter_ms) : '',
    loss: c ? String(c.loss_pct) : '',
    partitions: c ? c.partitions.map(group).join('; ') : '',
    offline: c ? group(c.offline_nodes) : '',
    battery: c ? Object.entries(c.battery).map(([k, v]) => `${k}=${v}`).join(', ') : '',
  };
}

interface FieldsProps { initial: Conditions | null; disabled: boolean; loadError: string | null }

function ConditionsFields({ initial, disabled, loadError }: FieldsProps) {
  const init = initialState(initial);
  const [all, setAll] = useState(init.all);
  const [cannot, setCannot] = useState(init.cannot);
  const [can, setCan] = useState(init.can);
  const [delay, setDelay] = useState(init.delay);
  const [jitter, setJitter] = useState(init.jitter);
  const [loss, setLoss] = useState(init.loss);
  const [partitions, setPartitions] = useState(init.partitions);
  const [offline, setOffline] = useState(init.offline);
  const [battery, setBattery] = useState(init.battery);
  const act = useAction();

  function apply() {
    void act.run(async () => {
      const central_reachable: Record<string, boolean> = { '*': all };
      for (const n of indexList('Cannot reach central', cannot)) central_reachable[String(n)] = false;
      for (const n of indexList('Can reach central', can)) central_reachable[String(n)] = true;
      const doc: Conditions = {
        central_reachable,
        delay_ms: whole('Delay', delay),
        jitter_ms: whole('Jitter', jitter),
        loss_pct: whole('Loss', loss),
        partitions: parsePartitions(partitions),
        battery: parseBattery(battery),
        offline_nodes: indexList('Offline nodes', offline),
      };
      return api.put<Conditions>('/api/testbench/conditions', doc);
    });
  }

  return (
    <FormShell name="Conditions" disabled={disabled} busy={act.busy} error={act.error ?? loadError}
      onSubmit={apply} submitLabel="Apply conditions" result={act.result}>
      <label className="field"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> All nodes can reach central</label>
      <Field label="Cannot reach central (node indexes)" value={cannot} onChange={setCannot} />
      <Field label="Can reach central (node indexes)" value={can} onChange={setCan} />
      <Field label="Delay (ms)" value={delay} onChange={setDelay} />
      <Field label="Jitter (ms)" value={jitter} onChange={setJitter} />
      <Field label="Loss (%)" value={loss} onChange={setLoss} />
      <Field label="Partitions (node indexes; groups separated by ;)" value={partitions} onChange={setPartitions} />
      <Field label="Offline nodes (indexes)" value={offline} onChange={setOffline} />
      <Field label="Battery (index=percent, comma separated)" value={battery} onChange={setBattery} />
    </FormShell>
  );
}

/** Edits the whole conditions document of master 11.5 and sends it whole with PUT (backend update 1: missing parts take defaults).
 *  The fields start from the stored conditions; the form stays disabled until they have loaded. */
export function ConditionsForm({ disabled }: { disabled: boolean }) {
  const current = useRest<Conditions>(disabled ? null : '/api/testbench/conditions');
  const ready = !current.loading;
  return (
    <ConditionsFields key={ready ? 'ready' : 'loading'} initial={current.data} disabled={disabled || !ready}
      loadError={current.error ? `Cannot read conditions: ${current.error.message}` : null} />
  );
}
