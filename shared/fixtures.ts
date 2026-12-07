// Fixture documents for tests. Hand-written to the shapes in docs/reference/dashboard.md (not captured from a running service).
import type { CentralStatus, LiveNode, LivePool, LiveElection, LiveTx, LiveSync, LiveSuspicious, AuditRow, ReviewRow } from './types';

export const addr = (b: string) => `0x${b.repeat(20)}`;
export const poolId = `0x${'cd'.repeat(32)}`;
export const txId = (b: string) => `0x${b.repeat(32)}`;

export const nodes: LiveNode[] = [
  { node: addr('a1'), mode: 'POOLED', roles: ['validator', 'primary'], pool_id: poolId, central_reachable: false, peers: 2, battery_pct: 83, bytes_sent: 1200, bytes_received: 3400, last_event_ms: 1_700_000_000_000, last_seen_ms: 1_700_000_000_500, status: 'online' },
  { node: addr('b2'), mode: 'POOLED', roles: ['relayer'], pool_id: poolId, central_reachable: false, peers: 2, battery_pct: 41, bytes_sent: 10, bytes_received: 20, last_event_ms: 1_700_000_000_000, last_seen_ms: 1_700_000_000_400, status: 'unreachable' },
  { node: addr('c3'), mode: 'CENTRAL', roles: ['ordinary'], pool_id: null, central_reachable: true, peers: 0, battery_pct: 99, bytes_sent: 0, bytes_received: 0, last_event_ms: 1_700_000_000_000, last_seen_ms: 1_700_000_000_000, status: 'left' },
];

export const pools: LivePool[] = [
  { pool_id: poolId, formed_ms: 1_700_000_000_000, active: true, size: 2, members: [addr('a1'), addr('b2')], primary: addr('a1'), backups: [addr('b2')], validators: [addr('a1')], relayers: [addr('b2')], last_height: 12 },
];

export const elections: LiveElection[] = [
  { pool_id: poolId, time_ms: 1_700_000_001_000, validators: [addr('a1'), addr('b2')], relayers: [addr('c3')], reported_by: 3 },
];

export const transactions: LiveTx[] = [
  { tx_id: txId('11'), approved: true, reason: null, latency_ms: 42, yes: 2, no: 1, decided_ms: 1_700_000_002_000, pool_id: poolId, decided_by: [addr('a1')], votes: [
    { node: addr('a1'), approve: true, time_ms: 1_700_000_001_900 },
    { node: addr('b2'), approve: true, time_ms: 1_700_000_001_950 },
    { node: addr('c3'), approve: false, time_ms: 1_700_000_001_960 } ] },
  { tx_id: txId('22'), approved: false, reason: 'insufficient balance', latency_ms: 80, yes: 0, no: 3, decided_ms: 1_700_000_003_000, pool_id: poolId, decided_by: [addr('a1')], votes: [] },
  { tx_id: txId('33'), approved: null, reason: null, latency_ms: null, yes: null, no: null, decided_ms: null, pool_id: poolId, decided_by: [], votes: [{ node: addr('a1'), approve: true, time_ms: 1_700_000_004_000 }] },
];

export const sync: LiveSync = {
  pools: [{ pool_id: poolId, last_height: 12, last_block_decisions: 4, acked_height: 11, nodes: [{ node: addr('a1'), acked_height: 12, time_ms: 1_700_000_005_000 }, { node: addr('b2'), acked_height: 11, time_ms: 1_700_000_005_100 }] }],
  interruptions: [{ node: addr('b2'), kind: 'network_interruption', time_ms: 1_700_000_006_000 }],
};

export const suspicious: LiveSuspicious[] = [
  { node: addr('b2'), detail: 'replayed transaction', time_ms: 1_700_000_007_000, pool_id: poolId },
];

export const audit: AuditRow[] = [
  { id: 9, pool_id: poolId, kind: 'tx_flagged', time_ms: 1_700_000_008_000, subject: addr('a1'), detail: { reason: 'nonce used elsewhere' } },
  { id: 8, pool_id: null, kind: 'auth_failed', time_ms: 1_700_000_007_500, subject: null, detail: {} },
];

export const reviews: ReviewRow[] = [
  { id: 3, tx_id: txId('44'), reason: 'insufficient balance at central', state: 'open', notes: '', created_ms: 1_700_000_009_000, decided_by: null, decided_ms: null },
  { id: 2, tx_id: txId('55'), reason: 'nonce used elsewhere', state: 'approved', notes: 'checked', created_ms: 1_700_000_008_500, decided_by: 'operator', decided_ms: 1_700_000_008_900 },
];

export const centralUp: CentralStatus = { reachable: true, last_success_ms: 1_700_000_010_000, checked_ms: 1_700_000_010_000, central_time_ms: 1_700_000_010_000, error: null };
export const centralDown: CentralStatus = { reachable: false, last_success_ms: 1_700_000_009_500, checked_ms: 1_700_000_020_000, central_time_ms: null, error: 'connection refused' };

export const conditionsNeutral = { central_reachable: { '*': true }, delay_ms: 0, jitter_ms: 0, loss_pct: 0, partitions: [], battery: {}, offline_nodes: [] };
