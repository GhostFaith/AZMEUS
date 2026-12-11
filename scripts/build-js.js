/**
 * AZMEUS - High-Performance Zero-Dependency Bundler
 * Compiles modular files under js/ into root app.js
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.join(__dirname, '..');
const jsDir = path.join(rootDir, 'js');
const targetFile = path.join(rootDir, 'app.js');

const buildOrder = [
  // 1. Constants
  'constants/platforms.js',
  'constants/i18n.js',

  // 2. Core Shell
  'core/app-core.js',

  // 3. Utilities
  'utils/dom.js',
  'utils/formatters.js',
  'utils/titles.js',

  // 4. Services
  'services/api.js',
  'services/downloads.js',

  // 5. Persistence & Storage
  'storage/storage.js',

  // 6. Components
  'components/toast.js',
  'components/gamepad.js',

  // 7. Views
  'views/catalog-view.js',
  'views/home-view.js',
  'views/library-view.js',
  'views/downloads-view.js',
  'views/bigpicture-view.js',

  // 8. Modals
  'modals/game-details.js',
  'modals/settings-modal.js',
  'modals/profiles-modal.js',
  'modals/scan-games.js',
  'modals/recomp-modal.js',
  'modals/local-game-modal.js'
];

let bundleContent = `/**
 * AZMEUS - Multi-Source Desktop Launcher
 * Compiled Modular Bundle (Built from js/ architecture)
 * Generated at: ${new Date().toISOString()}
 */\n\n`;

// TypeScript IPC layer: type-check, then bundle (IIFE) ahead of legacy modules
try {
  execSync('node ./node_modules/typescript/bin/tsc --noEmit -p tsconfig.json', { cwd: rootDir, stdio: 'inherit' });
  console.log('[Validation] tsc --noEmit passed.');
} catch (e) {
  console.error('[TypeScript Failed]');
  process.exit(1);
}
const esbuild = require('esbuild');
const tsBundle = esbuild.buildSync({
  entryPoints: [path.join(rootDir, 'src', 'main.ts')],
  bundle: true, format: 'iife', target: 'es2022', minify: true, write: false,
}).outputFiles[0].text;
bundleContent += `// Module: src/main.ts (TypeScript IPC bridge)\n${tsBundle}\n\n`;

for (const relPath of buildOrder) {
  const filePath = path.join(jsDir, relPath);
  if (!fs.existsSync(filePath)) {
    console.error(`[Build Error] Missing module: ${relPath}`);
    process.exit(1);
  }
  const code = fs.readFileSync(filePath, 'utf8').trim();
  bundleContent += `// ==========================================================================\n`;
  bundleContent += `// Module: js/${relPath}\n`;
  bundleContent += `// ==========================================================================\n`;
  bundleContent += code + `\n\n`;
}

// Bootstrap
bundleContent += `// ==========================================================================\n`;
bundleContent += `// Application Bootstrap\n`;
bundleContent += `// ==========================================================================\n`;
bundleContent += `document.addEventListener('DOMContentLoaded', () => {\n`;
bundleContent += `  window.app = new GameLinkerApp();\n`;
bundleContent += `});\n`;

fs.writeFileSync(targetFile, bundleContent, 'utf8');
console.log(`[Build Success] app.js compiled (${bundleContent.split('\n').length} lines)`);

try {
  execSync('node --check app.js', { cwd: rootDir, stdio: 'inherit' });
  console.log('[Validation] node --check app.js passed with 0 errors.');
} catch (e) {
  console.error('[Validation Failed]', e);
  process.exit(1);
}

// Prepare isolated frontend dist/ folder for Tauri bundling
const distDir = path.join(rootDir, 'dist');
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

for (const file of ['index.html', 'app.js', 'style.css', 'rt_ps.json']) {
  const src = path.join(rootDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(distDir, file));
  }
}
for (const dir of ['styles', 'icons']) {
  const src = path.join(rootDir, dir);
  if (fs.existsSync(src)) {
    fs.cpSync(src, path.join(distDir, dir), { recursive: true });
  }
}
console.log('[Build Success] dist/ prepared for Tauri bundle.');
