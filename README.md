# 🎮 AZMEUS — Dark Gaming Vault & Multi-Source Desktop Launcher

**AZMEUS** is a modern, high-performance, dark-themed (Pure Dark OLED `#000000`) desktop gaming launcher and multi-source vault built with Tauri v2 (Rust) and Vanilla HTML5/CSS3/JavaScript, inspired by Hydra Launcher, Recomp Launcher, and Epic Games Store.

---

## ✨ Features & Architecture

### 📡 Multi-Source JSON Catalogs
- Connects to official community sources and custom JSON repositories (Rutracker, No-Intro, Redump, PC Repacks, Recomp PC Hub, and more).
- Over **114,000+ games** indexed across consoles and PC.
- Full offline caching and background synchronization.

### 🖼️ SteamGridDB Integration & Covers
- Automatic high-resolution poster artwork retrieval via protected SteamGridDB API proxy with automatic Steam Store fallback.
- Client and server side caching for instantaneous cover rendering.

### 🕹️ Multi-Platform & Recomp PC Hub
- Platforms formatted as `Full Name (ACRONYM)` (e.g., `Nintendo Switch 2 (NS2)`, `Nintendo Switch (NS)`, `PlayStation 1 (PS1)`, `PC / Windows (PC)`, etc.) and ordered alphabetically.
- Native PC ports and recompilations support (Zelda 64, Majora's Mask, Star Wars Racer, Perfect Dark, Jak & Daxter).

### ⚡ Direct In-App Torrent & DDL Downloads
- Built-in WebTorrent client for direct torrent/magnet downloading right inside the application.
- Direct download (DDL) mirror link support.

### 🌐 Complete Internationalization (i18n)
- Native bilingual support: **English (`en-US`)** (default) and **Português (`pt-BR`)**.
- Real-time language switching without page reloads.

### 📁 Native Windows Explorer Dialogs
- Interactive folder and file selection dialogs (`OpenFileDialog` / `FolderBrowserDialog`) for executables, working directories, emulator paths, and download directories.

### 🖤 Pure Dark OLED Theme
- Deep `#000000` aesthetic with sleek cyan neon accents, smooth animations, and zero visual clutter.

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [Rust & Cargo](https://rustup.rs/) (for Tauri desktop app compilation)

### Development
1. Start the local server:
   ```bash
   node server.js
   ```
   Open `http://localhost:3000` in your browser.

2. Run the Tauri Desktop version:
   ```bash
   build-tauri.bat
   ```
   The compiled executable will be located at:
   `src-tauri/target/debug/AZMEUS.exe`

---

## 🔒 License & Privacy
Private repository for personal use. All sources and API integrations are managed locally.
