# BIT-Mesh Dashboard (Frontend)

Monitoring, management and research-simulation dashboard. It is **not** the user-facing mobile app.
**Status:** structure only; framework undecided (OPEN-036).

| Folder | Section |
|---|---|
| `pools-nodes/` | Active pools and connected nodes |
| `elections-voting/` | Validator elections, roles, voting results |
| `transactions-sync/` | Approvals, rejections, synchronisation |
| `security-audit/` | Suspicious activity and audit logs |
| `system-status/` | Central connectivity and system status |
| `simulation/` | Test-mode controls |

## Rules
- Talks only to the dashboard service (`backend/dashboard/`).
- Never edits balances, votes or transaction records.
- Shows the current mode. Simulation controls work only when `BITMESH_MODE=testbench`; the service refuses them in production.
- Test overrides must be visibly labelled.

Project documents are in `backend/docs/` (see `modules.md`, `architecture.md`, `open-items.md`).
