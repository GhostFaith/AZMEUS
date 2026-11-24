# AZMEUS — AI Developer & Agent Guide (AGENTS.md)

Welcome to the **AZMEUS** codebase. This document is the primary entry point and high-density technical index for AI coding agents and human contributors. Detailed deep-dive specifications are indexed in [`docs/ai-context/`](file:///d:/Code%20Antigravity/GameLinker/docs/ai-context/).

---

## 1. Project Overview
- **Name**: AZMEUS (formerly GameLinker)
- **Role**: High-performance, privacy-first, dark-themed gaming vault and multi-source desktop launcher (neutral client architecture, DMCA Safe Harbor compliant).
- **Features**: Multi-source catalog aggregation via user-added JSON repositories (Stremio/Hydra model), real-time direct & torrent downloading, smart game deduplication, in-game playtime tracking, SteamGridDB & HowLongToBeat metadata integration, native PC recompilation setup (RecompLauncher Hub), player achievements, and a cinematic fullscreen Big Picture mode with full controller support.
- **Tech Stack**: HTML5, Vanilla JavaScript, Modular CSS, Tauri v2 (Rust), and Node.js (auxiliary service).

---

## 2. Architecture
AZMEUS uses a hybrid dual-backend desktop model:
- **Frontend**: Pure HTML5/CSS/JavaScript with zero framework bloat (no React, Vue, or TypeScript).
- **Desktop Shell**: [Tauri v2](https://v2.tauri.app/) (Rust) in `src-tauri/` handling native window chrome, OS explorer dialogs, process tree management, and low-level system access.
- **Auxiliary Service**: Node.js (`server.js`) on `127.0.0.1:3000` handling catalog scraping, WebTorrent P2P streaming, HTTP/HTTPS downloads, and SteamGridDB image caching.
- *Full Architectural Diagram*: See [docs/ai-context/architecture.md](file:///d:/Code%20Antigravity/GameLinker/docs/ai-context/architecture.md).

---

## 3. Directory Structure
```
GameLinker/
├── styles/                  # Modular CSS architecture (base, layout, components, modals, pages)
├── js/                      # Modular JavaScript (constants, core, utils, services, storage, views, modals)
├── scripts/                 # Maintenance & build tools (build-js.js, modularize-js.js)
├── src-tauri/               # Tauri v2 native desktop application (Rust)
├── sources_data/            # User-added external catalog repository storage (clean by default)
├── docs/ai-context/         # Deep-dive technical specifications for AI agents
├── app.js                   # Compiled zero-dependency JavaScript bundle (loaded by index.html)
├── style.css                # CSS entry point (forwarder importing styles/main.css)
├── server.js                # Node.js HTTP & streaming backend
├── index.html               # Single-page UI shell
├── build-tauri.bat          # Desktop compilation script (with subst X: path workaround)
├── AGENTS.md                # This file (Master AI Agent Reference)
└── TASK_CONTEXT.md          # Multi-session continuity state & task tracking
```
- *Complete File Directory Map*: See [docs/ai-context/code-organization.md](file:///d:/Code%20Antigravity/GameLinker/docs/ai-context/code-organization.md).

---

## 4. Main Modules

### 4.1 Frontend Modules (`js/`)
- `constants/`: `i18n.js` (EN/PT dictionary), `platforms.js` (console palettes & configs).
- `core/`: `app-core.js` (`GameLinkerApp` class, state, DOM cache, lifecycle, event bindings).
- `utils/`: `titles.js` (canonical title deduplication), `formatters.js` (bytes/dates/ETA), `dom.js` (sanitizers).
- `services/`: `downloads.js` (direct & torrent managers), `api.js` (SteamGridDB proxying).
- `storage/`: `storage.js` (`localStorage` & `library_installations.json` sync).
- `components/`: `gamepad.js` (spatial gamepad navigation), `toast.js` (toasts).
- `views/`: `home-view.js`, `catalog-view.js`, `library-view.js`, `downloads-view.js`, `bigpicture-view.js`.
- `modals/`: `game-details.js`, `settings-modal.js`, `profiles-modal.js`, `scan-games.js`, `recomp-modal.js`.

### 4.2 Stylesheet Modules (`styles/`)
- `base/`: `variables.css` (design tokens, OLED colors), `reset.css`.
- `layout/`: `titlebar.css`, `sidebar.css`, `topbar.css`, `main-layout.css`.
- `components/`: `buttons.css`, `cards.css`, `badges.css`, `table.css`, `inputs.css`, `toasts.css`, etc.
- `modals/`: `modal-base.css`, `game-details.css`, `settings-sources.css`, `profiles.css`, etc.
- `pages/`: `splash.css`, `catalog.css`, `home.css`, `library.css`, `downloads.css`, `bigpicture.css`.
- `main.css`: Manifest bundle importing all modular stylesheets in dependency order.

---

## 5. Data & Persistence
- **Local JSON Documents**:
  - `library_installations.json`: User installed games, paths, and playtimes.
  - `sources.json`: Active/disabled repository configurations.
  - `covers_cache.json`, `heroes_cache.json`, `logos_cache.json`: SteamGridDB metadata.
- **Browser Storage**: `localStorage` (`azmeus_lang`, `azmeus_viewmode`, `gamelinker_favorites`, `azmeus_settings`).
- *Data Schemas & Invariants*: See [docs/ai-context/database.md](file:///d:/Code%20Antigravity/GameLinker/docs/ai-context/database.md).

---

## 6. Core Systems
1. **Catalog Aggregation & Smart Deduplication**: Normalizes titles to unify editions/DLCs/repacks into one card while **strictly preserving Remake and Remastered versions as separate cards**.
2. **In-Launcher Downloads**: Full HTTP/HTTPS streaming with redirect follow, real-time bandwidth calculation, ETA, and WebTorrent P2P download with false-100% protection.
3. **Big Picture & Gamepad Engine**: Fullscreen console UI with cinematic transitions, 3px cyan focus border with glow, and 60 FPS D-Pad spatial navigation.
4. *System Deep-Dives*: See [docs/ai-context/systems.md](file:///d:/Code%20Antigravity/GameLinker/docs/ai-context/systems.md).

---

## 7. Development Rules
1. **Zero Framework Additions**: Never introduce React, Vue, Svelte, TypeScript, or Webpack.
2. **Always Edit Modular Sources**:
   - Edit CSS in `styles/<domain>/<file>.css`.
   - Edit JavaScript in `js/<domain>/<file>.js`.
3. **Always Run the Bundler**: After modifying any file in `js/`, execute:
   ```powershell
   node scripts/build-js.js
   ```
4. **Preserve Backward Compatibility**: Ensure `window.app` remains available globally for template `onclick` event handlers.
5. **No GitHub Calls Without Consent**: Do not push or configure GitHub remotes for this local repository.

---

## 8. Critical Constraints
- **Windows File Path Space Bug**: The repository path `D:\Code Antigravity\GameLinker` contains a space. MinGW `windres` will fail unless built via `build-tauri.bat` or a `subst X:` virtual drive.
- **PowerShell Script Blocking**: Use `cmd.exe /c "npm run build"` or run Node directly (`node scripts/build-js.js`) if `npm.ps1` is blocked by ExecutionPolicy.

---

## 9. Development Workflow
```powershell
# 1. Start backend server
node server.js

# 2. Edit modular files under js/ or styles/
# ... make changes ...

# 3. Compile JS bundle
node scripts/build-js.js

# 4. Verify syntax
node --check server.js
node --check app.js

# 5. Build Desktop Binary
.\build-tauri.bat
```

---

## 10. Known Issues
See [docs/ai-context/known-issues.md](file:///d:/Code%20Antigravity/GameLinker/docs/ai-context/known-issues.md) for full troubleshooting steps regarding MinGW `windres`, WebTorrent metadata race conditions, and port 3000 socket reuse.

---

## 11. Instructions for Future AI Agents & Token Optimization Protocol
- **Strict Token Efficiency Policy**:
  1. **Start with `TASK_CONTEXT.md`**: Always check `TASK_CONTEXT.md` first to understand current progress and active state before reading any code.
  2. **Never Read Bundles**: Never read `app.js` (8,500+ lines) or `style.css` (forwarder). Always inspect the targeted modular files in `js/<domain>/<file>.js` or `styles/<domain>/<file>.css`.
  3. **Targeted Reading**: Always use precise line bounds (`StartLine` and `EndLine`) or ripgrep/regex searches instead of dumping whole files into context.
  4. **Continuous Context Updates**: At the end of every significant change, bug fix, or session, immediately update `TASK_CONTEXT.md` (and `AGENTS.md` / `docs/ai-context/` if architecture/schemas evolved) so future agents never waste tokens re-discovering the codebase state.
  5. **Clean & Concise Responses**: Keep communication dense, technical, and free of fluff to save output and context tokens.
