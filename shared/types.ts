export type Mode = 'production' | 'testbench';

/** GET /api/status. Only `mode` is relied on by the shell; the other fields are named in the phase 6 plan (task 1)
 *  but their types are not specified, so they stay `unknown` until docs/reference/dashboard.md publishes them [OPEN-082]. */
export interface DashboardStatus {
  mode: Mode;
  nodes?: unknown;
  pools?: unknown;
  central_reachable?: unknown;
  run_active?: unknown;
  [key: string]: unknown;
}

// Shapes of the dashboard service documents (docs/reference/dashboard.md) [OPEN-082, answered provisionally].
export type NodeStatus = 'online' | 'unreachable' | 'left';

export interface LiveNode {
  node: string; mode: string; roles: string[]; pool_id: string | null; central_reachable: boolean; peers: number;
  battery_pct: number; bytes_sent: number; bytes_received: number; last_event_ms: number; last_seen_ms: number; status: NodeStatus;
}
export interface LivePool {
  pool_id: string; formed_ms: number; active: boolean; size: number; members: string[]; primary: string | null;
  backups: string[]; validators: string[]; relayers: string[]; last_height: number | null;
}
/** `validators` and `relayers` are COUNTS in the real service output (the address lists are on the pool), OPEN-091. */
export interface LiveElection { pool_id: string; time_ms: number; validators: number; relayers: number; reported_by: number }
export interface LiveVote { node: string; approve: boolean; time_ms: number }
export interface LiveTx {
  tx_id: string; approved: boolean | null; reason: number | null; /* reason code 0-12, master 6.4, OPEN-090 */ latency_ms: number | null; yes: number | null; no: number | null;
  decided_ms: number | null; pool_id: string | null; decided_by: string[]; votes: LiveVote[];
}
export interface LiveSync {
  pools: { pool_id: string; last_height: number | null; last_block_decisions: number | null; acked_height: number | null;
    nodes: { node: string; acked_height: number; time_ms: number }[] }[];
  interruptions: { node: string; kind: 'network_interruption' | 'network_restored'; time_ms: number }[];
}
export interface LiveSuspicious { node: string; detail: string; time_ms: number; pool_id: string | null }
/** Central's lists, passed through by the service (central.md). */
export interface AuditRow { id: number; pool_id: string | null; kind: string; time_ms: number; subject: string | null; detail: unknown }
export interface ReviewRow {
  id: number; tx_id: string; reason: string; state: 'open' | 'approved' | 'rejected' | 'held'; notes: string;
  created_ms: number; decided_by: string | null; decided_ms: number | null;
}
export interface CentralStatus { reachable: boolean | null; last_success_ms: number | null; checked_ms: number | null; central_time_ms: number | null; error: string | null }
export interface Conditions {
  central_reachable: Record<string, boolean>; delay_ms: number; jitter_ms: number; loss_pct: number;
  partitions: number[][]; battery: Record<string, number>; offline_nodes: number[];
}
