# Profiles contract

**Purpose:** Profile/workspace model (AppId, sessions, Profile, accountScope global|individual|both|observer), IPC payloads for profiles, factories for empty sessions, labels.

**Interface:** Import from `../profiles` or the legacy path `shared/types`.

**Files:** model.ts (Profile + session types) | scope.ts (isGlobalAccountProfile / isIndividualProfile) | payloads.ts | factories.ts | labels.ts

**Rules:** types and pure helpers only, no Electron or React imports; files stay <= 300 lines (tests/architecture enforces it); split by responsibility. Part of the modular refactor (see `.scratch/refactor-plan/01-target-structure.md`).

**Test:** `npx tsc --noEmit -p tsconfig.node.json --composite false` and `-p tsconfig.web.json`, then `npx vitest run tests/architecture`.
