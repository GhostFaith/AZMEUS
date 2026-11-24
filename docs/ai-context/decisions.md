# AZMEUS — Architecture Decision Records (ADRs)

## ADR-001: Preservation of Vanilla HTML5, CSS & JavaScript
- **Status**: Accepted
- **Context**: The project was built with pure web technologies and Tauri v2. Introducing heavy frameworks like React, Vue, or TypeScript would introduce complex transpilation pipelines, bundle bloat, and fragile node_modules dependencies.
- **Decision**: Retain 100% vanilla JavaScript, CSS, and HTML5. Zero transpilers or external frontend build tools required.

---

## ADR-002: Modular CSS Architecture
- **Status**: Accepted
- **Context**: `style.css` grew into a 4,979-line monolith, making inspection expensive and edits prone to unintended cascade overrides.
- **Decision**: Split styles into domain directories (`styles/base/`, `styles/layout/`, `styles/components/`, `styles/modals/`, `styles/pages/`). Create a master manifest `styles/main.css`. Keep `style.css` as a clean forwarder (`@import "./styles/main.css";`) to ensure 100% backward compatibility for any script or WebView reference.

---

## ADR-003: Prototype-Based JavaScript Modularization
- **Status**: Accepted
- **Context**: `app.js` was an 8,180-line monolithic file containing `class GameLinkerApp`. AI coding agents consumed excessive context tokens inspecting and modifying it.
- **Decision**:
  - Decompose `app.js` into modular files under `js/` organized by responsibility (`constants/`, `utils/`, `services/`, `storage/`, `components/`, `views/`, `modals/`, `core/`).
  - Methods attach directly to `GameLinkerApp.prototype`.
  - Provide `scripts/build-js.js` to bundle `js/` into `app.js` in <50ms without external dependencies.
  - This ensures `window.app` and all HTML template event handlers (`onclick="app.someMethod()"`) continue to function with zero regressions.

---

## ADR-004: Dual Desktop Shell & Auxiliary Server Architecture
- **Status**: Accepted
- **Context**: Some tasks are best handled in Rust (process management, window chrome, low-privilege security boundaries), while others are much more mature in the Node ecosystem (WebTorrent client, complex streaming redirects, scrapers).
- **Decision**: Maintain Tauri v2 for the native desktop window and OS interactions, while `server.js` (Node.js) runs in the background on `localhost:3000` to manage media proxying, torrents, and direct download streams.

---

## ADR-005: Explicit Deduplication Rule for Remakes and Remasters
- **Status**: Accepted
- **Context**: Automatic title grouping unifies versions, DLCs, and repack releases (e.g. "Need for Speed Heat Deluxe Edition" -> "Need for Speed Heat"). However, players consider "Dead Space (2008)" and "Dead Space Remake (2023)" to be completely distinct games with separate saves, system requirements, and achievements.
- **Decision**: Titles containing "Remake" or "Remastered" are explicitly exempted from deduplication against their original base games and always retain independent catalog cards.
