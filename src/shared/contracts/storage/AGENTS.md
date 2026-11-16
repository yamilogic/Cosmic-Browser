# Storage contract

**Purpose:** Partition storage info and the storage cleaner payload/result types.

**Interface:** Import from `../storage` or the legacy path `shared/ipc-contract`.

**Files:** storage.ts

**Rules:** types and pure helpers only, no Electron or React imports; files stay <= 300 lines (tests/architecture enforces it); split by responsibility. Part of the modular refactor (see `.scratch/refactor-plan/01-target-structure.md`).

**Test:** `npx tsc --noEmit -p tsconfig.node.json --composite false` and `-p tsconfig.web.json`, then `npx vitest run tests/architecture`.
