# AZMEUS — Known Issues & Workarounds

## 1. MinGW `windres` Path Space Bug

### Symptom
When running `cargo build` in `src-tauri` on Windows with MinGW (`x86_64-pc-windows-gnu`), compilation fails with:
```
cc1.exe: fatal error: Antigravity\GameLinker\src-tauri\target\debug\build\...: No such file or directory
windres: preprocessing failed.
```

### Cause
The project workspace contains a space in its path: `D:\Code Antigravity\GameLinker`. GNU `windres` does not handle unescaped include path spaces properly during resource compilation.

### Workaround & Solution
Use `build-tauri.bat` or map a temporary virtual drive without spaces:
```cmd
subst X: /d 2>nul
subst X: "D:\Code Antigravity\GameLinker"
cd /d X:\src-tauri
cargo check
cd /d D:\
subst X: /d
```
`build-tauri.bat` automates this mapping seamlessly.

---

## 2. PowerShell ExecutionPolicy (`npm.ps1`)

### Symptom
Running `npm run build` directly in PowerShell may yield:
```
File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled on this system.
```

### Workaround
Execute through `cmd.exe`:
```cmd
cmd.exe /c "npm run build"
```
Or run the bundler directly:
```powershell
node scripts/build-js.js
```

---

## 3. WebTorrent Early 'Done' Trigger

### Symptom
Certain torrent magnets trigger WebTorrent's `'done'` event when added, before metadata or piece tables are received.

### Solution
In `server.js`, completion is guarded with:
```javascript
if (torrent.length > 0 && (torrent.downloaded >= torrent.length || torrent.progress >= 0.999)) {
  task.status = 'completed';
}
```
Any `'done'` event received while `torrent.length === 0` is safely ignored as premature metadata handshaking.

---

## 4. Port 3000 Conflicts

### Symptom
`EADDRINUSE: address already in use :::3000` when restarting the background Node.js server.

### Solution
Kill the stale process before restarting:
```powershell
Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
node server.js
```

---

## 5. Large Catalog DOM Overhead

### Context
`data.js` contains 116,000+ game records.

### Mitigation
- Pagination is enforced with an initial limit of 48 items per page (`this.itemsPerPage = 48`).
- An `IntersectionObserver` (`coverObserver`) lazy-loads cover images only when cards scroll into the viewport.
- Canonical keys and titles are indexed in a hash map (`Map<string, Game>`) during `processData()`, avoiding repetitive O(N) array scans during user interaction.

---

## 6. GitHub Integration Constraint

### Global Rule
This is a local desktop project. Do NOT push to GitHub, add GitHub remotes, or invoke GitHub APIs unless explicitly requested by the user.
