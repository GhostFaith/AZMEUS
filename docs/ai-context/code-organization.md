# AZMEUS — Code Organization & Developer Guide

## 1. Directory Tree

```
GameLinker/
├── styles/                          # Modular CSS (Fase 2)
│   ├── base/                        # Design tokens, reset, typography
│   │   ├── variables.css
│   │   └── reset.css
│   ├── layout/                      # Application shell & structural frames
│   │   ├── titlebar.css
│   │   ├── main-layout.css
│   │   ├── sidebar.css
│   │   └── topbar.css
│   ├── components/                  # Reusable UI widgets
│   │   ├── buttons.css
│   │   ├── badges.css
│   │   ├── inputs.css
│   │   ├── cards.css
│   │   ├── table.css
│   │   ├── empty-state.css
│   │   ├── batch-bar.css
│   │   ├── pagination.css
│   │   ├── toasts.css
│   │   └── hltb.css
│   ├── modals/                      # Dialogs and HUD overlays
│   │   ├── modal-base.css
│   │   ├── game-details.css
│   │   ├── recomp-setup.css
│   │   ├── scan-games.css
│   │   ├── settings-sources.css
│   │   ├── cloud-saves.css
│   │   └── profiles.css
│   ├── pages/                       # Page-specific styling
│   │   ├── splash.css
│   │   ├── catalog.css
│   │   ├── home.css
│   │   ├── library.css
│   │   ├── downloads.css
│   │   └── bigpicture.css
│   └── main.css                     # Primary stylesheet manifest (@import bundle)
├── js/                              # Modular JavaScript Architecture (Fase 3)
│   ├── constants/                   # Constant definitions & i18n
│   │   ├── i18n.js                  # English & Portuguese dictionaries
│   │   └── platforms.js             # Platform configs, colors & default sources
│   ├── core/                        # Core application shell & state
│   │   └── app-core.js              # GameLinkerApp class definition & lifecycle
│   ├── utils/                       # Pure utility functions
│   │   ├── dom.js                   # escapeHtml, highlight, sanitize, extractors
│   │   ├── formatters.js            # Bytes, playtime, dates, ETA formatters
│   │   └── titles.js                # canonicalGameTitle & smart deduplication
│   ├── services/                    # Networking & data pipelines
│   │   ├── api.js                   # apiFetch & SteamGridDB cover/hero/logo proxies
│   │   └── downloads.js             # Direct streaming & WebTorrent managers
│   ├── storage/                     # Local persistence handlers
│   │   └── storage.js               # localStorage, settings, installations & saves
│   ├── components/                  # Global interactive controllers
│   │   ├── toast.js                 # Toast notifications
│   │   └── gamepad.js               # Gamepad polling & spatial navigation
│   ├── views/                       # Primary view controllers
│   │   ├── home-view.js             # Curated shelves & recommendations
│   │   ├── catalog-view.js          # Grid & List table view renderer
│   │   ├── library-view.js          # User library & installation filters
│   │   ├── downloads-view.js        # Active queue & task cards
│   │   └── bigpicture-view.js       # Console Big Picture mode & carousel
│   └── modals/                      # Modal dialogue controllers
│       ├── game-details.js          # Detail view, mirrors list, download actions
│       ├── settings-modal.js        # Settings & sources management
│       ├── profiles-modal.js        # Player profile, accounts & achievements
│       ├── scan-games.js            # Local PC games detector
│       ├── recomp-modal.js          # Recompilation ROM setup
│       └── local-game-modal.js      # Add manual game & explorer pickers
├── scripts/                         # Build & maintenance scripts
│   ├── build-js.js                  # Concatenates js/ into app.js (<50ms)
│   └── modularize-js.js             # Generator script for code extraction
├── src-tauri/                       # Desktop Framework (Tauri v2 / Rust)
│   ├── src/                         # lib.rs (Tauri commands) & main.rs
│   ├── tauri.conf.json              # Window settings, devUrl & build config
│   └── Cargo.toml                   # Rust dependencies
├── sources_data/                    # Scraped catalog JSON caches (17 files)
├── docs/ai-context/                 # Permanent AI context documentation
├── app.js                           # Compiled JavaScript bundle (loaded by index.html)
├── style.css                        # CSS entry point (forwarder importing styles/main.css)
├── server.js                        # Auxiliary Node.js HTTP/API server
├── index.html                       # Single-page application shell
├── package.json                     # Node dependencies & npm scripts
├── build-tauri.bat                  # Tauri compilation script with subst X: workaround
└── AGENTS.md                        # Master AI agent instructions & quick reference
```

---

## 2. Development Workflow

### 2.1 Editing CSS
- Edit files directly inside `styles/<category>/<file>.css`.
- `styles/main.css` immediately imports all modular stylesheets.
- No build step is required for CSS changes. Reload browser or Tauri window to observe results.

### 2.2 Editing JavaScript
- **Always edit the modular files in `js/`** (e.g. `js/views/downloads-view.js` or `js/utils/titles.js`).
- After modifying any file in `js/`, compile the bundle:
  ```powershell
  node scripts/build-js.js
  ```
- This assembles `app.js` and performs an automatic syntax check (`node --check app.js`).
- Test runtime behavior with `node server.js` or through Tauri.

### 2.3 Running & Building
```powershell
# Start Node background service
node server.js

# Build JS bundle
node scripts/build-js.js

# Compile native Windows desktop binary
.\build-tauri.bat
```
