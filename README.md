# Cosmic — Autonomous Agent Workstation & Multi-Platform Client

**Cosmic** is a desktop workstation (Electron 44 + React 19) that unifies **Slack**, **Microsoft Teams** and **WhatsApp Web** in one place, with isolated sessions per account and an AI agent that can read, answer and post for you.

---

## Run Cosmic in 3 steps

Pick your system. Each one is the same three steps: **1) install the tools, 2) get the code, 3) start it.** You need **Node.js 20.19 or newer** (22 LTS recommended) and **git**.

### 🐧 Linux (Debian/Ubuntu, Fedora, Arch)

**1. Install the tools**
```bash
# Debian / Ubuntu (on Ubuntu 24.04+ use libasound2t64 instead of libasound2)
sudo apt update && sudo apt install -y git curl libgtk-3-0 libnss3 libgbm1 libxss1 libasound2 libxtst6 xdg-utils
# Fedora:  sudo dnf install -y git gtk3 nss mesa-libgbm libXScrnSaver alsa-lib libXtst xdg-utils
# Arch:    sudo pacman -S --needed git gtk3 nss alsa-lib libxss libxtst xdg-utils
# Node.js 22 LTS (any method works; this one needs no root):
curl -fsSL https://fnm.vercel.app/install | bash && exec $SHELL && fnm install 22
```

**2. Get the code**
```bash
git clone https://github.com/yamilogic/Cosmic-Browser.git
cd Cosmic-Browser
npm install
```

**3. Start it**
```bash
npm run dev          # live-reload development mode
# If Electron complains about the sandbox on your distro:  npm run dev -- --noSandbox
```
Optional: `./run.sh unpack` builds and launches a standalone binary, `./run.sh pack` builds an AppImage (`dist/Cosmic-1.0.0.AppImage`).

### 🍎 macOS (Intel and Apple Silicon)

**1. Install the tools**
```bash
xcode-select --install          # command line tools (git)
brew install node git           # Homebrew: https://brew.sh
```

**2. Get the code**
```bash
git clone https://github.com/yamilogic/Cosmic-Browser.git
cd Cosmic-Browser
npm install
```

**3. Start it**
```bash
npm run dev
```
Build an app bundle: `npm run build:mac` (or `build:mac:arm` / `build:mac:intel`). If macOS blocks a locally built app, right-click it → **Open** once.

### 🪟 Windows 10 / 11

**1. Install the tools** (PowerShell)
```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
# close and reopen PowerShell so that node and git are on your PATH
```

**2. Get the code**
```powershell
git clone https://github.com/yamilogic/Cosmic-Browser.git
cd Cosmic-Browser
npm install
```

**3. Start it**
```powershell
npm run dev
```
Build an installer: `npm run build:win` (output in `dist\`).

> `pnpm install` / `pnpm run dev` work too. The npm scripts use `scripts/clean-env.mjs`, so the same commands run on all three systems.

---

## First launch: what you will see

A short setup wizard appears the first time (nothing is signed in yet):

1. **Company** — name the organisation that holds your profiles and project cards.
2. **Profile** — your Google account (email); Cosmic opens a sign-in window for it.
3. **AI key (optional)** — paste an NVIDIA NIM API key to enable the AI agent; you can skip it and add it later in Settings.

Then add a **project card**, connect Slack / Teams / WhatsApp to it from the card's workspace, and open the platform tab. Each card has its own isolated session for every platform.

**Optional `.env`** (copy `.env.example` to `.env`): Slack OAuth client id / secret, and the admin login. Everything else can be set in the app. **Never commit `.env`.** Note: `electron-builder.yml` bundles a local `.env` into installers you build yourself, so do not share those installers.

---

## What it does

- **⚡ Dual ingestion engines** — a Direct API engine (~150 ms, no page scraping: Slack Web API, Teams IndexedDB, WhatsApp store) with an automatic Browser-DOM fallback.
- **🤖 AI agent with grounding** — answers from the 15 most recent messages, 6 personas (*Professional, Friendly & Warm, Direct & Concise, Empathetic, Technical & Detailed, Executive Summary*), and 6 auto-reply policies (*none, all, smart, task, mention/DM, draft approval*).
- **🎛️ Platform control** — per-channel `enabled` / `agentWrite` / `autoReply`, polling schedules, engine mode, live scrape history.
- **🛡️ Strict session isolation** — `persist:profile-<id>-<platform>` and `persist:card-<id>-<platform>` partitions; tokens redacted in logs.
- **📌 Pinned cards** appear in the bookmark bar; the **New Tab** page shows rotating perspectives and a search box.

### Chatting with the agents

**Xomni (parent agent)** answers your own questions and never posts by itself. To act through a platform, delegate to its child agent:

| You type in the parent chat | What happens |
|---|---|
| `@slack #channel /send : your text` | the Slack agent posts exactly that text |
| `@slack #channel /ai-ans [professional] : a request` | the agent writes the answer from its own knowledge and **posts** it |
| `@slack #channel /ask : a question` | the agent answers **in chat only** (nothing is posted) |
| anything without `@slack`, `@teams` or `@whatsapp` | answered by the parent only |

The result (with the answer text) comes back into the parent chat and the whole exchange is saved in both chats.

**Inside a channel (child agent chat)**: plain text is posted to that channel; `/ai-ans : request`, `/ask : question`, `/scrape`, `/help` are commands.

---

## Develop and verify

```bash
npm run typecheck        # TypeScript (main + renderer)
npm test                 # all tests (Vitest)
npm run verify           # typecheck + tests
npm run verify:boundary  # repository boundary rules
```
Architecture guards run inside the test suite: no source file over 300 lines (existing large files may not grow) and import-direction rules (`tests/architecture/`).

## Documentation

1. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — process model, isolation, platform suites.
2. [docs/COSMIC_SYSTEM_SPECIFICATION.md](docs/COSMIC_SYSTEM_SPECIFICATION.md) — engines, RAG pipeline, slash commands.
3. [docs/PERMISSIONS_AND_HIERARCHY.md](docs/PERMISSIONS_AND_HIERARCHY.md) — accounts, permission flags, policies, personas.
4. [docs/CONTROLLER_PAGE_GUIDE.md](docs/CONTROLLER_PAGE_GUIDE.md) — the platform control modal.
5. [GLOSSARY.md](GLOSSARY.md) — shared vocabulary.
6. [FINAL_COSMIC_DUAL_REPO_STABILIZATION_POLICY.md](FINAL_COSMIC_DUAL_REPO_STABILIZATION_POLICY.md) — stabilization policy.

## Project layout

```
Cosmic-Browser/
├── docs/                    # specifications
├── scripts/                 # clean-env.mjs (cross-platform launcher), boundary check, mac helpers
├── src/
│   ├── main/                # Electron main process: dashboard (sync, chat, agents), platforms, profiles
│   ├── preload/             # context-isolated IPC bridge (window.api)
│   ├── renderer/            # React UI
│   └── shared/
│       ├── contracts/       # per-feature types: dashboard, profiles, ipc, app, logs, storage (see each AGENTS.md)
│       └── *.ts             # thin re-export barrels keeping the old import paths
├── tests/                   # unit, ui, architecture guards, characterization tests
├── electron-builder.yml     # packaging (Linux AppImage/deb, macOS dmg/zip, Windows NSIS)
└── run.sh                   # Linux helper (dev | unpack | pack | appimage)
```
