<p align="center">
  <img src="src-tauri/icons/128x128.png" width="128" alt="AZMEUS Logo" />
</p>

# 🎮 AZMEUS — Dark Gaming Vault & Multi-Source Desktop Launcher

[![License: Non-Commercial](https://img.shields.io/badge/License-Non--Commercial-red.svg)](LICENSE)
[![Tauri v2](https://img.shields.io/badge/Tauri-v2-cyan.svg)](https://v2.tauri.app/)
[![JavaScript](https://img.shields.io/badge/Vanilla-JS-yellow.svg)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Privacy First](https://img.shields.io/badge/Privacy-100%25%20Local-green.svg)](#-privacy--local-first)

**AZMEUS** is a modern, high-performance, dark-themed (Pure Dark OLED `#000000`) desktop gaming launcher, vault, and library manager built with [Tauri v2](https://v2.tauri.app/) (Rust) and zero-framework Vanilla HTML5/CSS3/JavaScript.

Designed as a **neutral client architecture** (following the Stremio / Hydra / Kodi open-client model), AZMEUS is clean by default with **zero bundled copyrighted game files or unauthorized repositories**. It empowers users to organize their personal gaming libraries, install official open-source native PC recompilations (via RecompLauncher Hub), and optionally connect user-provided external JSON metadata catalogs.

---

## ✨ Features

### 📡 Neutral Multi-Source JSON Catalogs
- Operates strictly as a client-side reader for user-added JSON catalogs.
- Ships 100% clean by default (`sources.json: []`) without pre-loaded third-party repositories.
- Fast local caching, instant search, and smart canonical title deduplication.

### ⚙️ Native PC Recompilation Hub
- Seamless integration with community open-source static recompilation projects (such as Zelda 64 Recomp, Star Wars Episode I Racer, Majora's Mask).
- Clean-room setup wizard: games run natively at 60/120+ FPS with ultrawide support using assets extracted directly from the user's legally dumped game ROM or disc image.

### 🖼️ SteamGridDB & Metadata Integration
- Automatic high-resolution poster artwork, banners, and logos via SteamGridDB API proxy.
- HowLongToBeat completion times and gameplay statistics.
- Instantaneous client-side memory caching and offline fallback.

### 🏆 In-Game Achievement Tracking
- Local real-time monitoring of in-game player achievements across supported PC emulators and local setups.
- Steam achievements schema integration with high-resolution trophy icons, level progression, and Web Audio chimes.

### 📺 Cinematic Big Picture Mode
- Console-grade 10-foot fullscreen UI (`F11` or Topbar toggle) with full D-Pad spatial navigation.
- Native controller support (Xbox, PlayStation DualSense, Nintendo Switch Pro Controller) via HTML5 Gamepad API.
- Integrated on-screen virtual keyboard (OSK) for couch search.

### ⚡ Dual Download Engine
- Built-in HTTP/HTTPS direct streaming downloader with redirect resolution, pause, resume, and disk integrity validation.
- Embedded WebTorrent P2P engine with piece-by-piece verification for open-source distributions and homebrew.

### 🔒 Privacy & Local-First Architecture
- 100% offline-capable, local-first architecture.
- Zero analytics, zero tracking, and zero telemetry collection.
- Encrypted local configuration and optional cloud save backup to user's personal Google Drive or OneDrive.

---

## 📥 Download & Installation (Windows)

Download the latest **Setup Installer** from the [GitHub Releases](https://github.com/GhostFaith/AZMEUS/releases/latest) page.

> [!NOTE]
> Always use the **Setup Installer** (e.g., `AZMEUS_x.x.x_x64-setup.exe`) rather than a standalone `.exe`, as the installer bundles/ensures the required **Microsoft Edge WebView2** runtime (`WebView2Loader.dll`) needed for AZMEUS to launch.

---

## 🚀 Getting Started (From Source)

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [Rust & Cargo](https://rustup.rs/) (for Tauri desktop compilation)

### Development & Running on a New Machine
1. Install Node.js dependencies:
   ```cmd
   npm install
   ```
2. Build the frontend bundle & start the auxiliary backend:
   ```cmd
   npm run build
   node server.js
   ```
   Open `http://localhost:3000` in your web browser, or run `start-desktop.bat`.

3. Compile and run the native desktop version (Windows):
   ```cmd
   build-tauri.bat
   ```
   The optimized desktop binary and setup installers are generated in `src-tauri/target/release/bundle/` (NSIS/MSI).

---

## ⚖️ Legal Disclaimer & Safe Harbor Compliance

> [!IMPORTANT]
> **AZMEUS is a neutral desktop client and local library manager.**

1. **Non-Hosting & Client-Only Nature**: AZMEUS does not host, store, cache, upload, scrape, or distribute any copyrighted video game files, ROMs, ISOs, cracks, or unauthorized intellectual property. The application is distributed clean with zero pre-configured infringing content.
2. **User Responsibility**: Users are solely and exclusively responsible for the legality of any content, local files, or external JSON repositories they choose to connect or download through the software.
3. **Nominative Fair Use**: All product names, logos, video game titles, and trademarks referenced within this project are the property of their respective trademark holders. Their use is strictly for identification, nominative reference, and editorial compatibility categorization under Fair Use principles.
4. **Anti-Circumvention (DMCA § 1201)**: AZMEUS does not decrypt, crack, reverse-engineer, or circumvent any Technological Protection Measures (TPM) or Digital Rights Management (DRM) mechanisms.
5. **Safe Harbor & DMCA Policy**: For complete legal details, compliance notices, and DMCA contact procedures, please consult [`LEGAL.md`](LEGAL.md).

---

## 📄 License

This project is licensed under the **AZMEUS Source-Available Non-Commercial License** — see the [`LICENSE`](LICENSE) file for details. Commercial use, resale, and unauthorized use of the AZMEUS name or branding are prohibited.
