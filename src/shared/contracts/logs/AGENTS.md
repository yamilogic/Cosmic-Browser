# Logs contract

**Purpose:** Log levels, categories, LogEntry and LogFilter.

**Interface:** Import from `../logs` or the legacy path `shared/ipc-contract`.

**Files:** logs.ts

**Rules:** types and pure helpers only, no Electron or React imports; files stay <= 300 lines (tests/architecture enforces it); split by responsibility. Part of the modular refactor (see `.scratch/refactor-plan/01-target-structure.md`).

**Test:** `npx tsc --noEmit -p tsconfig.node.json --composite false` and `-p tsconfig.web.json`, then `npx vitest run tests/architecture`.
