# Changelog

All notable changes, new features, and bug fixes for **AZMEUS** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### ✨ Added (New Features)
- *(Add new features here as they are implemented)*

### 🐛 Fixed (Bug Fixes)
- **Cloud Saves Cross-Device & Auto-Sync Hardening (`server.js`, `js/core/app-core.js`)**:
  - Hoisted `syncGameWithAccount`, `createLocalSaveZip`, `resolveCloudSyncTarget`, `collectLiveSaveFiles`, and `computeFilesTreeHash` to top-level scope so Companion background auto-sync (`companionSyncGameSave`) no longer fails with `ReferenceError`.
  - Fixed Tauri session monitor (`startRunningSessionsMonitor`) so Node `/api/library/running-status` polling no longer evicts Tauri-launched games or triggers premature `autoSyncGameSaveOnExit` mid-gameplay.
  - Added first-sync divergence conflict protection (`isFirstSyncDivergence` / `isFirstZipDivergence`) to prevent a fresh device with an initial local save from silently overwriting a newer or existing cloud save; added warning toasts on HTTP 409 conflicts in both pre-launch and exit syncs.
  - Persisted merged remote `saveMappings` to local `save_mappings.json` during `syncAccountStateWithDrive` and when recovering `portableSavePath` from `_azmeus_manifest.json` on a new device.
  - Pruned remotely deleted save files on push (Google Drive and local cloud folder) so deleted save slots do not resurrect on other PCs.
  - Improved `tokenizeWindowsPath` / `expandPortablePath` portability for OneDrive-redirected Documents folders.
  - Increased pre-launch cloud save sync timeout (`12s` -> `45s`) and added automatic startup flush of `pending_cloud_sync.json` (`flushPendingCloudSyncOnStartup`).

### 🔄 Changed / Improved
- *(Add refactors, UI/UX improvements, or dependency updates here)*

### 🗑️ Removed
- *(Add removed features or deprecated items here)*

---

## [1.0.0-alpha] - 2026-12-07

### ✨ Added
- Initial release of **AZMEUS** (Dark Gaming Vault & Multi-Source Desktop Launcher) with Tauri v2 + Node.js dual-backend architecture.
- Multi-source JSON catalog aggregation with smart canonical title deduplication.
- Native PC Recompilation Hub (RecompLauncher) integration.
- SteamGridDB artwork/metadata caching and HowLongToBeat integration.
- Local in-game achievement tracking and Steam schema integration.
- Cinematic Big Picture mode with HTML5 Gamepad API spatial navigation and on-screen keyboard.
- Dual download engine (HTTP/HTTPS direct streaming + WebTorrent P2P).
- NSIS & MSI Setup Installer bundles ensuring Microsoft Edge WebView2 (`WebView2Loader.dll`) availability.

### 📝 Documentation
- Added AZMEUS logo and updated Setup Installer download links in `README.md`.
