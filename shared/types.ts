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
