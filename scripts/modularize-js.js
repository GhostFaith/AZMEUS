const fs = require('fs');
const path = require('path');

const srcFile = path.join(__dirname, '..', 'backups', 'app.js.bak');
const content = fs.readFileSync(srcFile, 'utf8');
const lines = content.split(/\r?\n/);

const methodStartRegex = /^\s{2}(async\s+)?([a-zA-Z0-9_$]+)\s*\(([\s\S]*?)\)\s*\{/;
let methods = [];
let current = null;
let braceDepth = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (!current) {
    const match = line.match(methodStartRegex);
    if (match) {
      current = {
        name: match[2],
        isAsync: !!match[1],
        startLine: i + 1,
        lines: [line]
      };
      braceDepth = (line.match(/{/g) || []).length - (line.match(/}/g) || []).length;
      if (braceDepth === 0) {
        current.endLine = i + 1;
        methods.push(current);
        current = null;
      }
    }
  } else {
    current.lines.push(line);
    braceDepth += (line.match(/{/g) || []).length - (line.match(/}/g) || []).length;
    if (braceDepth <= 0) {
      current.endLine = i + 1;
      methods.push(current);
      current = null;
    }
  }
}

const methodMap = new Map();
methods.forEach(m => methodMap.set(m.name, m));

const mapping = {
  'constants/platforms.js': {
    type: 'raw',
    content: lines.slice(0, 65).join('\n')
  },
  'constants/i18n.js': {
    type: 'raw',
    content: lines.slice(65, 372).join('\n')
  },
  'core/app-core.js': {
    type: 'core',
    constructorMethod: 'constructor',
    methods: ['init', 'initTitlebar', 'initSplashScreen', 'finishSplashScreen', 'dismissSplashScreen', 'loadData', 'processData', 'getGameById', 'bindEvents', 'initTauriListeners', 'switchView', 'launchGame', 'killGame', 'openFolder', 'startRunningSessionsMonitor', 'setLanguage', 't', 'updateBatchBar', 'processUploadedFile']
  },
  'utils/dom.js': {
    type: 'prototype',
    title: 'DOM Utilities & String Sanitization',
    methods: ['escapeHtml', 'highlightText', 'normalizeText', 'extractDomain', 'extractFileName', 'extractInfoHash', 'extractVersion', 'extractForumUrl', 'extractTags', 'copyToClipboard', 'downloadTextFile']
  },
  'utils/formatters.js': {
    type: 'prototype',
    title: 'Formatters & Time/Byte Calculators',
    methods: ['parseSizeInBytes', 'formatBytes', 'formatDate', 'formatPlaytime', 'formatEta']
  },
  'utils/titles.js': {
    type: 'prototype',
    title: 'Game Title Canonicalization & Smart Deduplication',
    methods: ['canonicalGameTitle', 'cleanGameTitle']
  },
  'services/api.js': {
    type: 'prototype',
    title: 'API Client & SteamGridDB Metadata Proxy Services',
    methods: ['testApiKey', 'syncRemoteData', 'loadCoverForElement', 'preloadCoversCache', 'setupCoverObserver']
  },
  'services/downloads.js': {
    type: 'prototype',
    title: 'Direct & Torrent Download Managers',
    methods: ['startDownload', 'startDirectDownloadPolling', 'pollDirectDownloads', 'updateDirectDownloadsViewLive', 'pauseDownload', 'resumeDownload', 'cancelDownload', 'startTorrentPolling', 'pollTorrents', 'startTorrentDownload', 'pauseTorrent', 'resumeTorrent', 'cancelTorrent', 'updateDownloadsBadge']
  },
  'storage/storage.js': {
    type: 'prototype',
    title: 'Local Storage, Settings & Library Persistence',
    methods: ['loadFavorites', 'saveFavorites', 'toggleFavorite', 'updateFavoritesBadge', 'loadSettings', 'saveSettings', 'loadConfig', 'saveConfig', 'resetConfig', 'loadSourcesList', 'updateSourcesUI', 'loadLibrary', 'saveInstallation', 'handleDeleteInstalled', 'getGameInLibrary', 'isGameInstalled', 'autoAddToLibrary', 'exportBackup', 'importBackup']
  },
  'components/toast.js': {
    type: 'prototype',
    title: 'Toast Notifications & UI Status Messages',
    methods: ['showToast', 'showStatus']
  },
  'components/gamepad.js': {
    type: 'prototype',
    title: 'Gamepad Controller & Spatial Navigation Engine',
    methods: ['initGamepadNavigation', 'startGamepadLoop', 'setGamepadFocus']
  },
  'views/home-view.js': {
    type: 'prototype',
    title: 'Home View & Curated Recommendation Shelves',
    methods: ['renderHomeView', 'renderHomeCard', 'surpriseMe']
  },
  'views/catalog-view.js': {
    type: 'prototype',
    title: 'Catalog View (Grid & List Table Rendering)',
    methods: ['render', 'renderGamesList', 'renderGridView', 'renderListView', 'renderPlatformSelectors', 'updateResultsSummary', 'renderPagination', 'setPlatform', 'resetAllFilters', 'applyFiltersAndSort']
  },
  'views/library-view.js': {
    type: 'prototype',
    title: 'Library View & Installed Games Management',
    methods: ['renderLibraryView', 'attachLibraryHeaderEvents', 'updateLibraryBadge']
  },
  'views/downloads-view.js': {
    type: 'prototype',
    title: 'Downloads & Queue Management View',
    methods: ['renderDownloadsView', 'clearDownloadsSearch', 'updateDownloadsViewLive', 'updateDownloadCardDOM']
  },
  'views/bigpicture-view.js': {
    type: 'prototype',
    title: 'Big Picture Fullscreen Console Experience',
    methods: ['initBigPicture', 'openBigPicture', 'closeBigPicture', 'filterBigPictureCategory', 'renderBigPictureTrack', 'focusBigPictureGame', 'navigateBigPicture', 'launchBigPictureFocusedGame', 'openModalForBigPictureFocusedGame', 'toggleFavoriteBigPictureFocusedGame']
  },
  'modals/game-details.js': {
    type: 'prototype',
    title: 'Game Details & Versions Modal',
    methods: ['openModal', 'closeModal', 'renderModalSourcesList', 'filterModalSourcesByPlatform', 'selectModalSource', 'renderModalGameInfo', 'downloadUriFromModal', 'loadModalGameAchievements']
  },
  'modals/settings-modal.js': {
    type: 'prototype',
    title: 'Settings & Sources Configuration Modal',
    methods: ['openSettingsModal', 'closeSettingsModal', 'switchSettingsTab', 'saveSettingsFromForm', 'openSourcesModal', 'closeSourcesModal', 'renderSourcesListInModal', 'renderSourcesInSettings', 'handleAddSourceByUrl', 'handleImportJsonText', 'handleToggleSource', 'handleSyncSingleSource', 'handleDeleteSource', 'handleAddSourceFromSettings', 'handleSyncAllSources', 'renderRecommendedSources']
  },
  'modals/profiles-modal.js': {
    type: 'prototype',
    title: 'Player Profiles, Achievements & Cloud Saves Modal',
    methods: ['initProfilesEngine', 'openProfilesModal', 'updateProfileTopbarUI', 'refreshAuthUI', 'switchAuthAccount', 'refreshCloudUI', 'renderAchievementsList', 'playAchievementChime', 'triggerAchievement', 'refreshSavesList']
  },
  'modals/scan-games.js': {
    type: 'prototype',
    title: 'PC Installed Games Scanner Modal',
    methods: ['openScanModal', 'renderScannedGamesList', 'updateScanImportButtonState', 'importSelectedScannedGames']
  },
  'modals/recomp-modal.js': {
    type: 'prototype',
    title: 'Recompilation Setup & ROM Picker Modal',
    methods: ['openRecompSetupModal', 'trackRecompProgress', 'closeRecompSetupModal']
  },
  'modals/local-game-modal.js': {
    type: 'prototype',
    title: 'Add Local Game & File Dialogs Modal',
    methods: ['openAddGameModal', 'closeAddGameModal', 'handleSaveGameForm', 'pickFile', 'pickFolder']
  }
};

const jsDir = path.join(__dirname, '..', 'js');

function formatMethodAsPrototype(m) {
  const firstLine = m.lines[0];
  const body = m.lines.slice(1).join('\n');
  const match = firstLine.match(/^\s{2}(async\s+)?([a-zA-Z0-9_$]+)\s*\(([\s\S]*?)\)\s*\{/);
  if (!match) return m.lines.join('\n');
  const isAsync = !!match[1];
  const name = match[2];
  const args = match[3];
  return `GameLinkerApp.prototype.${name} = ${isAsync ? 'async ' : ''}function(${args}) {\n${body}\n`;
}

for (const [relPath, conf] of Object.entries(mapping)) {
  const targetPath = path.join(jsDir, relPath);
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });

  if (conf.type === 'raw') {
    fs.writeFileSync(targetPath, conf.content.trim() + '\n', 'utf8');
    console.log(`[Created] js/${relPath}`);
  } else if (conf.type === 'core') {
    const ctor = methodMap.get('constructor');
    let out = `/**\n * AZMEUS - Application Core Shell\n */\n\n`;
    out += `class GameLinkerApp {\n`;
    out += ctor.lines.join('\n') + '\n';
    out += `}\n\n`;

    for (const mName of conf.methods) {
      const m = methodMap.get(mName);
      if (m) {
        out += formatMethodAsPrototype(m) + '\n';
      } else {
        console.warn(`[Core Warning] Method ${mName} not found`);
      }
    }
    fs.writeFileSync(targetPath, out.trim() + '\n', 'utf8');
    console.log(`[Created] js/${relPath}`);
  } else if (conf.type === 'prototype') {
    let out = `/**\n * AZMEUS - ${conf.title}\n */\n\n`;
    for (const mName of conf.methods) {
      const m = methodMap.get(mName);
      if (m) {
        out += formatMethodAsPrototype(m) + '\n';
      } else {
        console.warn(`[Prototype Warning] Method ${mName} not found in ${relPath}`);
      }
    }
    fs.writeFileSync(targetPath, out.trim() + '\n', 'utf8');
    console.log(`[Created] js/${relPath}`);
  }
}

console.log('Modularization completed successfully.');
