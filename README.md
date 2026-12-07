# BIT-Mesh Dashboard (Frontend)

Monitoring, management and research-simulation dashboard for the BIT-Mesh team. It is **not** the user-facing mobile app.
**Status:** phase 6 tasks 6 to 8 built and component-tested (84 tests). Not yet run together with a live testbench (central, launcher, dashboard). Stack: Node.js 20+, Vite, React, TypeScript, Vitest [P-36; OPEN-036 still open].

## Install, run, test, build (from this folder)
```bash
npm install
npm test            # Vitest, 84 tests
npm run typecheck   # tsc --noEmit
npm run build       # typecheck, then Vite production build into dist/
npm run dev         # http://localhost:5173
```
`npm run dev` proxies `/api` (and the live WebSocket) to the dashboard service, `http://127.0.0.1:8200` or `BITMESH_DASHBOARD_URL`. Start the service first (see `backend/docs/reference/dashboard.md` and `operations.md`), then open the page and enter the viewer or operator token. The token is kept in memory only; reloading the page asks for it again.

## Sections
| Folder | Section | Works |
|---|---|---|
| `pools-nodes/` | Active pools and connected nodes | built, component tests |
| `elections-voting/` | Validator elections, roles, voting results | built (scores and ballot agreement are not provided by the service, OPEN-087) |
| `transactions-sync/` | Approvals, rejections, synchronisation | built (settled/flagged counts not provided, OPEN-088) |
| `security-audit/` | Suspicious activity, audit log, review queue | built |
| `system-status/` | Central connectivity, mode, overrides in force | built |
| `simulation/` | Test-mode controls | built; testbench only, disabled in production |
`shared/` holds the shell: API client, token screen, live connection, layout, mode banner.

## Rules
- Talks only to the dashboard service (`backend/dashboard/`).
- Never edits balances, votes or transaction records; review decisions and credits are forwarded by the service to central.
- Shows the current mode: a PRODUCTION banner, or "TESTBENCH — simulated" on every page. The Simulation section exists only in testbench.
- Simulated conditions in force are labelled "(override)" under System status; overrides from the configuration file are not visible in the UI (OPEN-092).
- No library beyond React and the dev tooling named in OPEN-080 without asking.

Project documents are in `backend/docs/` (`reference/frontend.md` for this app, `modules.md`, `architecture.md`, `open-items.md`).
