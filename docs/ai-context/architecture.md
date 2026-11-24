# AZMEUS — System Architecture & Inter-Process Communication

## 1. High-Level Architecture Overview

AZMEUS is a dark-themed gaming vault and multi-source launcher designed for desktop performance, privacy, and low resource overhead. It uses a hybrid desktop architecture:

```
+-------------------------------------------------------------------------+
|                              FRONTEND                                   |
|   HTML5 + Modular CSS (styles/) + Pure Vanilla JavaScript (js/)         |
|   - Dynamic Views: Home, Catalog, Library, Downloads, Big Picture      |
|   - DOM Controllers & Spatial Gamepad Navigation Engine                |
+------------------------------------+------------------------------------+
                                     |
                 +-------------------+-------------------+
                 |                                       |
          Tauri IPC Invoke                        HTTP REST / SSE
      (window.__TAURI__.core)                  (http://localhost:3000)
                 |                                       |
                 v                                       v
+------------------------------------+ +----------------------------------+
|          DESKTOP SHELL             | |       AUXILIARY SERVER           |
|        Tauri v2 (Rust)             | |       Node.js (server.js)        |
|  - Window Controls (Borderless)    | |  - 17-Source Scraper Aggregator  |
|  - Native Process Launcher & Tree  | |  - HTTP/HTTPS Streaming Engine   |
|  - Native File/Folder Dialogs      | |  - WebTorrent P2P Client         |
|  - Local Game Scanners (Registry)  | |  - SteamGridDB Media Proxy Cache |
|  - High-privilege FS Operations    | |  - HowLongToBeat Integration     |
+------------------------------------+ +----------------------------------+
                 |                                       |
                 +-------------------+-------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|                            PERSISTENCE                                  |
|  - JSON Data Stores: library_installations.json, sources.json, profiles |
|  - Media Caches: covers_cache.json, heroes_cache.json, logos_cache.json |
|  - Browser Storage: localStorage (favorites, settings, viewmode)       |
+-------------------------------------------------------------------------+
```

---

## 2. Layers & Responsibilities

### Layer 1: Frontend
- **Technology**: HTML5, Vanilla JavaScript (ES2022+), Modular CSS.
- **Rules**: Strictly NO external frontend frameworks (no React, Vue, Angular, or TypeScript).
- **Organization**:
  - `styles/`: Modular design tokens, components, layouts, and page styles.
  - `js/`: Modular prototypes attached to `GameLinkerApp.prototype`.
  - `app.js`: High-performance monolithic bundle assembled by `scripts/build-js.js` for zero-CORS runtime loading.
  - `window.app`: Singleton instance exposed globally to support template event handlers (`onclick="app.someMethod()"`).

### Layer 2: Desktop Framework (Tauri v2)
- **Crate**: `azmeus` located in `src-tauri/`.
- **Role**: Native Windows desktop wrapper, window lifecycle management, borderless drag regions, native explorer dialogs, process tracking with `taskkill` supervision, and low-latency process invocation.
- **Tauri Commands**: Defined in `src-tauri/src/lib.rs` and bound via `tauri::generate_handler!`:
  - `app_minimize`, `app_toggle_maximize`, `app_close`, `app_is_maximized`
  - `pick_file`, `pick_directory`
  - `get_library`, `save_installation`, `delete_installation`
  - `launch_game`, `kill_game`, `get_running_games`
  - `start_download`, `pause_download`, `resume_download`, `cancel_download`, `get_active_downloads`
  - `extract_archive`, `scan_installed_games`

### Layer 3: Auxiliary Backend Process (`server.js`)
- **Runtime**: Node.js v18+.
- **Role**: Local HTTP service listening on `127.0.0.1:3000`.
- **Capabilities**:
  - WebTorrent client manager (`webtorrent` npm package).
  - HTTP/HTTPS direct download engine with 8-hop redirect following, speed tracking, and ETA calculation.
  - Static asset serving for web mode or WebView dev server.
  - Multi-source scraper pipeline that reads 17 JSON repositories and produces the unified `rt_ps.json` / `data.js`.
  - SteamGridDB and HowLongToBeat API proxying and disk caching.

---

## 3. Inter-Process Communication (IPC) Strategy

The application gracefully handles both pure desktop mode (inside Tauri) and browser/server mode:

1. **Dual Detection**:
   ```javascript
   const isTauri = typeof window !== 'undefined' && Boolean(window.__TAURI__ && window.__TAURI__.core);
   ```

2. **Command Delegation Pattern**:
   - When running in Tauri, filesystem-intensive operations (such as opening Windows explorer or launching game `.exe` binaries) invoke native Rust commands via `window.__TAURI__.core.invoke('command_name', args)`.
   - Network streaming, WebTorrent seeding, SteamGridDB image caching, and catalog aggregation always route through `server.js` via `apiFetch('/api/...')`.

3. **Lifecycle Management**:
   - `src-tauri/src/lib.rs` includes an `ensure_backend_server()` function on boot. If port 3000 is not responding, Tauri automatically spawns `node server.js` in a detached, hidden process and stores its PID.
   - When the user closes the window, `terminate_spawned_backend()` issues a tree kill to terminate the Node process cleanly.
