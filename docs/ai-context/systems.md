# AZMEUS — Core Systems Specification

## 1. Catalog Aggregation & Smart Deduplication

### 1.1 Source Ingestion
`server.js` maintains 17 community sources (`sources_data/*.json`), totaling ~116,000 game records. On server boot or manual sync, `regenerateCombinedData()` iterates through all enabled sources, merges records into memory, and exports `rt_ps.json` and `data.js`.

### 1.2 Title Normalization & Deduplication Algorithm
Implemented in `js/utils/titles.js` via `canonicalGameTitle(rawTitle)`:
- Strips archive and image extensions (`.iso`, `.bin`, `.rar`, `.7z`, `.pkg`, etc.).
- Strips bracketed scene tags (`[FitGirl Repack]`, `[v1.0]`, etc.).
- Strips edition designations to unify to the base card (*Deluxe Edition, Ultimate Edition, Gold Edition, Game of the Year, GOTY, Complete Collection*).
- Strips patch, build, and version strings (*v1.07, build 452, update 3*).
- Strips language and repack metadata (*Multi12, PT-BR, DODI, ElAmigos*).
- **MANDATORY EXCEPTION**: Explicitly preserves `Remake` and `Remastered` keywords so that remake/remastered versions remain independent game cards.

### 1.3 Grouped Modal Presentation
When opening a game card with multiple versions/sources:
- Sources are grouped by platform header (`.modal-platform-group-header`).
- Within each platform group, sources are strictly sorted from newest version to oldest version using numeric semantic version comparisons, upload timestamps, and file sizes.

---

## 2. In-Launcher Download Engine

### 2.1 Direct Downloads (HTTP/HTTPS Streaming)
- **Backend**: Implemented in `server.js` under `/api/download/*`.
- **Pipeline**:
  1. Frontend issues `POST /api/download/start`.
  2. `startDirectDownloadServer(task)` initiates an HTTP/HTTPS `GET` request with browser-like headers.
  3. Handles up to 8 redirect hops (HTTP 301, 302, 303, 307, 308).
  4. Parses `Content-Disposition` headers to extract the legitimate server-side file name.
  5. Resolves the total size from `Content-Length` or `Content-Range`; if both are absent, a `HEAD` probe is issued asynchronously (also used by the Rust engine).
  6. Streams chunks to a `.part` write stream with backpressure handling; progress/speed/ETA update every ~250 ms.
  7. **False 100% protection**: completion is only declared when `downloaded_bytes === total_bytes` (when known) and the on-disk `.part` size matches; `aborted`, `close` before `end`, HTTP truncation and disk errors produce `error`, never `completed`.
  8. **Unknown size**: no fabricated percentage — the UI receives `total_bytes = 0` and renders an indeterminate progress bar until completion.
  9. **Pause/Resume**: pause aborts the socket after flushing pending chunks; resume issues a `Range: bytes=<size>-` request against the `.part` file (falls back to a full restart if the server ignores Range). Failed transfers auto-retry up to 3 times with Range.
  10. **Cancel**: bumps the request epoch (invalidates stale handlers), removes `.part` and the final file.
- **Frontend**: `js/services/downloads.js` (polling/controls), `js/views/downloads-view.js` (cards), `js/core/app-core.js` (Tauri events). A full re-render occurs only when a task changes state; otherwise the card is updated in place.
- **Rust twin**: `src-tauri/src/lib.rs` (`start_download` / `pause_download` / `resume_download` / `cancel_download`) implements the same invariants, using a `Condvar` for pause and emitting a final progress event before `download://completed`.

### 2.2 Torrent Engine (WebTorrent)
- **Backend**: Implemented in `server.js` under `/api/torrent/*`.
- **False 100% Protection**:
  - WebTorrent's `'done'` event can fire prematurely if metadata has not yet arrived or file arrays are zero-length.
  - The completion guard strictly enforces:
    ```javascript
    if (torrent.length > 0 && (torrent.downloaded >= torrent.length || torrent.progress >= 0.999)) {
      task.status = 'completed';
    }
    ```
  - Bi-directional task indexing (`infoHash` and `taskId`) ensures active tasks are never dropped before metadata arrives.

---

## 3. Gamepad Navigation & Big Picture Mode

### 3.1 Gamepad Polling Engine
Implemented in `js/components/gamepad.js`:
- Subscribes to `gamepadconnected` and `gamepaddisconnected` window events.
- Runs a 60 FPS requestAnimationFrame polling loop reading `navigator.getGamepads()`.
- Supports dual mode:
  1. **Desktop Mode**: Spatial D-Pad navigation through `.game-card` and UI buttons.
  2. **Big Picture Mode**: Smooth carousel translation, D-Pad left/right game switching, A to launch, B to exit, X to favorite, Y for details, LB/RB to switch category tabs.

### 3.2 Visual Focus Styling
When navigating with a controller, selected cards receive high-visibility styling:
- 3px solid `#00f0ff` border.
- Multi-layer cyan glow (`box-shadow: 0 0 0 3px rgba(0, 240, 255, 0.5), 0 0 45px rgba(0, 240, 255, 0.8)`).
- 3D perspective elevation (`transform: scale(1.18) translateY(-10px)`).

### 3.3 Cinematic Big Picture Transition
Entry into Big Picture uses an easing keyframe animation (`@keyframes bp-enter`) that scales the viewport from 1.08x to 1.0x with a smooth 14px blur fade, mimicking console operating systems (Steam Deck / PlayStation 5).

---

## 4. Process Execution & Session Tracking

### 4.1 Launch Pipeline
Implemented in `src-tauri/src/lib.rs` (`launch_game`):
1. Resolves executable path and validates existence.
2. Configures working directory (defaults to binary parent folder).
3. On Windows, sets `CREATE_NO_WINDOW` or detached creation flags as needed.
4. Spawns child process and records PID, start timestamp, and session ID in `AppState.sessions`.
5. Updates `Installation.last_played_at` and starts playtime tracking.

### 4.2 Process Termination
`kill_game(session_id)` uses `taskkill /PID <pid> /F /T` on Windows to cleanly terminate the entire child process tree (including sub-launchers, anti-cheats, and wrapper scripts).

---

## 5. Real In-Game Achievement Tracking (Steam & Emulators)

### 5.1 Architecture & Hydra Inspiration
AZMEUS connects directly to real in-game achievement schemas and inspects local emulator save files, eliminating dummy achievements:
1. **Steam AppID Resolution**:
   - Inspects game directories and parent folders for `steam_appid.txt`, `steam_settings/steam_appid.txt`, `steam_settings/settings/app_id.txt`, or ini files (`steam_api.ini`, `steam_emu.ini`, `flt.ini`).
   - Caches resolved AppIDs in `steam_appids_cache.json`.
   - Queries Steam Store Search API (`https://store.steampowered.com/api/storesearch/`) as fallback.
2. **Real Steam Achievement Schemas**:
   - Queries Steam achievement schemas via Hydra API (`https://hydra-api-us-east-1.losbroxas.org/games/steam/<appId>/achievements`) or local `<gameDir>/steam_settings/achievements.json`.
   - Caches schemas locally in `achievements_cache/<appId>.json` for zero-latency offline loading.
   - Preserves API names, display names, requirement descriptions, official CDN full-color and grayscale icons, points/XP, global unlock percentages, and secret/hidden flags.
3. **Multi-Emulator Local Save Scanner**:
   - Automatically monitors and parses achievement files generated by all major Steam emulators:
     - **RUNE**: `C:\Users\Public\Documents\Steam\RUNE\<appId>\achievements.ini` & `%APPDATA%\Steam\RUNE\<appId>\achievements.ini`
     - **OnlineFix**: `C:\Users\Public\Documents\OnlineFix\<appId>\Stats\Achievements.ini` & `...\<appId>\Achievements.ini`
     - **Goldberg & GSE Saves**: `%APPDATA%\Goldberg SteamEmu Saves\<appId>\achievements.json` & `%APPDATA%\GSE Saves\<appId>\achievements.json`
     - **CODEX**: `C:\Users\Public\Documents\Steam\CODEX\<appId>\achievements.ini` & `%APPDATA%\Steam\CODEX\<appId>\achievements.ini`
     - **FLT (FairLight)**: `%APPDATA%\FLT\<appId>\achievements.ini` & `%PROGRAMDATA%\Steam\RLD!\<appId>\achievements.ini`
     - **Local Game Directory**: `<gameDir>\steam_settings\achievements.json`, `achievements.ini`
   - Parses both INI sections (`Achieved=1`, `UnlockTime=...`, `timestamp=...`) and JSON maps (`earned: true`, `earned_time: ...`).
4. **Live In-Game Monitoring & Unlocks**:
   - During active game sessions, `startAchievementMonitor(inst)` polls `/api/game-achievements/check-recent` every 7 seconds.
   - On new unlocks, plays Web Audio API chime (`playAchievementChime()`), pops up cyber toast with icon and XP, and increments active player profile XP and level.
   - A final synchronization scan executes automatically upon game process exit (`stopAchievementMonitor()`).
5. **UI & User Presentation**:
   - **Game Details**: Progress bar, unlocked percentage, filters ("Todas", "Desbloqueadas", "Bloqueadas"), search input, official Steam artwork, unlock timestamp, and click-to-reveal secret achievements.
   - **Player Profile (Central do Jogador)**: Global achievements summary, total gamer XP, horizontal game selector bar, and a manual "Verificar Conquistas Locais" button.
