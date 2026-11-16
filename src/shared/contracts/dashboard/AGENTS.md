# Dashboard contract

**Purpose:** Types for the dashboard feature: projects/cards, sources and channels (Permission Triad fields), scrape runs, schedules, snapshot and metrics, insights, chat and project-chat, AI settings, activity.

**Interface:** Import from `../dashboard` (this folder's `index.ts`), or via the legacy path `shared/dashboard-contract`. Never import a file inside this folder from outside.

**Files:** sources.ts (accounts, workspaces, channels, ProjectSource) | scrape-runs.ts | project.ts (DashboardProject, rules, documents) | metrics.ts | schedules.ts | snapshot.ts | payloads.ts (IPC payloads) | insights.ts | sidebar.ts | chat.ts | ai-settings.ts | activity.ts

**Rules:** types and pure helpers only, no Electron or React imports; files stay <= 300 lines (tests/architecture enforces it); split by responsibility. Part of the modular refactor (see `.scratch/refactor-plan/01-target-structure.md`).

**Test:** `npx tsc --noEmit -p tsconfig.node.json --composite false` and `-p tsconfig.web.json`, then `npx vitest run tests/architecture`.
