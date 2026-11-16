# IPC contract

**Purpose:** IpcChannels (channel name constants), and one API interface per window.api group (company, network, profiles, app, slack, dashboard, logs, storage, windowControls), composed into IpcApi.

**Interface:** Import from `../ipc` or the legacy path `shared/ipc-contract`. To add a call: add the channel in channels.ts and the method in the matching *-api.ts, then the preload wrapper and the main handler (parity is checked by tests/unit/characterization/ipc-parity.test.ts).

**Files:** channels.ts | ipc-api.ts (composition) | company-api.ts, network-api.ts, profiles-api.ts, app-api.ts, slack-api.ts, dashboard-api.ts, logs-api.ts, storage-api.ts, window-controls-api.ts

**Rules:** types and pure helpers only, no Electron or React imports; files stay <= 300 lines (tests/architecture enforces it); split by responsibility. Part of the modular refactor (see `.scratch/refactor-plan/01-target-structure.md`).

**Test:** `npx tsc --noEmit -p tsconfig.node.json --composite false` and `-p tsconfig.web.json`, then `npx vitest run tests/architecture`.
