/**
 * AZMEUS - Application Core Shell
 */

class GameLinkerApp {
  constructor() {
    this.allGames = [];
    this.filteredGames = [];
    this.sources = [];
    this.platformCounts = {};
    this.selectedGames = new Set();
    this.favorites = new Set(this.loadFavorites());
    this.clientCoverCache = new Map();
    this.clientHeroCache = new Map();
    this.clientLogoCache = new Map();
    this.coverObserver = null;

    // Estado da interface
    this.currentPage = 1;
    this.itemsPerPage = 48;
    this.currentSource = 'all';
    this.currentPlatform = 'all';
    this.currentType = 'all';
    this.currentSort = 'popularity-desc';
    this.currentGenre = 'all';
    this.minYear = 1980;
    this.maxYear = 2026;
    this.yearMin = 1980;
    this.yearMax = 2026;
    try { localStorage.removeItem('gamelinker_lang'); } catch {}
    this.currentLang = localStorage.getItem('azmeus_lang') || 'en-US';
    this.searchQuery = '';
    this.viewMode = localStorage.getItem('azmeus_viewmode') || 'grid';
    this.showOnlyFavorites = false;
    this.torrentTasks = [];
    this.torrentPollTimer = null;
    this.libraryFilter = 'all';
    this.librarySearch = '';
    this.downloadsSearchQuery = '';

    // Cache de elementos do DOM
    this.dom = {
      container: document.getElementById('games-container'),
      searchInput: document.getElementById('search-input'),
      btnClearSearch: document.getElementById('btn-clear-search'),
      btnResetFilters: document.getElementById('btn-reset-filters'),
      platformPills: document.getElementById('platform-pills'),
      sourceSelect: document.getElementById('source-select'),
      platformSelect: document.getElementById('platform-select'),
      typeSelect: document.getElementById('type-select'),
      genreSelect: document.getElementById('genre-select'),
      sortSelect: document.getElementById('sort-select'),
      itemsPerPageSelect: document.getElementById('items-per-page'),
      resultsSummary: document.getElementById('results-summary'),
      totalCountBadge: document.getElementById('total-games-count'),
      sourcesBadge: document.getElementById('sources-badge'),
      favoritesBadge: document.getElementById('favorites-badge'),
      navBtnHome: document.getElementById('nav-btn-home'),
      navBtnCatalog: document.getElementById('nav-btn-catalog'),
      navBtnLibrary: document.getElementById('nav-btn-library'),
      libraryBadge: document.getElementById('library-badge'),
      btnManageSources: document.getElementById('btn-manage-sources'),
      btnSettings: document.getElementById('btn-settings'),
      btnFavorites: document.getElementById('btn-favorites'),
      btnSync: document.getElementById('btn-sync'),
      btnViewGrid: document.getElementById('btn-view-grid'),
      btnViewList: document.getElementById('btn-view-list'),
      viewToggle: document.querySelector('.view-toggle'),
      paginationContainer: document.getElementById('pagination-container'),
      statusBar: document.getElementById('status-bar'),
      statusMessage: document.getElementById('status-message'),
      btnCloseStatus: document.getElementById('btn-close-status'),
      batchBar: document.getElementById('batch-actions-bar'),
      batchCount: document.getElementById('batch-count'),
      btnBatchCopy: document.getElementById('btn-batch-copy'),
      btnBatchExport: document.getElementById('btn-batch-export'),
      btnBatchClear: document.getElementById('btn-batch-clear'),
      toastContainer: document.getElementById('toast-container'),
      // Modal de Detalhes
      modal: document.getElementById('game-modal'),
      modalTitle: document.getElementById('modal-title'),
      modalPlatformBadge: document.getElementById('modal-platform-badge'),
      modalSourceBadge: document.getElementById('modal-source-badge'),
      modalCoverBanner: document.getElementById('modal-cover-banner'),
      modalCoverImg: document.getElementById('modal-cover-img'),
      modalCoverPlaceholder: document.getElementById('modal-cover-placeholder'),
      modalHeroLogoContainer: document.getElementById('modal-hero-logo-container'),
      modalHeroLogoImg: document.getElementById('modal-hero-logo-img'),
      modalHeroTitleText: document.getElementById('modal-hero-title-text'),
      modalInstallDirInput: document.getElementById('modal-install-dir-input'),
      btnModalChangeInstallDir: document.getElementById('btn-modal-change-install-dir'),
      modalSize: document.getElementById('modal-size'),
      modalDate: document.getElementById('modal-date'),
      modalPlatform: document.getElementById('modal-platform'),
      modalForumLink: document.getElementById('modal-forum-link'),
      modalLinksLabel: document.getElementById('modal-links-label'),
      modalLinksContainer: document.getElementById('modal-links-container'),
      modalCopyPrimaryLink: document.getElementById('modal-copy-primary-link'),
      modalHash: document.getElementById('modal-hash'),
      modalFavBtn: document.getElementById('modal-fav-btn'),
      modalDownloadLink: document.getElementById('modal-download-link'),
      modalCloseBtn: document.getElementById('modal-close-btn'),
      // Modal de Fontes
      sourcesModal: document.getElementById('sources-modal'),
      sourcesCloseBtn: document.getElementById('sources-close-btn'),
      sourcesDoneBtn: document.getElementById('sources-done-btn'),
      sourcesListContainer: document.getElementById('sources-list-container'),
      sourcesCountLabel: document.getElementById('sources-count-label'),
      recommendedSourcesGrid: document.getElementById('recommended-sources-grid'),
      newSourceUrl: document.getElementById('new-source-url'),
      newSourceName: document.getElementById('new-source-name'),
      btnAddSource: document.getElementById('btn-add-source'),
      // Abas e upload
      dropZone: document.getElementById('drop-zone'),
      fileInput: document.getElementById('file-input'),
      btnChooseFile: document.getElementById('btn-choose-file'),
      uploadStatus: document.getElementById('upload-status'),
      uploadStatusText: document.getElementById('upload-status-text'),
      pasteSourceName: document.getElementById('paste-source-name'),
      pasteJsonText: document.getElementById('paste-json-text'),
      btnPasteImport: document.getElementById('btn-paste-import'),
      // Configurações & API Key
      steamgridApiKey: document.getElementById('steamgrid-api-key'),
      btnSaveApiKey: document.getElementById('btn-save-api-key'),
      btnResetApiKey: document.getElementById('btn-reset-api-key'),
      btnTestApiKey: document.getElementById('btn-test-api-key'),
      apiKeyMasked: document.getElementById('api-key-masked'),
      apiStatusBadge: document.getElementById('api-status-badge'),
      apiTestResult: document.getElementById('api-test-result'),
      // Modal Adicionar/Editar Jogo Local (Fase 1)
      addGameModal: document.getElementById('add-game-modal'),
      addGameCloseBtn: document.getElementById('add-game-close-btn'),
      addGameCancelBtn: document.getElementById('add-game-cancel-btn'),
      addGameSubmitBtn: document.getElementById('add-game-submit-btn'),
      addGameTitle: document.getElementById('game-local-title'),
      addGamePlatform: document.getElementById('game-local-platform'),
      addGameExecutable: document.getElementById('game-local-executable'),
      addGameWorkdir: document.getElementById('game-local-workdir'),
      addGameArgs: document.getElementById('game-local-args'),
      addGameCover: document.getElementById('game-local-cover'),
      editGameId: document.getElementById('edit-game-id'),
      // Downloads & Fila (Agente 3)
      navBtnDownloads: document.getElementById('nav-btn-downloads'),
      downloadsBadge: document.getElementById('downloads-badge'),
      modalPlayGameBtn: document.getElementById('modal-play-game-btn'),
      modalAddLibraryBtn: document.getElementById('modal-add-library-btn'),
      modalStartDownloadBtn: document.getElementById('modal-start-download-btn'),
      // Configurações Gerais (Agente 5)
      navBtnSettings: document.getElementById('nav-btn-settings'),
      settingsModal: document.getElementById('settings-modal'),
      settingsCloseBtn: document.getElementById('settings-close-btn'),
      settingsSaveBtn: document.getElementById('settings-save-btn'),
      settingsTabsNav: document.getElementById('settings-tabs-nav'),
      cfgDownloadDir: document.getElementById('cfg-download-dir'),
      btnBrowseDownloadDir: document.getElementById('btn-browse-download-dir'),
      cfgCloseOnLaunch: document.getElementById('cfg-close-on-launch'),
      cfgLanguage: document.getElementById('cfg-language'),
      cfgTheme: document.getElementById('cfg-theme'),
      cfgEmuPs1: document.getElementById('cfg-emu-ps1'),
      cfgEmuPs2: document.getElementById('cfg-emu-ps2'),
      cfgEmuPs3: document.getElementById('cfg-emu-ps3'),
      cfgEmuSwitch: document.getElementById('cfg-emu-switch'),
      cfgEmuSnes: document.getElementById('cfg-emu-snes'),
      cfgSteamgridApiKey: document.getElementById('cfg-steamgrid-api-key'),
      btnCfgSaveApiKey: document.getElementById('btn-cfg-save-api-key'),
      btnCfgTestApiKey: document.getElementById('btn-cfg-test-api-key'),
      btnExportBackup: document.getElementById('btn-export-backup'),
      btnImportBackup: document.getElementById('btn-import-backup'),
      backupFileInput: document.getElementById('backup-file-input'),
      backupStatusText: document.getElementById('backup-status-text'),
      // Novos Controles: Idioma, Filtro de Gênero, Slider de Ano e Diálogos
      // btnLangToggle removido do header - idioma apenas nas Definiu00e7u00f5es
      genreSelect: document.getElementById('genre-select'),
      yearMinRange: document.getElementById('year-min-range'),
      yearMaxRange: document.getElementById('year-max-range'),
      yearRangeDisplay: document.getElementById('year-range-display'),
      yearSliderActive: document.getElementById('year-slider-active'),
      modalBtnDownloadTorrent: document.getElementById('modal-btn-download-torrent'),
      btnBrowseLocalExe: document.getElementById('btn-browse-local-exe'),
      btnBrowseLocalWorkdir: document.getElementById('btn-browse-local-workdir'),
      cfgSourceUrlInput: document.getElementById('cfg-source-url-input'),
      btnCfgAddSourceUrl: document.getElementById('btn-cfg-add-source-url'),
      btnCfgSyncAllSources: document.getElementById('btn-cfg-sync-all-sources'),
      cfgSourcesList: document.getElementById('cfg-sources-list'),
      cfgSourcesCount: document.getElementById('cfg-sources-count')
    };

    // Estado da Biblioteca & Downloads (Fases 1, 2, 4)
    this.currentView = 'home'; // 'home' | 'catalog' | 'library' | 'downloads'
    this.library = [];
    this.runningSessions = new Map();
    this.downloads = [];
    this.settings = this.loadSettings();

    this.init();
  }
}

GameLinkerApp.prototype.init = async function() {
    this.initSplashScreen();
    this.applyTheme(this.settings?.theme || 'azmeus-v2');
    this.initTitlebar();
    this.setupCoverObserver();
    this.bindEvents();
    this.updateFavoritesBadge();
    this.updateDownloadsBadge();
    this.renderRecommendedSources();
    this.initTauriListeners();
    this.setLanguage(this.currentLang);
    this.startTorrentPolling();
    this.startDirectDownloadPolling();
    this.startGlobalLiveSpeedLoop?.();

    // Sincronizar botões de modo de visualização (Grelha vs Lista)
    if (this.viewMode === 'list') {
      if (this.dom.btnViewList) this.dom.btnViewList.classList.add('active');
      if (this.dom.btnViewGrid) this.dom.btnViewGrid.classList.remove('active');
      if (this.dom.container) {
        this.dom.container.classList.add('list-view');
        this.dom.container.classList.remove('grid-view');
      }
    } else {
      if (this.dom.btnViewGrid) this.dom.btnViewGrid.classList.add('active');
      if (this.dom.btnViewList) this.dom.btnViewList.classList.remove('active');
      if (this.dom.container) {
        this.dom.container.classList.add('grid-view');
        this.dom.container.classList.remove('list-view');
      }
    }

    try {
      await Promise.allSettled([
        this.preloadCoversCache(),
        this.loadLibrary(),
        this.loadConfig(),
        this.loadSourcesList(),
        this.loadData().catch(err => console.warn('[Boot] loadData warning:', err))
      ]);
      this.renderSidebarLibraryList?.();
      this.refreshDiskSpaceWidget?.();
      if (this.clientCoverCache.size === 0 && this.clientHeroCache.size === 0 && this.clientLogoCache.size === 0) {
        setTimeout(() => { this.preloadCoversCache().catch(() => {}); }, 1200);
      }
      await this.initProfilesEngine().catch(err => console.warn('[Boot] initProfilesEngine warning:', err));
      this.syncGoogleAccountWithDrive('startup').catch(() => {});
      this.flushPendingCloudSyncOnStartup?.().catch(() => {});
      this.startRunningSessionsMonitor();
      this.initGamepadNavigation();
      this.initBigPicture();
      if (this.settings?.companionEnabled) {
        if (window.__TAURI__?.core?.invoke) {
          window.__TAURI__.core.invoke('set_companion_mode', { enabled: true }).catch(() => {});
        }
        apiFetch('/api/companion/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ enabled: true })
        }).catch(() => {});
      }
      window.__AZMEUS_BOOTED__ = true;
    } catch (err) {
      console.error('[Boot Error]', err);
    } finally {
      this.finishSplashScreen();
    }
  }

  GameLinkerApp.prototype.openExternalUrl = async function(url) {
    if (!url) return false;
    console.log('[openExternalUrl] A abrir:', url);

    // 1. Tentar via backend local Node.js (/api/open-external-url)
    try {
      const res = await apiFetch('/api/open-external-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const data = await res.json();
      if (data.success) return true;
    } catch (e) {
      console.warn('[openExternalUrl] Falha via /api/open-external-url:', e);
    }

    // 2. Tentar via Tauri invoke nativo
    if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
      try {
        await window.__TAURI__.core.invoke('app_open_url', { url });
        return true;
      } catch (e) {
        console.warn('[openExternalUrl] Falha via Tauri invoke:', e);
      }
    }

    // 3. Fallback de navegador web padrão
    try {
      const w = window.open(url, '_blank');
      if (w) return true;
    } catch (e) {}

    return false;
  }

GameLinkerApp.prototype.initTitlebar = function() {
    const minBtn = document.getElementById('titlebar-btn-minimize');
    const maxBtn = document.getElementById('titlebar-btn-maximize');
    const closeBtn = document.getElementById('titlebar-btn-close');
    const maxIcon = document.getElementById('titlebar-max-icon');

    const updateMaxIcon = (isMax) => {
      if (!maxIcon) return;
      if (isMax) {
        maxIcon.innerHTML = `<path d="M2.5,1.5 H8.5 V7.5 M1.5,3.5 H7.5 V9.5 H1.5 Z" fill="none" stroke="currentColor" stroke-width="1.1"/>`;
      } else {
        maxIcon.innerHTML = `<rect x="1" y="1" width="8" height="8" rx="0.5" fill="none" stroke="currentColor" stroke-width="1.2"/>`;
      }
    };

    if (minBtn) {
      minBtn.addEventListener('click', async () => {
        if (window.__TAURI__ && window.__TAURI__.core) {
          try {
            await window.__TAURI__.core.invoke('app_minimize');
          } catch {
            const win = window.__TAURI__.window?.getCurrentWindow?.();
            if (win) win.minimize();
          }
        }
      });
    }

    if (maxBtn) {
      maxBtn.addEventListener('click', async () => {
        if (window.__TAURI__ && window.__TAURI__.core) {
          try {
            await window.__TAURI__.core.invoke('app_toggle_maximize');
            const isMax = await window.__TAURI__.core.invoke('app_is_maximized');
            updateMaxIcon(isMax);
          } catch {
            const win = window.__TAURI__.window?.getCurrentWindow?.();
            if (win) win.toggleMaximize();
          }
        }
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', async () => {
        if (window.__TAURI__ && window.__TAURI__.core) {
          try {
            await window.__TAURI__.core.invoke('app_close');
          } catch {
            const win = window.__TAURI__.window?.getCurrentWindow?.();
            if (win) win.close();
          }
        }
      });
    }

    const titlebar = document.getElementById('app-titlebar');
    if (titlebar) {
      titlebar.addEventListener('mousedown', async (e) => {
        if (e.button === 0 && !e.target.closest('.titlebar-ctrl-btn') && !e.target.closest('button')) {
          if (window.__TAURI__) {
            try {
              if (window.__TAURI__.core?.invoke) {
                await window.__TAURI__.core.invoke('app_start_dragging');
              } else {
                const win = window.__TAURI__.window?.getCurrentWindow?.();
                if (win) await win.startDragging();
              }
            } catch (err) {
              console.warn('[Titlebar Drag Error]', err);
            }
          }
        }
      });

      titlebar.addEventListener('dblclick', (e) => {
        if (!e.target.closest('.titlebar-ctrl-btn') && !e.target.closest('button')) {
          if (maxBtn) maxBtn.click();
        }
      });
    }
  }

GameLinkerApp.prototype.initSplashScreen = function() {
    const splash = document.getElementById('app-splash-screen');
    if (!splash) return;
    this.splashReady = false;
    this.splashMinTimeReached = false;

    const iconBox = document.getElementById('splash-icon-box');
    const brandText = document.getElementById('splash-brand-text');
    const keyWrapper = document.getElementById('splash-key-wrapper');
    const ripple = document.getElementById('splash-ripple');
    const statusText = document.getElementById('splash-status-text');

    const isEn = this.currentLang === 'en-US';

    // 1. Ícone sobe suavemente (após 350ms)
    setTimeout(() => {
      if (iconBox) iconBox.classList.add('stage-raised');
    }, 350);

    // 2. Nome AZMEUS surge por trás / embaixo com brilho de neon (após 650ms)
    setTimeout(() => {
      if (brandText) brandText.classList.add('stage-visible');
      if (statusText) statusText.textContent = isEn ? 'Loading masterworks & covers...' : 'Carregando catálogo e capas...';
    }, 650);

    // 3. Efeito tátil de clique de tecla mecânica com pulso de choque (após 1450ms)
    setTimeout(() => {
      if (keyWrapper) keyWrapper.classList.add('pressed');
      if (ripple) {
        ripple.classList.remove('active');
        void ripple.offsetWidth; // Força reflow para disparar animação
        ripple.classList.add('active');
      }
      if (statusText) statusText.textContent = isEn ? 'Welcome to AZMEUS!' : 'Bem-vindo ao AZMEUS!';
    }, 1450);

    // 4. Retorno / recoil elástico da tecla (após 1750ms)
    setTimeout(() => {
      if (keyWrapper) keyWrapper.classList.remove('pressed');
    }, 1750);

    // Tempo mínimo da animação para visualização cinematográfica (2.1s)
    setTimeout(() => {
      this.splashMinTimeReached = true;
      if (this.splashReady) {
        this.dismissSplashScreen();
      }
    }, 2100);

    // Failsafe absoluto: nunca prender a interface na splash screen (5.5s)
    setTimeout(() => {
      this.splashMinTimeReached = true;
      this.splashReady = true;
      this.dismissSplashScreen();
    }, 5500);

    // Se o usuário clicar na tela ou pressionar qualquer botão, descarta imediatamente
    splash.addEventListener('click', () => {
      this.dismissSplashScreen();
    });
  }

GameLinkerApp.prototype.finishSplashScreen = function() {
    this.splashReady = true;
    if (this.splashMinTimeReached) {
      this.dismissSplashScreen();
    }
  }

GameLinkerApp.prototype.dismissSplashScreen = function() {
    const splash = document.getElementById('app-splash-screen');
    if (!splash || splash.classList.contains('fade-out')) return;
    splash.classList.add('fade-out');
    setTimeout(() => {
      splash.style.display = 'none';
    }, 600);
  }

GameLinkerApp.prototype.loadData = async function() {
    try {
      const resp = await apiFetch('/rt_ps.json?t=' + Date.now());
      if (resp.ok) {
        const data = await resp.json();
        this.processData(data);
        return;
      }
    } catch (e) {}

    if (window.RT_GAMES_DATA && window.RT_GAMES_DATA.downloads) {
      this.processData(window.RT_GAMES_DATA);
      try { delete window.RT_GAMES_DATA; } catch { window.RT_GAMES_DATA = null; }
      return;
    }

    this.processData({ sources: [], downloads: [] });
  }

GameLinkerApp.prototype.processData = function(data) {
    if (data.sources && Array.isArray(data.sources)) {
      this.sources = data.sources;
      this.updateSourcesUI();
    }

    const rawDownloads = data.downloads || [];

    this.gamesById = new Map();
    const canonicalMap = new Map();
    const EMPTY_TAGS = Object.freeze([]);

    for (let index = 0; index < rawDownloads.length; index++) {
      const item = rawDownloads[index];
      let uris = [];
      if (Array.isArray(item.uris)) uris = item.uris;
      else if (item.uri) uris = [item.uri];
      else if (item.magnet) uris = [item.magnet];
      else if (item.link) uris = [item.link];
      else if (item.url) uris = [item.url];
      uris = uris.filter(Boolean);

      const primaryUri = uris[0] || '';
      const hasMagnet = uris.some(u => u.startsWith('magnet:'));
      const hasDirect = uris.some(u => u.startsWith('http://') || u.startsWith('https://'));
      const isDirect = !hasMagnet && hasDirect;

      const sizeBytes = this.parseSizeInBytes(item.fileSize);
      const timestamp = item.uploadDate ? new Date(item.uploadDate).getTime() : 0;

      let platform = (item.platform || '').toLowerCase().trim();
      const lowerSrc = (item.sourceName || '').toLowerCase();
      if (!platform || platform === 'undefined' || platform === 'outros') {
        if (lowerSrc.includes('recomp')) {
          platform = 'recomp';
        } else {
          platform = 'pc';
        }
      }

      const isRecomp = !!item.is_recomp || platform === 'recomp';
      const rawTitle = item.title || 'Sem título';
      const cleanTitle = this.cleanGameTitle(rawTitle);
      let canonicalKey = this.canonicalGameKey(rawTitle);
      if (!canonicalKey) {
        canonicalKey = (rawTitle || `game_${index}`).toLowerCase().trim();
      }
      const normalizedTitle = this.normalizeText(cleanTitle || rawTitle);
      const forumUrl = this.extractForumUrl(item.descriptionHtml);
      const extractedTags = this.extractTags(rawTitle);
      const tags = extractedTags.length > 0 ? extractedTags : EMPTY_TAGS;
      const hash = this.extractInfoHash(primaryUri);
      const version = this.extractVersion(rawTitle);

      // ID determinístico e estável único por jogo
      const gameId = item.id || (hash && hash.length >= 16 ? hash : `${item.sourceId || 'src'}_${index}`);

      const year = typeof item.year === 'number' ? item.year : 2020;
      const genre = item.genre || 'Ação';
      const popularity = typeof item.popularity === 'number' ? item.popularity : 1000;
      const rating = typeof item.rating === 'number' ? item.rating : 4.5;

      const descHtml = (item.descriptionHtml && (!item.url || item.descriptionHtml !== `<a href="${item.url}">Link</a>`)) ? item.descriptionHtml : '';
      const sourceEntry = {
        id: gameId,
        numericIndex: index,
        rawTitle,
        uris,
        primaryUri,
        hasMagnet,
        hasDirect,
        isDirect,
        uploadDate: item.uploadDate,
        timestamp,
        fileSize: item.fileSize || '0 B',
        sizeBytes,
        platform,
        version,
        forumUrl,
        tags,
        hash,
        sourceId: item.sourceId || 'source_default',
        sourceName: item.sourceName || 'Fonte Local',
        is_recomp: isRecomp
      };

      if (!canonicalMap.has(canonicalKey)) {
        const cleanDisplay = cleanTitle || rawTitle;
        const canonicalGame = {
          id: gameId,
          canonicalKey,
          title: cleanDisplay,
          rawTitle,
          normalizedTitle,
          _cleanLower: cleanDisplay.toLowerCase().trim(),
          coverUrl: item.coverUrl || item.posterUrl || null,
          bannerUrl: item.bannerUrl || null,
          uris,
          primaryUri,
          hasMagnet,
          hasDirect,
          isDirect,
          uploadDate: item.uploadDate,
          timestamp,
          fileSize: item.fileSize || '0 B',
          sizeBytes,
          platform,
          platforms: [platform],
          year,
          genre,
          popularity,
          rating,
          descriptionHtml: descHtml,
          forumUrl,
          tags,
          hash,
          sourceId: item.sourceId || 'source_default',
          sourceName: item.sourceName || 'Fonte Local',
          is_recomp: isRecomp,
          hasRecomp: isRecomp,
          sources: [sourceEntry]
        };
        canonicalMap.set(canonicalKey, canonicalGame);
        this.gamesById.set(String(gameId), canonicalGame);
      } else {
        const existing = canonicalMap.get(canonicalKey);
        if (!existing.descriptionHtml && descHtml) existing.descriptionHtml = descHtml;
        existing.sources.push(sourceEntry);
        if (!existing.platforms.includes(platform)) {
          existing.platforms.push(platform);
        }
        if (isRecomp) {
          existing.is_recomp = true;
          existing.hasRecomp = true;
        }
        if (popularity > (existing.popularity || 0)) existing.popularity = popularity;
        if (rating > (existing.rating || 0)) existing.rating = rating;
        this.gamesById.set(String(gameId), existing);
      }
    }

    // Ordenar as fontes de cada jogo canônico (versão mais recente primeiro, recomp nativo, upload mais recente)
    for (const game of canonicalMap.values()) {
      if (game.sources.length > 1) {
        game.sources.sort((a, b) => {
          // Prioridade de plataforma: PC e Recomp nativos sempre antes de versões de consoles
          const platScore = (p) => {
            if (p === 'pc') return 100;
            if (p === 'recomp') return 95;
            if (p === 'switch') return 60;
            if (p === 'ps4') return 50;
            if (p === 'ps5') return 40;
            if (p === 'ps3') return 30;
            return 10;
          };
          const pa = platScore(a.platform);
          const pb = platScore(b.platform);
          if (pa !== pb) return pb - pa;

          if (a.is_recomp && !b.is_recomp) return -1;
          if (!a.is_recomp && b.is_recomp) return 1;

          const va = a.version ? a.version.replace(/^v/i, '') : '';
          const vb = b.version ? b.version.replace(/^v/i, '') : '';
          if (va && vb && va !== vb) {
            return vb.localeCompare(va, undefined, { numeric: true, sensitivity: 'base' });
          }
          if (va && !vb) return -1;
          if (!va && vb) return 1;

          if (a.timestamp !== b.timestamp) return b.timestamp - a.timestamp;
          return b.sizeBytes - a.sizeBytes;
        });

        const best = game.sources[0];
        game.primaryUri = best.primaryUri;
        game.uris = best.uris;
        game.fileSize = best.fileSize;
        game.sizeBytes = best.sizeBytes;
        game.uploadDate = best.uploadDate;
        game.timestamp = best.timestamp;
        game.hasMagnet = best.hasMagnet;
        game.hasDirect = best.hasDirect;
        game.isDirect = best.isDirect;
        game.sourceId = best.sourceId;
        game.sourceName = best.sourceName;
        game.platform = best.platform;
        if (best.hash) game.hash = best.hash;
        if (best.forumUrl) game.forumUrl = best.forumUrl;
      }
    }

    const CANONICAL_BLOCKBUSTER_RULES = [
      { regex: /\b(grand theft auto\s*(v|iv|5|4|san andreas|vice city)|gta\s*(v|iv|5|4|san andreas|vice city))\b/i, score: 99500 },
      { regex: /\b(cyberpunk\s*2077|phantom liberty)\b/i, score: 98900 },
      { regex: /\b(red dead redemption|rdr\s*2)\b/i, score: 98400 },
      { regex: /\b(elden ring|shadow of the erdtree)\b/i, score: 97800 },
      { regex: /\b(the witcher\s*3|witcher\s*3|wild hunt)\b/i, score: 97200 },
      { regex: /\b(god of war|ragnarok)\b/i, score: 96800 },
      { regex: /\b(baldur'?s gate\s*3)\b/i, score: 96400 },
      { regex: /\b(black myth\s*:\s*wukong|black myth wukong)\b/i, score: 96000 },
      { regex: /\b(marvel'?s spider-man|spider-man\s*(remastered|miles morales|2))\b/i, score: 95500 },
      { regex: /\b(the last of us\s*(part\s*(i|1|ii|2))?)\b/i, score: 95000 },
      { regex: /\b(hogwarts legacy)\b/i, score: 94500 },
      { regex: /\b(resident evil\s*(4|village|2|7|biohazard|3|remake))\b/i, score: 94000 },
      { regex: /\b(ghost of tsushima)\b/i, score: 93500 },
      { regex: /\b(horizon (forbidden west|zero dawn))\b/i, score: 93000 },
      { regex: /\b(forza horizon\s*(5|4))\b/i, score: 92500 },
      { regex: /\b(monster hunter\s*(world|wilds|rise))\b/i, score: 92000 },
      { regex: /\b(dark souls\s*(3|iii|remastered)|bloodborne|sekiro)\b/i, score: 91500 },
      { regex: /\b(fallout\s*(4|new vegas)|skyrim|starfield)\b/i, score: 91000 },
      { regex: /\b(call of duty|modern warfare|black ops|warzone)\b/i, score: 90500 },
      { regex: /\b(doom eternal|doom\s*2016)\b/i, score: 90000 },
      { regex: /\b(assassin'?s creed\s*(valhalla|odyssey|mirage|origins|black flag))\b/i, score: 89500 },
      { regex: /\b(minecraft)\b/i, score: 89000 },
      { regex: /\b(ea sports fc|fifa\s*(23|24|22|21))\b/i, score: 88500 },
      { regex: /\b(batman\s*(arkham knight|arkham city))\b/i, score: 88000 },
      { regex: /\b(need for speed\s*(unbound|heat|most wanted))\b/i, score: 87500 },
      { regex: /\b(final fantasy\s*(vii|remake|rebirth|xvi|xv))\b/i, score: 87000 },
      { regex: /\b(silent hill\s*2)\b/i, score: 86500 },
      { regex: /\b(half-life\s*(2|alyx))\b/i, score: 86000 },
      { regex: /\b(devil may cry\s*5|dmc\s*5)\b/i, score: 85500 },
      { regex: /\b(tekken\s*8|street fighter\s*6|mortal kombat\s*(1|11))\b/i, score: 85000 },
      { regex: /\b(persona\s*(5|3 reload))\b/i, score: 84500 },
      { regex: /\b(helldivers\s*2)\b/i, score: 84000 },
      { regex: /\b(palworld)\b/i, score: 83500 },
      { regex: /\b(s\.?t\.?a\.?l\.?k\.?e\.?r\.?\s*2)\b/i, score: 83000 },
      { regex: /\b(death stranding)\b/i, score: 82500 },
      { regex: /\b(alan wake\s*2)\b/i, score: 82000 },
      { regex: /\b(lies of p)\b/i, score: 81500 },
      { regex: /\b(dragon'?s dogma\s*2)\b/i, score: 81000 },
      { regex: /\b(kingdom come\s*deliverance)\b/i, score: 80500 },
      { regex: /\b(mass effect\s*(legendary|andromeda))\b/i, score: 80000 },
      { regex: /\b(halo\s*(infinite|master chief))\b/i, score: 79500 },
      { regex: /\b(uncharted\s*legacy of thieves)\b/i, score: 79000 },
      { regex: /\b(tomb raider|shadow of the tomb raider)\b/i, score: 78500 },
      { regex: /\b(far cry\s*(6|5|4|3))\b/i, score: 78000 },
      { regex: /\b(dying light\s*(2|following))\b/i, score: 77500 },
      { regex: /\b(dead space\s*remake|dead space)\b/i, score: 77000 },
      { regex: /\b(star wars jedi\s*(survivor|fallen order))\b/i, score: 76500 },
      { regex: /\b(it takes two)\b/i, score: 76000 },
      { regex: /\b(hollow knight)\b/i, score: 75500 },
      { regex: /\b(cuphead)\b/i, score: 75000 }
    ];

    for (const game of canonicalMap.values()) {
      const title = game.title || game.rawTitle || '';
      let matchedBlockbuster = false;
      for (const b of CANONICAL_BLOCKBUSTER_RULES) {
        if (b.regex.test(title)) {
          game.popularity = b.score + (game.sources.length > 1 ? (game.sources.length - 1) * 250 : 0);
          matchedBlockbuster = true;
          break;
        }
      }

      if (!matchedBlockbuster) {
        if (game.is_recomp) {
          game.popularity = Math.min(25000, Math.max(12000, game.popularity || 16000));
        } else {
          let pop = game.popularity || 1000;
          if (game.sources.length > 1) {
            pop += (game.sources.length - 1) * 3500;
          }
          if (game.sizeBytes > 40 * 1024 * 1024 * 1024) {
            pop += 12000;
          } else if (game.sizeBytes > 15 * 1024 * 1024 * 1024) {
            pop += 6000;
          }
          game.popularity = pop;
        }
      }
    }

    this.allGames = Array.from(canonicalMap.values());
    this.allGames.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    this._homeShelvesCache = null;
    this.applyClientArtOverrides();

    this.platformCounts = {};
    for (const g of this.allGames) {
      for (const p of g.platforms) {
        this.platformCounts[p] = (this.platformCounts[p] || 0) + 1;
      }
    }

    this.dom.totalCountBadge.textContent = `${this.allGames.length.toLocaleString('pt-BR')} jogos disponíveis`;

    this.renderPlatformSelectors();
    if (this.currentView === 'home') {
      this.switchView('home');
    } else if (this.currentView === 'library') {
      this.switchView('library');
    } else if (this.currentView === 'downloads') {
      this.switchView('downloads');
    } else {
      this.applyFiltersAndSort();
    }
  }

GameLinkerApp.prototype.getCachedArtUrl = function(cacheMap, title, preCleanLower, preCanonKey) {
    if (!cacheMap || !title) return '';
    const raw = String(title).trim();
    const rawLower = raw.toLowerCase();
    const clean = preCleanLower || (this.cleanGameTitle ? this.cleanGameTitle(raw).toLowerCase().trim() : rawLower);
    const canon = preCanonKey || (this.canonicalGameTitle ? this.canonicalGameTitle(raw).toLowerCase().trim() : clean);
    return cacheMap.get(rawLower) || cacheMap.get(clean) || cacheMap.get(canon) || cacheMap.get(raw) || '';
  }

GameLinkerApp.prototype.applyClientArtOverrides = function() {
    const hasCover = this.clientCoverCache && this.clientCoverCache.size > 0;
    const hasHero = this.clientHeroCache && this.clientHeroCache.size > 0;
    const hasLogo = this.clientLogoCache && this.clientLogoCache.size > 0;
    if (!hasCover && !hasHero && !hasLogo) return;

    if (Array.isArray(this.allGames)) {
      for (let i = 0; i < this.allGames.length; i++) {
        const g = this.allGames[i];
        if (!g || !g.title) continue;
        const cl = g._cleanLower || '';
        const ck = g.canonicalKey || '';
        if (hasCover) { const c = this.getCachedArtUrl(this.clientCoverCache, g.title, cl, ck); if (c) g.coverUrl = c; }
        if (hasHero) { const h = this.getCachedArtUrl(this.clientHeroCache, g.title, cl, ck); if (h) g.bannerUrl = h; }
        if (hasLogo) { const l = this.getCachedArtUrl(this.clientLogoCache, g.title, cl, ck); if (l) g.logoUrl = l; }
      }
    }
    if (Array.isArray(this.library)) {
      for (const item of this.library) {
        if (!item || !item.title) continue;
        const c = hasCover ? this.getCachedArtUrl(this.clientCoverCache, item.title) : '';
        const h = hasHero ? this.getCachedArtUrl(this.clientHeroCache, item.title) : '';
        const l = hasLogo ? this.getCachedArtUrl(this.clientLogoCache, item.title) : '';
        if (c) item.cover_url = c;
        if (h) item.banner_url = h;
        if (l) item.logo_url = l;
      }
    }
    this._homeShelvesCache = null;
  }

GameLinkerApp.prototype.getGameById = function(id) {
    if (id === null || id === undefined) return null;
    const strId = String(id).trim();
    if (!strId) return null;

    // 1. Busca direta no cache indexado ou no array do catálogo
    if (this.gamesById && this.gamesById.has(strId)) {
      return this.gamesById.get(strId);
    }
    const foundInAll = this.allGames?.find(g => String(g.id) === strId);
    if (foundInAll) return foundInAll;

    // 2. Prefixo 'fav_' de cards de favoritos
    if (strId.startsWith('fav_')) {
      const favRawId = strId.slice(4);
      const favGame = this.getGameById(favRawId);
      if (favGame) return favGame;
    }

    // 3. Fallback inteligente para itens da Biblioteca (locais, recomp, escaneados ou adicionados manualmente)
    if (this.library && this.library.length > 0) {
      const libItem = this.library.find(i => String(i.id) === strId || (i.game_id && String(i.game_id) === strId));
      if (libItem) {
        // Se possui game_id vinculado, tentar encontrar no catálogo
        if (libItem.game_id) {
          const catGame = this.gamesById?.get(String(libItem.game_id)) || this.allGames?.find(g => String(g.id) === String(libItem.game_id));
          if (catGame) return catGame;
        }

        // Tentar encontrar no catálogo pelo título exato (case-insensitive)
        const rawTitle = (libItem.title || '').trim().toLowerCase();
        if (rawTitle && this.allGames) {
          const exactMatch = this.allGames.find(g => (g.title || '').trim().toLowerCase() === rawTitle);
          if (exactMatch) return exactMatch;
        }

        // Tentar encontrar no catálogo pela chave canônica normalizada (remove pontuação como ':')
        const canonLibKey = this.canonicalGameKey ? this.canonicalGameKey(libItem.title || '') : this.cleanGameTitle(libItem.title || '').toLowerCase().trim();
        if (canonLibKey && this.allGames) {
          const canonicalMatch = this.allGames.find(g => {
            const keyG = this.canonicalGameKey ? this.canonicalGameKey(g.title || '') : this.cleanGameTitle(g.title || '').toLowerCase().trim();
            return keyG === canonLibKey;
          });
          if (canonicalMatch) return canonicalMatch;
        }

        // Se não existir no catálogo, sintetizar objeto de jogo completo para exibir o perfil
        const isEn = this.currentLang === 'en-US';
        const uris = Array.isArray(libItem.uris) ? libItem.uris : [];
        const hasMagnet = uris.some(u => u.startsWith('magnet:'));
        const hasDirect = uris.some(u => u.startsWith('http://') || u.startsWith('https://'));
        const isRecomp = libItem.platform === 'recomp' || !!libItem.is_recomp;
        const cleanKey = canonLibKey || rawTitle || 'game';

        return {
          id: libItem.id,
          title: libItem.title || (isEn ? 'Local Game' : 'Jogo Local'),
          canonicalKey: cleanKey,
          platform: libItem.platform || 'pc',
          coverUrl: libItem.cover_url || this.clientCoverCache?.get(cleanKey) || null,
          bannerUrl: libItem.banner_url || null,
          executable_path: libItem.executable_path || '',
          working_dir: libItem.working_dir || '',
          launch_arguments: libItem.launch_arguments || '',
          total_play_time_seconds: libItem.total_play_time_seconds || 0,
          is_recomp: isRecomp,
          uris,
          primaryUri: uris[0] || '',
          hasMagnet,
          hasDirect,
          isDirect: !hasMagnet && hasDirect,
          fileSize: libItem.file_size || (libItem.executable_path ? (isEn ? 'Installed Locally' : 'Instalado no PC') : '0 B'),
          genre: isRecomp ? 'Recomp Port' : (isEn ? 'Local' : 'Local'),
          year: new Date().getFullYear(),
          rating: 5.0,
          sources: [
            {
              id: libItem.id,
              rawTitle: libItem.title || (isEn ? 'Local Game' : 'Jogo Local'),
              sourceName: isRecomp ? 'PC Recomp' : (isEn ? 'Local Library' : 'Biblioteca Local'),
              platform: libItem.platform || 'pc',
              fileSize: libItem.file_size || (libItem.executable_path ? (isEn ? 'Installed Locally' : 'Instalado no PC') : '0 B'),
              uploadDate: libItem.added_at || null,
              uris,
              primaryUri: uris[0] || '',
              hasMagnet,
              hasDirect,
              isDirect: !hasMagnet && hasDirect,
              is_recomp: isRecomp
            }
          ]
        };
      }
    }

    return null;
  }

GameLinkerApp.prototype.bindEvents = function() {
    let searchDebounceTimer = null;
    this.dom.searchInput.addEventListener('input', e => {
      this.searchQuery = e.target.value.trim();
      const group = this.dom.searchInput.closest('.search-input-group');
      if (this.searchQuery) {
        this.dom.btnClearSearch.classList.remove('hidden');
        if (group) group.classList.add('has-text');
      } else {
        this.dom.btnClearSearch.classList.add('hidden');
        if (group) group.classList.remove('has-text');
      }

      if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
      const runSearch = () => {
        if (this.currentView === 'downloads') {
          this.downloadsSearchQuery = this.searchQuery.toLowerCase();
          this.renderDownloadsView();
        } else if (this.currentView === 'library') {
          this.librarySearch = this.searchQuery;
          this.renderLibraryView();
        } else if (this.currentView === 'home' && this.searchQuery) {
          this.switchView('catalog');
        } else {
          this.applyFiltersAndSort();
        }
      };

      if (!this.searchQuery) {
        runSearch();
      } else {
        const delay = (this.currentView === 'library' || this.currentView === 'downloads') ? 70 : 140;
        searchDebounceTimer = setTimeout(runSearch, delay);
      }
    });

    this.dom.btnClearSearch.addEventListener('click', () => {
      this.searchQuery = '';
      this.dom.searchInput.value = '';
      this.dom.btnClearSearch.classList.add('hidden');
      const group = this.dom.searchInput.closest('.search-input-group');
      if (group) group.classList.remove('has-text');
      this.dom.searchInput.focus();

      if (this.currentView === 'downloads') {
        this.downloadsSearchQuery = '';
        this.renderDownloadsView();
      } else if (this.currentView === 'library') {
        this.librarySearch = '';
        this.renderLibraryView();
      } else {
        this.applyFiltersAndSort();
      }
    });

    window.addEventListener('keydown', e => {
      const ae = document.activeElement;
      const isTyping = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable);
      if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (e.key === '/' && !isTyping)) {
        e.preventDefault();
        this.dom.searchInput?.focus();
        this.dom.searchInput?.select();
      } else if (e.key === 'Escape') {
        const isOpen = (id) => {
          const el = document.getElementById(id);
          return el && !el.classList.contains('hidden');
        };
        if (isOpen('azmeus-confirm-modal')) {
          document.getElementById('azmeus-confirm-cancel')?.click();
        } else if (isOpen('artwork-picker-modal')) {
          this.closeArtworkPickerModal?.();
        } else if (isOpen('cloudflare-challenge-modal')) {
          this.closeCloudflareChallengeModal?.();
        } else if (isOpen('recomp-setup-modal')) {
          this.closeRecompSetupModal?.();
        } else if (isOpen('scan-games-modal')) {
          this.closeScanModal?.();
        } else if (isOpen('add-game-modal')) {
          this.closeAddGameModal?.();
        } else if (isOpen('downloads-modal')) {
          this.closeDownloadsModal?.();
        } else if (this.dom.sourcesModal && !this.dom.sourcesModal.classList.contains('hidden')) {
          this.closeSourcesModal();
        } else if (this.dom.modal && !this.dom.modal.classList.contains('hidden')) {
          this.closeModal();
        } else if (isOpen('profiles-modal')) {
          this.closeProfilesModal?.();
        } else if (this.dom.settingsModal && !this.dom.settingsModal.classList.contains('hidden')) {
          this.closeSettingsModal();
        } else if (this.searchQuery) {
          this.dom.btnClearSearch?.click();
        }
      }
    });

    if (this.dom.platformPills) {
      this.dom.platformPills.addEventListener('click', e => {
        const btn = e.target.closest('.pill-btn');
        if (!btn) return;
        this.setPlatform(btn.dataset.platform);
      });
    }

    this.dom.sourceSelect.addEventListener('change', e => {
      this.currentSource = e.target.value;
      this.applyFiltersAndSort();
    });

    this.dom.platformSelect.addEventListener('change', e => {
      this.setPlatform(e.target.value);
    });

    this.dom.typeSelect.addEventListener('change', e => {
      this.currentType = e.target.value;
      this.applyFiltersAndSort();
    });

    this.dom.sortSelect.addEventListener('change', e => {
      this.currentSort = e.target.value;
      this.applyFiltersAndSort();
    });

    if (this.dom.btnResetFilters) {
      this.dom.btnResetFilters.addEventListener('click', () => {
        this.catalogQuickChip = 'all';
        document.querySelectorAll('.catalog-qchip').forEach(c => c.classList.toggle('active', c.dataset.qchip === 'all'));
        this.resetAllFilters();
      });
    }

    const qchipsWrap = document.getElementById('catalog-quick-chips');
    if (qchipsWrap) {
      qchipsWrap.addEventListener('click', (e) => {
        const chip = e.target.closest('.catalog-qchip');
        if (!chip) return;
        qchipsWrap.querySelectorAll('.catalog-qchip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const mode = chip.dataset.qchip || 'all';
        this.catalogQuickChip = mode;
        if (mode === 'all') {
          this.resetAllFilters();
          return;
        }
        if (mode === 'installed') {
          if (this.dom.platformSelect) this.dom.platformSelect.value = 'all';
          this.currentPlatform = 'all';
          this.applyFiltersAndSort();
        } else if (mode === 'recomp') {
          if (this.dom.platformSelect) this.dom.platformSelect.value = 'recomp';
          this.currentPlatform = 'recomp';
          this.applyFiltersAndSort();
        } else if (mode === 'controller') {
          if (this.dom.platformSelect) this.dom.platformSelect.value = 'all';
          this.currentPlatform = 'all';
          this.applyFiltersAndSort();
        } else if (mode === 'recent') {
          if (this.dom.yearMinRange) this.dom.yearMinRange.value = '2024';
          if (this.dom.yearMaxRange) this.dom.yearMaxRange.value = '2026';
          this.minYear = 2024;
          this.maxYear = 2026;
          if (this.dom.yearRangeDisplay) this.dom.yearRangeDisplay.textContent = '2024 - 2026';
          this.applyFiltersAndSort();
        }
      });
    }

    if (this.dom.genreSelect) {
      this.dom.genreSelect.addEventListener('change', e => {
        this.currentGenre = e.target.value;
        this.applyFiltersAndSort();
      });
    }

    if (this.dom.yearMinRange && this.dom.yearMaxRange) {
      let yearDebounce = null;
      const updateYearSlider = () => {
        let min = parseInt(this.dom.yearMinRange.value, 10);
        let max = parseInt(this.dom.yearMaxRange.value, 10);
        if (min > max) {
          const temp = min;
          min = max;
          max = temp;
        }
        this.minYear = min;
        this.maxYear = max;
        this.yearMin = min;
        this.yearMax = max;

        const totalSpan = 2026 - 1980;
        const leftPercent = ((min - 1980) / totalSpan) * 100;
        const widthPercent = ((max - min) / totalSpan) * 100;
        if (this.dom.yearSliderActive) {
          this.dom.yearSliderActive.style.left = `${leftPercent}%`;
          this.dom.yearSliderActive.style.width = `${widthPercent}%`;
        }
        if (this.dom.yearRangeDisplay) {
          const isEn = this.currentLang === 'en-US';
          this.dom.yearRangeDisplay.textContent = `${min} ${isEn ? 'to' : 'a'} ${max}`;
        }
        if (yearDebounce) clearTimeout(yearDebounce);
        yearDebounce = setTimeout(() => this.applyFiltersAndSort(), 90);
      };

      this.dom.yearMinRange.addEventListener('input', updateYearSlider);
      this.dom.yearMaxRange.addEventListener('input', updateYearSlider);
    }

    // lang toggle removed from header - only in Settings modal
    if (this.dom.cfgLanguage) {
      this.dom.cfgLanguage.addEventListener('change', e => {
        const next = e.target.value === 'en' ? 'en-US' : 'pt-BR';
        this.setLanguage(next);
      });
    }

    this.dom.itemsPerPageSelect.addEventListener('change', e => {
      this.itemsPerPage = parseInt(e.target.value, 10);
      this.applyFiltersAndSort();
    });

    const setViewMode = (mode) => {
      this.viewMode = mode;
      localStorage.setItem('azmeus_viewmode', mode);
      if (mode === 'grid') {
        this.dom.btnViewGrid.classList.add('active');
        this.dom.btnViewList.classList.remove('active');
        if (this.dom.container) {
          this.dom.container.classList.remove('list-view');
          this.dom.container.classList.add('grid-view');
        }
      } else {
        this.dom.btnViewList.classList.add('active');
        this.dom.btnViewGrid.classList.remove('active');
        if (this.dom.container) {
          this.dom.container.classList.remove('grid-view');
          this.dom.container.classList.add('list-view');
        }
      }

      if (this.currentView === 'home') {
        this.renderHomeView();
      } else if (this.currentView === 'library') {
        this.renderLibraryView();
      } else if (this.currentView === 'downloads') {
        this.renderDownloadsView();
      } else {
        this.render();
      }
    };
    this.setViewMode = setViewMode;

    this.dom.btnViewGrid.addEventListener('click', () => setViewMode('grid'));
    this.dom.btnViewList.addEventListener('click', () => setViewMode('list'));

    this.dom.paginationContainer.addEventListener('click', e => {
      const btn = e.target.closest('.page-btn');
      if (!btn || btn.disabled) return;
      const page = parseInt(btn.dataset.page, 10);
      if (page && page !== this.currentPage) {
        this.currentPage = page;
        this.render();
        window.scrollTo({ top: this.dom.container.offsetTop - 120, behavior: 'smooth' });
      }
    });

    if (this.dom.btnManageSources) this.dom.btnManageSources.addEventListener('click', () => this.openSourcesModal('tab-url'));
    if (this.dom.btnSettings) this.dom.btnSettings.addEventListener('click', () => this.openSourcesModal('tab-settings'));
    if (this.dom.sourcesCloseBtn) this.dom.sourcesCloseBtn.addEventListener('click', () => this.closeSourcesModal());
    if (this.dom.sourcesDoneBtn) this.dom.sourcesDoneBtn.addEventListener('click', () => this.closeSourcesModal());
    if (this.dom.sourcesModal) {
      this.dom.sourcesModal.addEventListener('click', e => {
        if (e.target === this.dom.sourcesModal) this.closeSourcesModal();
      });
    }

    // Abas do Modal de Fontes
    const tabButtons = this.dom.sourcesModal.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        tabButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const targetTabId = btn.dataset.tab;
        this.dom.sourcesModal.querySelectorAll('.tab-pane').forEach(pane => {
          if (pane.id === targetTabId) {
            pane.classList.remove('hidden');
            pane.classList.add('active');
          } else {
            pane.classList.add('hidden');
            pane.classList.remove('active');
          }
        });
      });
    });

    this.dom.btnAddSource.addEventListener('click', () => this.handleAddSourceByUrl());
    this.dom.newSourceUrl.addEventListener('keydown', e => {
      if (e.key === 'Enter') this.handleAddSourceByUrl();
    });

    this.dom.btnChooseFile.addEventListener('click', () => this.dom.fileInput.click());
    this.dom.fileInput.addEventListener('change', e => {
      const files = e.target.files ? Array.from(e.target.files) : [];
      if (files.length > 0) this.processUploadedFiles(files);
    });

    this.dom.dropZone.addEventListener('dragover', e => {
      e.preventDefault();
      this.dom.dropZone.classList.add('dragover');
    });

    this.dom.dropZone.addEventListener('dragleave', () => {
      this.dom.dropZone.classList.remove('dragover');
    });

    this.dom.dropZone.addEventListener('drop', e => {
      e.preventDefault();
      this.dom.dropZone.classList.remove('dragover');
      const files = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
      if (files.length > 0) this.processUploadedFiles(files);
    });

    this.dom.btnPasteImport.addEventListener('click', () => {
      const text = (this.dom.pasteJsonText.value || '').trim();
      const name = (this.dom.pasteSourceName.value || '').trim();
      if (!text) {
        this.showToast('Por favor, cole o conteúdo JSON no campo de texto.', 'error');
        return;
      }
      this.handleImportJsonText(text, name);
      this.dom.pasteJsonText.value = '';
      this.dom.pasteSourceName.value = '';
    });

    if (this.dom.btnSaveApiKey) {
      this.dom.btnSaveApiKey.addEventListener('click', () => this.saveConfig());
    }
    if (this.dom.btnResetApiKey) {
      this.dom.btnResetApiKey.addEventListener('click', () => this.resetConfig());
    }
    if (this.dom.btnTestApiKey) {
      this.dom.btnTestApiKey.addEventListener('click', () => this.testApiKey());
    }

    this.dom.sourcesModal.addEventListener('click', e => {
      const quickAddBtn = e.target.closest('.btn-quick-add');
      if (quickAddBtn) {
        const url = quickAddBtn.dataset.url;
        const name = quickAddBtn.dataset.name;
        const suggestedFile = quickAddBtn.dataset.suggestedFile;
        this.handleAddSourceByUrl(url, name, suggestedFile);
        return;
      }

      if (e.target.closest('#btn-cf-detect-downloads')) {
        this.handleDetectFromDownloads();
        return;
      }

      if (e.target.closest('#btn-cf-open-browser')) {
        if (this.activeCloudflareSource && this.activeCloudflareSource.url) {
          this.openExternalUrl(this.activeCloudflareSource.url);
        }
        return;
      }

      if (e.target.closest('#btn-cf-paste-clipboard')) {
        this.handlePasteFromClipboard();
        return;
      }

      if (e.target.closest('#btn-close-cf-helper')) {
        const card = document.getElementById('cloudflare-helper-card');
        if (card) card.classList.add('hidden');
        return;
      }

      const toggle = e.target.closest('[data-action="toggle-source"]');
      if (toggle) {
        this.handleToggleSource(toggle.dataset.id);
        return;
      }

      const syncBtn = e.target.closest('[data-action="sync-source"]');
      if (syncBtn) {
        this.handleSyncSingleSource(syncBtn.dataset.id);
        return;
      }

      const deleteBtn = e.target.closest('[data-action="delete-source"]');
      if (deleteBtn) {
        this.handleDeleteSource(deleteBtn.dataset.id);
        return;
      }
    });

    if (this.dom.cfgSourcesList) {
      this.dom.cfgSourcesList.addEventListener('click', async e => {
        const toggle = e.target.closest('[data-action="toggle-source"]');
        if (toggle) {
          await this.handleToggleSource(toggle.dataset.id);
          this.renderSourcesInSettings();
          return;
        }

        const syncBtn = e.target.closest('[data-action="sync-source"]');
        if (syncBtn) {
          await this.handleSyncSingleSource(syncBtn.dataset.id);
          this.renderSourcesInSettings();
          return;
        }

        const deleteBtn = e.target.closest('[data-action="delete-source"]');
        if (deleteBtn) {
          await this.handleDeleteSource(deleteBtn.dataset.id);
          this.renderSourcesInSettings();
          return;
        }
      });
    }

    const cfModal = document.getElementById('cloudflare-challenge-modal');
    if (cfModal) {
      cfModal.addEventListener('click', e => {
        if (e.target.closest('#btn-cf-confirm-open')) {
          this.startCloudflareChallengeSession();
          return;
        }
        if (e.target.closest('#btn-cf-cancel-prompt') || e.target.closest('#cf-modal-close-btn') || e.target.closest('#btn-cf-abort-listening')) {
          this.closeCloudflareChallengeModal();
          return;
        }
        if (e.target.closest('#btn-cf-reopen-browser')) {
          if (this.activeCloudflareChallenge && this.activeCloudflareChallenge.url) {
            this.openExternalUrl(this.activeCloudflareChallenge.url);
          }
          return;
        }
        if (e.target.closest('#btn-cf-paste-quick')) {
          this.handlePasteFromClipboard();
          return;
        }
        if (e.target === cfModal) {
          this.closeCloudflareChallengeModal();
        }
      });
    }

    // Interceptar globalmente qualquer link externo (a[target="_blank"] ou [data-action="open-external-url"])
    document.addEventListener('click', e => {
      const extLink = e.target.closest('a[target="_blank"], [data-action="open-external-url"]');
      if (extLink) {
        const url = extLink.dataset.url || extLink.getAttribute('href');
        if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
          e.preventDefault();
          this.openExternalUrl(url);
        }
      }
    });

    if (this.dom.navBtnHome) {
      this.dom.navBtnHome.addEventListener('click', () => {
        this.switchView('home');
      });
    }

    if (this.dom.navBtnCatalog) {
      this.dom.navBtnCatalog.addEventListener('click', () => {
        this.showOnlyFavorites = false;
        if (this.dom.btnFavorites) this.dom.btnFavorites.classList.remove('active');
        this.switchView('catalog');
      });
    }

    if (this.dom.navBtnLibrary) {
      this.dom.navBtnLibrary.addEventListener('click', () => {
        this.switchView('library');
      });
    }

    if (this.dom.navBtnDownloads) {
      this.dom.navBtnDownloads.addEventListener('click', () => {
        this.switchView('downloads');
      });
    }

    if (this.dom.btnCfgAddSourceUrl) {
      this.dom.btnCfgAddSourceUrl.addEventListener('click', () => {
        this.handleAddSourceFromSettings();
      });
    }

    if (this.dom.cfgSourceUrlInput) {
      this.dom.cfgSourceUrlInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.handleAddSourceFromSettings();
        }
      });
    }

    const btnOpenSourcesHub = document.getElementById('btn-open-sources-hub');
    if (btnOpenSourcesHub) {
      btnOpenSourcesHub.addEventListener('click', () => {
        this.openSourcesModal('tab-upload');
      });
    }

    const btnCfgImportJson = document.getElementById('btn-cfg-import-json');
    if (btnCfgImportJson && this.dom.fileInput) {
      btnCfgImportJson.addEventListener('click', () => {
        this.dom.fileInput.click();
      });
    }

    if (this.dom.btnCfgSyncAllSources) {
      this.dom.btnCfgSyncAllSources.addEventListener('click', () => {
        this.handleSyncAllSources();
      });
    }

    const btnCfgDeleteAllSources = document.getElementById('btn-cfg-delete-all-sources');
    if (btnCfgDeleteAllSources) {
      btnCfgDeleteAllSources.addEventListener('click', () => {
        this.handleDeleteAllSources();
      });
    }

    if (this.dom.navBtnSettings) {
      this.dom.navBtnSettings.addEventListener('click', () => {
        this.switchView('settings');
      });
    }

    if (this.dom.settingsCloseBtn) {
      this.dom.settingsCloseBtn.addEventListener('click', () => this.closeSettingsModal());
    }

    if (this.dom.settingsSaveBtn) {
      this.dom.settingsSaveBtn.addEventListener('click', () => this.saveSettingsFromForm());
    }

    if (this.dom.settingsModal) {
      this.dom.settingsModal.addEventListener('click', (e) => {
        if (e.target === this.dom.settingsModal) this.closeSettingsModal();
      });
    }

    if (this.dom.settingsTabsNav) {
      const sBtns = this.dom.settingsTabsNav.querySelectorAll('.tab-btn');
      sBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          this.switchSettingsTab(btn.dataset.tab);
        });
      });
    }

    // Botões Nativos do Windows Explorer para Selecionar Diretórios e Executáveis
    if (this.dom.btnBrowseDownloadDir) {
      this.dom.btnBrowseDownloadDir.addEventListener('click', async () => {
        const btn = this.dom.btnBrowseDownloadDir;
        const orig = btn.innerHTML;
        btn.innerHTML = '⏳ ...';
        btn.disabled = true;
        try {
          const folder = await this.pickFolder(this.currentLang === 'en-US' ? 'Select download folder' : 'Selecione a pasta padrão de downloads');
          if (folder) {
            const input = document.getElementById('cfg-download-dir');
            if (input) input.value = folder;
            if (this.dom.cfgDownloadDir) this.dom.cfgDownloadDir.value = folder;
          }
        } finally {
          btn.innerHTML = orig;
          btn.disabled = false;
        }
      });
    }

    if (this.dom.btnBrowseLocalExe) {
      this.dom.btnBrowseLocalExe.addEventListener('click', async () => {
        const btn = this.dom.btnBrowseLocalExe;
        const orig = btn.innerHTML;
        btn.innerHTML = '⏳ ...';
        btn.disabled = true;
        try {
          const file = await this.pickFile(this.currentLang === 'en-US' ? 'Select game executable' : 'Selecione o executável do jogo');
          if (file) {
            const exeInput = document.getElementById('game-local-executable');
            const titleInput = document.getElementById('game-local-title');
            const workdirInput = document.getElementById('game-local-workdir');
            if (exeInput) exeInput.value = file;
            if (this.dom.addGameExecutable) this.dom.addGameExecutable.value = file;
            if (titleInput && !titleInput.value) {
              const fileName = file.split(/[\\/]/).pop().replace(/\.[^.]+$/, '');
              titleInput.value = fileName;
              if (this.dom.addGameTitle) this.dom.addGameTitle.value = fileName;
            }
            if (workdirInput && !workdirInput.value) {
              const lastSlash = Math.max(file.lastIndexOf('\\'), file.lastIndexOf('/'));
              if (lastSlash > 0) {
                const folder = file.substring(0, lastSlash);
                workdirInput.value = folder;
                if (this.dom.addGameWorkdir) this.dom.addGameWorkdir.value = folder;
              }
            }
          }
        } finally {
          btn.innerHTML = orig;
          btn.disabled = false;
        }
      });
    }

    if (this.dom.btnBrowseLocalWorkdir) {
      this.dom.btnBrowseLocalWorkdir.addEventListener('click', async () => {
        const btn = this.dom.btnBrowseLocalWorkdir;
        const orig = btn.innerHTML;
        btn.innerHTML = '⏳ ...';
        btn.disabled = true;
        try {
          const folder = await this.pickFolder(this.currentLang === 'en-US' ? 'Select game working directory' : 'Selecione o diretório de trabalho do jogo');
          if (folder) {
            const workdirInput = document.getElementById('game-local-workdir');
            if (workdirInput) workdirInput.value = folder;
            if (this.dom.addGameWorkdir) this.dom.addGameWorkdir.value = folder;
          }
        } finally {
          btn.innerHTML = orig;
          btn.disabled = false;
        }
      });
    }

    document.querySelectorAll('[data-browse-for]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const targetId = btn.dataset.browseFor;
        const targetInput = document.getElementById(targetId);
        if (!targetInput) return;
        const orig = btn.innerHTML;
        btn.innerHTML = '⏳ ...';
        btn.disabled = true;
        try {
          const file = await this.pickFile(this.currentLang === 'en-US' ? 'Select emulator executable' : 'Selecione o executável do emulador');
          if (file) targetInput.value = file;
        } finally {
          btn.innerHTML = orig;
          btn.disabled = false;
        }
      });
    });

    if (this.dom.btnCfgSaveApiKey) {
      this.dom.btnCfgSaveApiKey.addEventListener('click', async () => {
        const key = this.dom.cfgSteamgridApiKey ? this.dom.cfgSteamgridApiKey.value.trim() : '';
        if (this.dom.steamgridApiKey) this.dom.steamgridApiKey.value = key;
        const ok = await this.saveConfig();
        if (ok && this.dom.cfgSteamgridApiKey) this.dom.cfgSteamgridApiKey.value = '';
      });
    }

    if (this.dom.btnCfgTestApiKey) {
      this.dom.btnCfgTestApiKey.addEventListener('click', () => {
        const key = this.dom.cfgSteamgridApiKey ? this.dom.cfgSteamgridApiKey.value.trim() : '';
        const cfgResultEl = document.getElementById('cfg-api-test-result');
        this.testApiKey(key, cfgResultEl);
      });
    }

    if (this.dom.btnExportBackup) {
      this.dom.btnExportBackup.addEventListener('click', () => this.exportBackup());
    }

    if (this.dom.btnImportBackup && this.dom.backupFileInput) {
      this.dom.btnImportBackup.addEventListener('click', () => this.dom.backupFileInput.click());
      this.dom.backupFileInput.addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (f) this.importBackup(f);
      });
    }

    if (this.dom.addGameCloseBtn) {
      this.dom.addGameCloseBtn.addEventListener('click', () => this.closeAddGameModal());
    }
    if (this.dom.addGameCancelBtn) {
      this.dom.addGameCancelBtn.addEventListener('click', () => this.closeAddGameModal());
    }
    if (this.dom.addGameSubmitBtn) {
      this.dom.addGameSubmitBtn.addEventListener('click', () => this.handleSaveGameForm());
    }

    const recompCloseBtn = document.getElementById('recomp-modal-close-btn');
    if (recompCloseBtn) recompCloseBtn.addEventListener('click', () => this.closeRecompSetupModal());
    const recompCancelBtn = document.getElementById('recomp-modal-cancel-btn');
    if (recompCancelBtn) recompCancelBtn.addEventListener('click', () => this.closeRecompSetupModal());

    const btnRecompBrowseRom = document.getElementById('btn-recomp-browse-rom');
    if (btnRecompBrowseRom) {
      btnRecompBrowseRom.addEventListener('click', async () => {
        const file = await this.pickFile(this.currentLang === 'en-US' ? 'Select original game ROM or file' : 'Selecione a ROM ou ficheiro original do jogo');
        if (file) {
          const input = document.getElementById('recomp-rom-path');
          if (input) input.value = file;
        }
      });
    }

    const btnRecompBrowseDest = document.getElementById('btn-recomp-browse-dest');
    if (btnRecompBrowseDest) {
      btnRecompBrowseDest.addEventListener('click', async () => {
        const folder = await this.pickFolder(this.currentLang === 'en-US' ? 'Select installation folder' : 'Selecione a pasta de instalação');
        if (folder) {
          const input = document.getElementById('recomp-install-path');
          if (input) input.value = folder;
        }
      });
    }

    const btnToggleLogs = document.getElementById('btn-toggle-recomp-logs');
    if (btnToggleLogs) {
      btnToggleLogs.addEventListener('click', () => {
        const terminalBox = document.getElementById('recomp-terminal-box');
        const chevron = document.getElementById('recomp-logs-chevron');
        if (terminalBox) {
          const isHidden = terminalBox.style.display === 'none';
          terminalBox.style.display = isHidden ? 'block' : 'none';
          if (chevron) chevron.textContent = isHidden ? '▼' : '▶';
        }
      });
    }

    const recompStartBtn = document.getElementById('recomp-modal-start-btn');
    if (recompStartBtn) {
      recompStartBtn.addEventListener('click', async () => {
        const game = this.activeRecompGame;
        if (!game) return;
        const isEn = this.currentLang === 'en-US';

        const romPath = (document.getElementById('recomp-rom-path')?.value || '').trim();
        const installPath = (document.getElementById('recomp-install-path')?.value || '').trim();

        if (!romPath) {
          this.showToast(isEn ? 'Please select your original game ROM / file first.' : 'Por favor selecione a ROM ou ficheiro original do jogo primeiro.', 'error');
          return;
        }

        recompStartBtn.disabled = true;
        recompStartBtn.innerHTML = `<span class="spinner" style="width:14px;height:14px;border-width:2px;"></span> ${isEn ? 'Installing Recomp...' : 'A Instalar Recomp...'}`;

        const progSec = document.getElementById('recomp-progress-section');
        const phaseEl = document.getElementById('recomp-status-phase');
        const detailsEl = document.getElementById('recomp-status-details');
        const pctEl = document.getElementById('recomp-status-percent');
        const fillEl = document.getElementById('recomp-progress-fill');
        const etaEl = document.getElementById('recomp-status-eta');
        const terminalEl = document.getElementById('recomp-terminal-box');
        const spinnerEl = document.getElementById('recomp-spinner');

        if (progSec) progSec.classList.remove('hidden');
        if (phaseEl) phaseEl.textContent = isEn ? 'Initializing recompilation...' : 'Iniciando recompilação...';
        if (detailsEl) detailsEl.textContent = isEn ? 'Setting up build environment...' : 'Configurando ambiente de build...';
        if (pctEl) pctEl.textContent = '10%';
        if (fillEl) fillEl.style.width = '10%';
        if (spinnerEl) {
          spinnerEl.classList.add('recomp-spinner');
          spinnerEl.innerHTML = azIcon('cpu', 20);
        }

        try {
          const builderUrl = game.builder_url || (game.uris && game.uris[0]) || '';
          const res = await apiFetch('/api/recomp/setup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              gameId: String(game.id),
              gameTitle: game.title,
              recompZipUrl: builderUrl,
              romFilePath: romPath,
              targetDir: installPath
            })
          });

          if (!res.ok) {
            const errJson = await res.json().catch(() => ({}));
            throw new Error(errJson.error || `HTTP ${res.status}`);
          }

          const data = await res.json();
          if (!data.success) throw new Error(data.error || 'Failed to complete recomp setup');

          if (data.ready || data.status === 'completed') {
            if (spinnerEl) {
              spinnerEl.classList.remove('recomp-spinner');
              spinnerEl.innerHTML = azIcon('check', 20);
            }
            if (phaseEl) phaseEl.textContent = isEn ? 'Recomp ready to play!' : 'Recomp pronto para jogar!';
            if (detailsEl) detailsEl.textContent = isEn ? 'Executable registered and ready.' : 'Executável configurado e pronto.';
            if (pctEl) pctEl.textContent = '100%';
            if (fillEl) fillEl.style.width = '100%';
            if (etaEl) etaEl.textContent = '';
            if (terminalEl) terminalEl.textContent = isEn ? 'Installation completed successfully!\nReady to play.' : 'Recompilação concluída com sucesso!\nExecutável configurado e pronto para jogar.';

            recompStartBtn.classList.add('hidden');
            const playBtn = document.getElementById('recomp-modal-play-btn');
            if (playBtn) {
              playBtn.classList.remove('hidden');
              playBtn.onclick = () => {
                this.closeRecompSetupModal();
                if (data.installation && data.installation.id) {
                  this.launchGame(data.installation.id);
                } else {
                  const inst = this.library.find(i => i.game_id === String(game.id) || (i.title && i.title.toLowerCase() === (game.title || '').toLowerCase()));
                  if (inst) this.launchGame(inst.id);
                }
              };
            }

            await this.loadLibrary();
            this.showToast(isEn ? `"${game.title}" installed successfully!` : `"${game.title}" instalado com sucesso!`, 'success');
          } else {
            // Compilação em andamento em segundo plano
            this.trackRecompProgress(game, installPath);
          }
        } catch (err) {
          console.error('[Recomp Setup Error]', err);
          if (phaseEl) phaseEl.textContent = isEn ? 'Installation Error' : 'Erro na Instalação';
          if (detailsEl) detailsEl.textContent = err.message;
          recompStartBtn.disabled = false;
          recompStartBtn.innerHTML = `${azIcon('zap', 14)} <span>${isEn ? 'Retry Installation' : 'Tentar Novamente'}</span>`;
          this.showToast(err.message, 'error');
        }
      });
    }

    const btnModalScan = document.getElementById('btn-modal-scan-games');
    if (btnModalScan) {
      btnModalScan.addEventListener('click', () => {
        this.closeAddGameModal();
        this.openScanModal();
      });
    }

    const scanModal = document.getElementById('scan-games-modal');
    const scanCloseBtn = document.getElementById('scan-modal-close-btn');
    const scanCancelBtn = document.getElementById('scan-modal-cancel-btn');
    const btnImportScanned = document.getElementById('btn-import-scanned-games');

    if (scanCloseBtn) scanCloseBtn.onclick = () => scanModal && scanModal.classList.add('hidden');
    if (scanCancelBtn) scanCancelBtn.onclick = () => scanModal && scanModal.classList.add('hidden');
    if (scanModal) {
      scanModal.addEventListener('click', (e) => {
        if (e.target === scanModal) scanModal.classList.add('hidden');
      });
    }
    if (btnImportScanned) {
      btnImportScanned.onclick = () => this.importSelectedScannedGames();
    }

    if (this.dom.btnFavorites) {
      this.dom.btnFavorites.addEventListener('click', () => {
        const profilesModal = document.getElementById('profiles-modal');
        if (profilesModal && !profilesModal.classList.contains('hidden')) {
          if (typeof this.closeProfilesModal === 'function') {
            this.closeProfilesModal();
          } else {
            profilesModal.classList.add('hidden');
          }
        }
        const sidebarProfileBtn = document.getElementById('sidebar-profile-btn');
        if (sidebarProfileBtn) sidebarProfileBtn.classList.remove('active');

        this.showOnlyFavorites = !this.showOnlyFavorites;
        if (this.showOnlyFavorites) {
          this.dom.btnFavorites.classList.add('active');
          if (this.dom.navBtnCatalog) this.dom.navBtnCatalog.classList.remove('active');
          if (this.dom.navBtnLibrary) this.dom.navBtnLibrary.classList.remove('active');
          this.currentView = 'catalog';
        } else {
          this.dom.btnFavorites.classList.remove('active');
          if (this.dom.navBtnCatalog) this.dom.navBtnCatalog.classList.add('active');
        }
        this.applyFiltersAndSort();
      });
    }

    this.dom.btnSync.addEventListener('click', () => this.syncRemoteData());

    // Atalhos de plataforma rápida na sidebar (se presentes)
    const quickPlatBtns = document.querySelectorAll('.quick-plat-btn');
    if (quickPlatBtns.length > 0) {
      quickPlatBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const plat = btn.dataset.platform;
          this.setPlatform(plat);
          quickPlatBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        });
      });
    }

    this.dom.container.addEventListener('click', e => {
      // Ações da Biblioteca Local (Fase 1)
      const launchBtn = e.target.closest('[data-action="launch-installed"]');
      if (launchBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.launchGame(launchBtn.dataset.instId);
        return;
      }

      const editInstBtn = e.target.closest('[data-action="edit-installed"]');
      if (editInstBtn) {
        e.preventDefault();
        e.stopPropagation();
        const instId = editInstBtn.dataset.instId;
        if (instId && instId.startsWith('fav_')) {
          const favGame = this.getGameById(instId.slice(4));
          this.openAddGameModal(null, favGame || { title: '' });
        } else {
          this.openAddGameModal(instId);
        }
        return;
      }

      const delInstBtn = e.target.closest('[data-action="delete-installed"]');
      if (delInstBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.handleDeleteInstalled(delInstBtn.dataset.instId);
        return;
      }

      const favInstBtn = e.target.closest('[data-action="toggle-fav-installed"]');
      if (favInstBtn) {
        e.preventDefault();
        e.stopPropagation();
        const favId = favInstBtn.dataset.gameId || favInstBtn.dataset.instId;
        this.toggleFavorite(favId);
        if (this.currentView === 'library') {
          this.renderLibraryView();
        }
        return;
      }

      const openFolderBtn = e.target.closest('[data-action="open-folder"]');
      if (openFolderBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.openFolder(openFolderBtn.dataset.path);
        return;
      }

      const dlLibTorBtn = e.target.closest('[data-action="download-lib-torrent"]');
      if (dlLibTorBtn) {
        e.preventDefault();
        e.stopPropagation();
        const inst = this.library.find(i => i.id === dlLibTorBtn.dataset.instId);
        if (inst && inst.uris) {
          const mag = inst.uris.find(u => u.startsWith('magnet:'));
          if (mag) {
            const fakeGame = { id: inst.game_id || inst.id, title: inst.title, platform: inst.platform, uris: inst.uris };
            this.startTorrentDownload(fakeGame, mag);
          }
        }
        return;
      }

      const dlLibDirBtn = e.target.closest('[data-action="download-lib-direct"]');
      if (dlLibDirBtn) {
        e.preventDefault();
        e.stopPropagation();
        const inst = this.library.find(i => i.id === dlLibDirBtn.dataset.instId);
        if (inst && inst.uris) {
          const ddl = inst.uris.find(u => !u.startsWith('magnet:'));
          if (ddl) {
            const fakeGame = { id: inst.game_id || inst.id, title: inst.title, platform: inst.platform, uris: inst.uris };
            this.startDownload(fakeGame, ddl);
          }
        }
        return;
      }

      const emptyOpen = e.target.closest('#btn-empty-open-sources');
      if (emptyOpen) {
        e.stopPropagation();
        this.openSourcesModal('tab-upload');
        return;
      }

      const checkbox = e.target.closest('.card-checkbox');
      if (checkbox) {
        const id = checkbox.dataset.id;
        if (checkbox.checked) this.selectedGames.add(id);
        else this.selectedGames.delete(id);
        this.updateBatchBar();
        return;
      }

      const copyBtn = e.target.closest('[data-action="copy-link"]');
      if (copyBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.copyToClipboard(copyBtn.dataset.link, 'Link copiado para a área de transferência!');
        return;
      }

      const favBtn = e.target.closest('[data-action="toggle-fav"]');
      if (favBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.toggleFavorite(favBtn.dataset.id);
        return;
      }

      const dlTorrentBtn = e.target.closest('[data-action="download-torrent"]');
      if (dlTorrentBtn) {
        e.preventDefault();
        e.stopPropagation();
        const game = this.getGameById(dlTorrentBtn.dataset.id);
        if (game) {
          const mag = game.uris.find(u => u.startsWith('magnet:'));
          if (mag) this.startTorrentDownload(game, mag);
        }
        return;
      }

      const dlDirectBtn = e.target.closest('[data-action="download-direct"]');
      if (dlDirectBtn) {
        e.preventDefault();
        e.stopPropagation();
        const game = this.getGameById(dlDirectBtn.dataset.id);
        if (game) {
          const ddl = (game.uris || []).find(u => !u.startsWith('magnet:')) || game.primaryUri;
          if (ddl) this.startDownload(game, ddl);
        }
        return;
      }

      const setupRecompBtn = e.target.closest('[data-action="setup-recomp"]');
      if (setupRecompBtn) {
        e.preventDefault();
        e.stopPropagation();
        const game = this.getGameById(setupRecompBtn.dataset.id);
        if (game) this.openRecompSetupModal(game);
        return;
      }

      const gotoCatTarget = e.target.closest('[data-action="goto-catalog"], #btn-empty-goto-catalog, #btn-open-catalog-from-dl');
      if (gotoCatTarget) {
        e.preventDefault();
        e.stopPropagation();
        this.switchView('catalog');
        return;
      }

      const detailsTarget = e.target.closest('[data-action="view-details"]');
      if (detailsTarget) {
        e.preventDefault();
        this.openModal(detailsTarget.dataset.id);
        return;
      }
    });

    this.dom.btnBatchClear.addEventListener('click', () => {
      this.selectedGames.clear();
      this.render();
    });

    this.dom.btnBatchCopy.addEventListener('click', () => {
      const links = Array.from(this.selectedGames).map(id => this.getGameById(id)?.primaryUri).filter(Boolean);
      if (links.length === 0) return;
      this.copyToClipboard(links.join('\n\n'), `${links.length} links copiados!`);
    });

    this.dom.btnBatchExport.addEventListener('click', () => {
      const selected = Array.from(this.selectedGames).map(id => this.getGameById(id)).filter(Boolean);
      if (selected.length === 0) return;
      const textContent = selected
        .map(g => `[${g.platform.toUpperCase()}] [${g.sourceName}] ${g.title}\nTamanho: ${g.fileSize}\nLink: ${g.primaryUri}\n----------------------------------`)
        .join('\n\n');
      this.downloadTextFile(textContent, `GameLinker-Lista-${selected.length}-jogos.txt`);
      this.showToast(`${selected.length} jogos exportados para arquivo de texto.`);
    });

    this.dom.modalCloseBtn.addEventListener('click', () => this.closeModal());
    this.dom.modal.addEventListener('click', e => {
      if (e.target === this.dom.modal) this.closeModal();
    });

    this.dom.modalCopyPrimaryLink.addEventListener('click', () => {
      const game = this.activeModalGame;
      if (game && game.primaryUri) this.copyToClipboard(game.primaryUri, 'Link copiado!');
    });

    this.dom.btnCloseStatus.addEventListener('click', () => {
      this.dom.statusBar.classList.add('hidden');
    });
  }

GameLinkerApp.prototype.initTauriListeners = async function() {
    if (window.__TAURI__ && window.__TAURI__.event) {
      try {
        await window.__TAURI__.event.listen('game://session-started', (event) => {
          const payload = event.payload || {};
          const { sessionId, installationId } = payload;
          if (!this.tauriRunningSessions) this.tauriRunningSessions = new Set();
          if (installationId) {
            this.tauriRunningSessions.add(installationId);
            this.runningSessions.set(installationId, sessionId);
          }
          this.showToast('Jogo em execução no Windows!', 'success');
          if (this.currentView === 'library') this.renderLibraryView();
        });

        await window.__TAURI__.event.listen('game://session-ended', async (event) => {
          const payload = event.payload || {};
          const { installationId, durationSeconds, totalPlayTimeSeconds } = payload;
          if (installationId) {
            this.tauriRunningSessions?.delete(installationId);
            this.runningSessions.delete(installationId);
          }
          this.stopAchievementMonitor();
          apiFetch('/api/discord/presence', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ active: false })
          }).catch(() => {});
          
          const target = this.library.find(i => i.id === installationId);
          if (target) {
            if (typeof totalPlayTimeSeconds === 'number' && totalPlayTimeSeconds > 0) {
              target.total_play_time_seconds = totalPlayTimeSeconds;
            } else {
              target.total_play_time_seconds = (target.total_play_time_seconds || 0) + (durationSeconds || 0);
            }
            target.last_played_at = new Date().toISOString();
            target.status = 'ready';
            await this.saveInstallation(target);
          }

          const mins = Math.max(1, Math.round((durationSeconds || 0) / 60));
          const playtimeLabel = target ? this.formatPlaytime(target.total_play_time_seconds) : '';
          this.showToast(`Sessão finalizada (+${mins} min jogados). ${playtimeLabel ? 'Tempo total: ' + playtimeLabel : ''}`, 'info');
          if (target) this.autoSyncGameSaveOnExit?.(target);
          if (this.settings?.closeOnLaunch && window.__TAURI__?.core) {
            window.__TAURI__.core.invoke('app_show_from_tray').catch(() => {});
          }
          await this.loadLibrary();
        });

        await window.__TAURI__.event.listen('library://updated', () => {
          this.loadLibrary();
        });

        // Eventos do Motor de Downloads Nativo (Agente 3)
        await window.__TAURI__.event.listen('download://progress', (event) => {
          const p = event.payload || {};
          const task = this.downloads.find(t => t.id === p.id);
          if (task) {
            task.downloaded_bytes = p.downloadedBytes;
            task.total_bytes = p.totalBytes;
            task.speed_bytes_per_sec = p.speedBytesPerSec;
            task.progress_percent = p.progressPercent;
            // Não reverter um download pausado quando chega um evento de progresso atrasado.
            if (task.status !== 'paused') task.status = 'downloading';
            this.updateDownloadsBadge();
            this.updateLiveNetworkMetrics?.(false);
            if (this.currentView === 'downloads') this.updateDownloadCardDOM(task);
          }
        });

        await window.__TAURI__.event.listen('download://completed', (event) => {
          const p = event.payload || {};
          const task = this.downloads.find(t => t.id === p.id);
          if (task) {
            task.status = 'completed';
            task.progress_percent = 100;
            task.speed_bytes_per_sec = 0;
            if (p.filePath) task.file_path = p.filePath;
            this.updateDownloadsBadge();
            if (this.currentView === 'downloads') this.renderDownloadsView();
            this.showToast(`Download de "${task.title}" concluído com sucesso!`, 'success');
            this.handlePostDownloadCompleted(task);
          }
        });

        await window.__TAURI__.event.listen('download://error', (event) => {
          const p = event.payload || {};
          const task = this.downloads.find(t => t.id === p.id);
          if (task) {
            task.status = 'error';
            task.error_message = p.error;
            this.updateDownloadsBadge();
            if (this.currentView === 'downloads') this.renderDownloadsView();
            this.showToast(`Erro no download "${task.title}": ${p.error}`, 'error');
          }
        });

        await window.__TAURI__.event.listen('download://cancelled', (event) => {
          const p = event.payload || {};
          const idx = this.downloads.findIndex(t => t.id === p.id);
          if (idx >= 0) {
            const removed = this.downloads.splice(idx, 1)[0];
            this.updateDownloadsBadge();
            if (this.currentView === 'downloads') this.renderDownloadsView();
            this.showToast(`Download de "${removed.title}" cancelado.`);
          }
        });
      } catch (err) {
        console.warn('[Tauri IPC Listen Error]', err);
      }
    }
  }

GameLinkerApp.prototype.switchView = function(viewName) {
    if (viewName !== 'settings' && this.dom.settingsModal && !this.dom.settingsModal.classList.contains('hidden')) {
      this.closeSettingsModal();
    }
    if (this.dom.modal && !this.dom.modal.classList.contains('hidden')) {
      this.closeModal();
    }
    const profilesModal = document.getElementById('profiles-modal');
    if (profilesModal && !profilesModal.classList.contains('hidden')) {
      if (typeof this.closeProfilesModal === 'function') {
        this.closeProfilesModal();
      } else {
        profilesModal.classList.add('hidden');
      }
    }
    const sidebarProfileBtn = document.getElementById('sidebar-profile-btn');
    if (sidebarProfileBtn) sidebarProfileBtn.classList.remove('active');

    this.currentView = viewName;
    if (this.dom.navBtnHome) this.dom.navBtnHome.classList.remove('active');
    if (this.dom.navBtnCatalog) this.dom.navBtnCatalog.classList.remove('active');
    if (this.dom.btnFavorites) this.dom.btnFavorites.classList.remove('active');
    if (this.dom.navBtnLibrary) this.dom.navBtnLibrary.classList.remove('active');
    if (this.dom.navBtnDownloads) this.dom.navBtnDownloads.classList.remove('active');
    if (this.dom.navBtnSettings) this.dom.navBtnSettings.classList.remove('active');

    if (this.dom.viewToggle) {
      if (viewName === 'downloads') {
        this.dom.viewToggle.classList.add('hidden');
      } else {
        this.dom.viewToggle.classList.remove('hidden');
      }
    }

    const filterSec = document.querySelector('.launcher-filter-section');
    const isEn = this.currentLang === 'en-US';

    if (this.dom.resultsSummary) {
      const catalogQuickBar = document.getElementById('catalog-quick-bar');
    if (catalogQuickBar) {
      catalogQuickBar.classList.toggle('hidden', viewName !== 'catalog');
    }

    if (viewName === 'home') {
        const total = (this.allGames || []).length;
        this.dom.resultsSummary.textContent = isEn ? `${total.toLocaleString('en-US')} games available` : `${total.toLocaleString('pt-BR')} jogos disponíveis`;
      } else if (viewName === 'library') {
        const total = (this.library || []).length;
        this.dom.resultsSummary.textContent = isEn ? `${total.toLocaleString('en-US')} items in library` : `${total.toLocaleString('pt-BR')} itens na biblioteca`;
      } else if (viewName === 'downloads') {
        const total = (this.torrentTasks || []).length;
        this.dom.resultsSummary.textContent = isEn ? `${total.toLocaleString('en-US')} downloads in queue` : `${total.toLocaleString('pt-BR')} downloads na fila`;
      }
    }

    if (this.dom.searchInput) {
      if (viewName === 'downloads') {
        this.dom.searchInput.placeholder = this.currentLang === 'en-US' ? 'Search in downloads & queue...' : 'Pesquisar nos downloads em andamento ou concluídos...';
        this.dom.searchInput.value = this.downloadsSearchQuery || '';
      } else if (viewName === 'library') {
        this.dom.searchInput.placeholder = this.currentLang === 'en-US' ? 'Search in library...' : 'Pesquisar jogos na biblioteca...';
        this.dom.searchInput.value = this.librarySearch || '';
      } else {
        this.dom.searchInput.placeholder = this.t('searchPlaceholder');
        this.dom.searchInput.value = this.searchQuery || '';
      }
      const hasText = !!this.dom.searchInput.value;
      if (this.dom.btnClearSearch) {
        this.dom.btnClearSearch.classList.toggle('hidden', !hasText);
      }
      const group = this.dom.searchInput.closest('.search-input-group');
      if (group) group.classList.toggle('has-text', hasText);
    }

    const catalogQuickBar = document.getElementById('catalog-quick-bar');
    if (catalogQuickBar) {
      catalogQuickBar.classList.toggle('hidden', viewName !== 'catalog');
    }

    if (viewName === 'home') {
      if (this.dom.navBtnHome) this.dom.navBtnHome.classList.add('active');
      if (filterSec) filterSec.classList.add('hidden');
      if (this.dom.paginationContainer) this.dom.paginationContainer.innerHTML = '';
      this.renderHomeView();
    } else if (viewName === 'library') {
      if (this.dom.navBtnLibrary) this.dom.navBtnLibrary.classList.add('active');
      if (filterSec) filterSec.classList.add('hidden');
      if (this.dom.paginationContainer) this.dom.paginationContainer.innerHTML = '';
      this.renderLibraryView();
    } else if (viewName === 'downloads') {
      if (this.dom.navBtnDownloads) this.dom.navBtnDownloads.classList.add('active');
      if (filterSec) filterSec.classList.add('hidden');
      if (this.dom.paginationContainer) this.dom.paginationContainer.innerHTML = '';
      this.renderDownloadsView();
    } else if (viewName === 'settings') {
      if (this.dom.navBtnSettings) this.dom.navBtnSettings.classList.add('active');
      if (filterSec) filterSec.classList.add('hidden');
      if (this.dom.paginationContainer) this.dom.paginationContainer.innerHTML = '';
      this.openSettingsModal();
    } else {
      if (this.dom.navBtnCatalog) this.dom.navBtnCatalog.classList.add('active');
      if (filterSec) filterSec.classList.remove('hidden');
      this.applyFiltersAndSort();
    }
  }

GameLinkerApp.prototype.resolveEmulatorForInstallation = function(inst) {
    if (!inst || !inst.executable_path) return null;
    const isRom = /\.(iso|bin|cue|chd|cso|nsp|xci|z64|n64|v64|sfc|smc|gba|pkg|wbfs|rvz)$/i.test(inst.executable_path);
    if (!isRom) return null;

    const plat = (inst.platform || '').toLowerCase();
    const ext = (inst.executable_path.split('.').pop() || '').toLowerCase();
    let emuKey = null;
    if (plat === 'ps1' || plat === 'psx') emuKey = 'ps1';
    else if (plat === 'ps2') emuKey = 'ps2';
    else if (plat === 'ps3') emuKey = 'ps3';
    else if (plat === 'ns' || plat === 'switch') emuKey = 'switch';
    else if (['snes', 'gba', 'n64', 'nes', 'retro'].includes(plat)) emuKey = 'snes';
    else if (['nsp', 'xci'].includes(ext)) emuKey = 'switch';
    else if (['z64', 'n64', 'v64', 'sfc', 'smc', 'gba'].includes(ext)) emuKey = 'snes';
    else if (['chd', 'cso', 'iso', 'bin', 'cue'].includes(ext)) emuKey = 'ps2';

    if (!emuKey) return null;
    const emuPath = this.settings?.emulators?.[emuKey] || '';
    const defaultArgs = { ps1: '-batch -fullscreen', ps2: '-batch -fullscreen', ps3: '--no-gui', switch: '--fullscreen', snes: '-f' };
    const emuArgs = this.settings?.emulatorArgs?.[emuKey] ?? defaultArgs[emuKey] ?? '';
    return { emuKey, emuPath, emuArgs };
  }

GameLinkerApp.prototype.launchGame = async function(installationId) {
    const inst = this.library.find(i => i.id === installationId);
    if (!inst) return;
    const isEn = this.currentLang === 'en-US';

    if (this.runningSessions.has(installationId)) {
      // Já está em execução: solicitar encerramento seguro
      return this.killGame(installationId);
    }

    const emuInfo = this.resolveEmulatorForInstallation(inst);
    if (emuInfo && !emuInfo.emuPath) {
      this.showToast(
        isEn
          ? `Configure the ${emuInfo.emuKey.toUpperCase()} emulator path in Settings to launch this ROM.`
          : `Configure o caminho do emulador (${emuInfo.emuKey.toUpperCase()}) nas Definições para iniciar esta ROM.`,
        'warning'
      );
      this.openSettingsModal('tab-cfg-emulators');
      return;
    }

    const notifyLaunchSuccess = () => {
      this.startAchievementMonitor(inst);
      this.startRunningSessionsMonitor?.();
      apiFetch('/api/discord/presence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: true, title: inst.title, platform: inst.platform || 'PC', startTime: Date.now() })
      }).catch(() => {});
      if (this.settings?.closeOnLaunch && window.__TAURI__?.core) {
        window.__TAURI__.core.invoke('app_hide_to_tray').catch(() => {});
      }
      if (this.currentView === 'library') this.renderLibraryView();
    };

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        this.showToast(`Iniciando ${inst.title}...`, 'info');
        await this.autoSyncGameSaveBeforeLaunch(inst);
        const session = await window.__TAURI__.core.invoke('launch_game', {
          id: installationId,
          emulatorPath: emuInfo ? emuInfo.emuPath : null,
          emulatorArgs: emuInfo ? emuInfo.emuArgs : null
        });
        if (!this.tauriRunningSessions) this.tauriRunningSessions = new Set();
        this.tauriRunningSessions.add(installationId);
        this.runningSessions.set(installationId, session.id);
        notifyLaunchSuccess();
      } catch (e) {
        this.showToast(`Falha ao iniciar jogo: ${e}`, 'error');
      }
    } else {
      try {
        this.showToast(`Iniciando ${inst.title}...`, 'info');
        await this.autoSyncGameSaveBeforeLaunch(inst);
        const res = await apiFetch('/api/library/launch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: installationId,
            emulatorPath: emuInfo ? emuInfo.emuPath : null,
            emulatorArgs: emuInfo ? emuInfo.emuArgs : null
          })
        });
        const data = await res.json();
        if (data.success) {
          this.runningSessions.set(installationId, `sess_${data.pid}`);
          notifyLaunchSuccess();
        } else {
          this.showToast(data.error || 'Falha ao iniciar jogo', 'error');
        }
      } catch (e) {
        this.showToast(`Falha ao iniciar processo: ${e.message}`, 'error');
      }
    }
  }

GameLinkerApp.prototype.killGame = async function(installationId) {
    const sessionId = this.runningSessions.get(installationId);
    if (!sessionId) return;
    const isEn = this.currentLang === 'en-US';
    this.stopAchievementMonitor();
    apiFetch('/api/discord/presence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: false })
    }).catch(() => {});
    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('kill_game', { sessionId });
        this.tauriRunningSessions?.delete(installationId);
        this.runningSessions.delete(installationId);
        this.showToast(isEn ? 'Game process ended successfully.' : 'Processo do jogo encerrado com sucesso.', 'info');
        if (this.currentView === 'library') this.renderLibraryView();
      } catch (e) {
        this.showToast(isEn ? `Failed to end process: ${e}` : `Erro ao encerrar processo: ${e}`, 'error');
      }
    } else {
      try {
        const pid = sessionId.startsWith('sess_') ? sessionId.replace('sess_', '') : null;
        const res = await apiFetch('/api/library/kill', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: installationId, pid: pid })
        });
        const data = await res.json();
        if (data.success) {
          this.runningSessions.delete(installationId);
          this.showToast(isEn ? 'Game process ended successfully.' : 'Processo do jogo encerrado com sucesso.', 'info');
          if (this.currentView === 'library') this.renderLibraryView();
        } else {
          this.showToast(data.error || (isEn ? 'Error ending process' : 'Erro ao encerrar processo'), 'error');
        }
      } catch (e) {
        this.showToast(isEn ? `Error ending process: ${e.message}` : `Erro ao encerrar processo: ${e.message}`, 'error');
      }
    }
  };

  GameLinkerApp.prototype.startAchievementMonitor = function(inst) {
    this.stopAchievementMonitor(false);
    if (!inst) return;

    const poll = async () => {
      try {
        const q = new URLSearchParams({
          title: inst.title || '',
          appId: inst.steam_appid || inst.appId || '',
          executablePath: inst.executable_path || '',
          workingDir: inst.working_dir || '',
          platform: inst.platform || ''
        });
        const res = await apiFetch(`/api/game-achievements/check-recent?${q.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (data.hasNew && Array.isArray(data.newlyUnlocked)) {
            data.newlyUnlocked.forEach(a => {
              if (typeof this.playAchievementChime === 'function') this.playAchievementChime();
              this.showToast(`Conquista Desbloqueada: ${a.displayName || a.name}! (+${a.xp || 50} XP)`, 'success');
            });
            if (typeof this.updateProfileTopbarUI === 'function') this.updateProfileTopbarUI();
            if (this.modalAchievements && inst.title === this.activeModalGame?.title) {
              this.loadModalGameAchievements(inst);
            }
          }
        }
      } catch {}
    };

    this.achievementPollInterval = setInterval(poll, 7000);
    setTimeout(poll, 2500);
  };

  GameLinkerApp.prototype.scheduleGoogleAccountPush = function() {
    try { localStorage.setItem('azmeus_account_dirty', '1'); } catch {}
    if (this._googleAccountPushTimer) clearTimeout(this._googleAccountPushTimer);
    this._googleAccountPushTimer = setTimeout(() => {
      this.syncGoogleAccountWithDrive('push').catch(() => {});
    }, 3000);
  };

  GameLinkerApp.prototype.syncGoogleAccountWithDrive = async function(mode = 'startup') {
    try {
      const isDirty = (() => { try { return localStorage.getItem('azmeus_account_dirty') === '1'; } catch { return false; } })();
      const effectiveMode = (mode === 'startup' && isDirty) ? 'push' : mode;
      const prefs = {
        language: this.settings?.language || this.currentLang || 'pt-BR',
        theme: this.settings?.theme || 'azmeus-v2',
        closeOnLaunch: !!this.settings?.closeOnLaunch,
        autoExtract: this.settings?.autoExtract !== false,
        neverSeed: !!this.settings?.neverSeed,
        maxDownloadKBps: Number(this.settings?.maxDownloadKBps) || 0,
        maxUploadKBps: Number(this.settings?.maxUploadKBps) || 0,
        companionEnabled: !!this.settings?.companionEnabled,
        favorites: Array.isArray(this.favorites) ? this.favorites : (this.favorites instanceof Set ? Array.from(this.favorites) : [])
      };
      const res = await apiFetch('/api/auth/google/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: effectiveMode, preferences: prefs }),
        timeoutMs: 15000
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data.success && data.synced) {
        try { localStorage.removeItem('azmeus_account_dirty'); } catch {}
        if (data.appliedRemotePreferences && data.preferences) {
          const rp = data.preferences;
          this.settings = { ...this.settings, ...rp };
          this.saveSettings?.(this.settings);
          if (rp.theme && this.applyTheme) this.applyTheme(rp.theme);
          if (rp.language && rp.language !== this.currentLang && this.setLanguage) this.setLanguage(rp.language);
          if (Array.isArray(rp.favorites)) {
            this.favorites = new Set(rp.favorites);
            localStorage.setItem('gamelinker_favorites', JSON.stringify(rp.favorites));
          }
        }
        if (Array.isArray(data.newSourceIds) && data.newSourceIds.length > 0) {
          Promise.all(
            data.newSourceIds.map(sid => apiFetch(`/api/sources/${encodeURIComponent(sid)}/sync`, { method: 'POST', timeoutMs: 30000 }).catch(() => {}))
          ).then(() => {
            this.loadSourcesList?.();
            this.loadData?.();
          }).catch(() => {});
        }
        if (mode === 'startup') {
          await this.loadLibrary?.();
          await this.refreshProfilesData?.();
        }
      }
      return data;
    } catch {
      return null;
    }
  };

  GameLinkerApp.prototype.flushPendingCloudSyncOnStartup = async function() {
    try {
      const res = await apiFetch('/api/cloud/queue/flush', { method: 'POST', timeoutMs: 30000 });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (data.success && data.flushed > 0) {
        const isEn = this.currentLang === 'en-US';
        this.showToast(
          isEn
            ? `${data.flushed} queued cloud save(s) synced automatically!`
            : `${data.flushed} save(s) pendente(s) sincronizado(s) na nuvem automaticamente!`,
          'success'
        );
      }
    } catch {}
  };

  GameLinkerApp.prototype.autoSyncGameSaveBeforeLaunch = async function(inst) {
    if (!inst || !inst.id) return;
    try {
      const accRes = await apiFetch('/api/cloud/accounts', { timeoutMs: 3000 });
      if (!accRes.ok) return;
      const accData = await accRes.json();
      if (accData.settings?.checkBeforeLaunch === false || !Array.isArray(accData.accounts) || accData.accounts.length === 0) return;

      let savePath = '';
      try {
        const detRes = await apiFetch(`/api/saves/detect?title=${encodeURIComponent(inst.title || '')}&gameId=${encodeURIComponent(inst.id)}&workingDir=${encodeURIComponent(inst.working_dir || '')}&exePath=${encodeURIComponent(inst.executable_path || '')}`, { timeoutMs: 3000 });
        if (detRes.ok) {
          const detData = await detRes.json();
          savePath = (typeof detData.primarySavePath === 'string' ? detData.primarySavePath : detData.primarySavePath?.path) || '';
        }
      } catch {}

      const syncRes = await apiFetch('/api/saves/cloud/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: inst.id, title: inst.title || inst.id, savePath, resolution: 'auto' }),
        timeoutMs: 45000
      });
      const syncData = await syncRes.json().catch(() => ({}));
      const isEn = this.currentLang === 'en-US';
      if (syncRes.status === 409 || syncData.conflict) {
        this.showToast(
          isEn
            ? `Save conflict for "${inst.title}" (local vs cloud). Open Cloud Saves to choose which version to keep.`
            : `Conflito de save em "${inst.title}" (local vs nuvem). Abra Cloud Saves para escolher qual versão manter.`,
          'warning'
        );
      } else if (syncData.success && syncData.pulled > 0) {
        this.showToast(isEn ? `Save for "${inst.title}" downloaded from cloud before launch!` : `Save de "${inst.title}" transferido da nuvem antes de iniciar!`, 'success');
      }
    } catch {}
  };

  GameLinkerApp.prototype.autoSyncGameSaveOnExit = async function(inst) {
    if (!inst || !inst.id) return;
    try {
      const accRes = await apiFetch('/api/cloud/accounts');
      if (!accRes.ok) return;
      const accData = await accRes.json();
      if (accData.settings?.autoSyncOnExit === false || !Array.isArray(accData.accounts) || accData.accounts.length === 0) return;

      let savePath = '';
      try {
        const detRes = await apiFetch(`/api/saves/detect?title=${encodeURIComponent(inst.title || '')}&gameId=${encodeURIComponent(inst.id)}&workingDir=${encodeURIComponent(inst.working_dir || '')}&exePath=${encodeURIComponent(inst.executable_path || '')}`);
        if (detRes.ok) {
          const detData = await detRes.json();
          savePath = (typeof detData.primarySavePath === 'string' ? detData.primarySavePath : detData.primarySavePath?.path) || '';
        }
      } catch {}

      if (savePath) {
        await apiFetch('/api/saves/backup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: inst.id, title: inst.title || inst.id, savePath })
        }).catch(() => {});
      }

      const syncRes = await apiFetch('/api/saves/cloud/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: inst.id, title: inst.title || inst.id, savePath, resolution: 'auto' }),
        timeoutMs: 45000
      });
      const syncData = await syncRes.json().catch(() => ({}));
      const isEn = this.currentLang === 'en-US';
      if (syncRes.status === 409 || syncData.conflict) {
        this.showToast(
          isEn
            ? `Save conflict on exit for "${inst.title}". Open Cloud Saves to resolve without losing progress.`
            : `Conflito de save ao fechar "${inst.title}". Abra Cloud Saves para resolver sem perder progresso.`,
          'warning'
        );
      } else if (syncData.success && syncData.pushed > 0) {
        this.showToast(isEn ? `Save for "${inst.title}" synced to cloud!` : `Save de "${inst.title}" sincronizado na nuvem!`, 'success');
      }
    } catch {}
  };

  GameLinkerApp.prototype.stopAchievementMonitor = async function(runFinalScan = true) {
    if (this.achievementPollInterval) {
      clearInterval(this.achievementPollInterval);
      this.achievementPollInterval = null;
    }
    if (!runFinalScan) return;
    try {
      const res = await apiFetch('/api/game-achievements/scan', { method: 'POST' });
      const data = await res.json();
      if (data.newlyUnlocked && data.newlyUnlocked.length > 0) {
        if (typeof this.playAchievementChime === 'function') this.playAchievementChime();
        this.showToast(`${data.newlyUnlocked.length} Conquista(s) Sincronizada(s) no encerramento do jogo!`, 'success');
        if (typeof this.updateProfileTopbarUI === 'function') this.updateProfileTopbarUI();
      }
    } catch {}
  };

GameLinkerApp.prototype.openFolder = async function(path) {
    if (!path) return;
    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('open_folder', { path });
      } catch (e) {
        this.showToast(`Erro ao abrir pasta: ${e}`, 'error');
      }
    } else {
      this.showToast(`Caminho da pasta: ${path}`, 'info');
    }
  }

GameLinkerApp.prototype.startRunningSessionsMonitor = function() {
    if (this._runningMonitorTimer) clearTimeout(this._runningMonitorTimer);
    if (this._runningMonitorInterval) clearInterval(this._runningMonitorInterval);
    if (!this.runningSessions) this.runningSessions = new Map();

    const checkStatus = async () => {
      if (document.hidden && (!this.runningSessions || this.runningSessions.size === 0) && !this.activeModalGame) {
        return;
      }
      try {
        const res = await apiFetch('/api/library/running-status');
        if (!res.ok) return;
        const data = await res.json();
        const activeList = data.running || [];
        
        const tauriTracked = this.tauriRunningSessions || new Set();
        const prevNodeIds = Array.from(this.runningSessions.keys()).filter(id => !tauriTracked.has(id));
        const currentActiveIds = new Set(activeList.map(r => r.id));
        // Preserve Tauri-launched sessions (managed natively via game://session-ended)
        for (const id of prevNodeIds) {
          if (!currentActiveIds.has(id)) {
            this.runningSessions.delete(id);
            const exitedInst = this.library.find(i => i.id === id);
            if (exitedInst) this.autoSyncGameSaveOnExit?.(exitedInst);
          }
        }
        for (const item of activeList) {
          if (!tauriTracked.has(item.id)) {
            this.runningSessions.set(item.id, item);
          }
        }

        // Se o modal de detalhes estiver aberto, atualizar botões dinamicamente
        if (this.activeModalGame) {
          const gameId = this.activeModalGame.id;
          const isRunning = this.runningSessions.has(gameId);
          const playBtn = document.getElementById('modal-play-game-btn');
          const killBtn = document.getElementById('modal-kill-game-btn');
          const isEn = this.currentLang === 'en-US';

          if (playBtn) {
            if (isRunning) {
              const session = this.runningSessions.get(gameId);
              const elapsed = typeof session === 'object' && session && typeof session.elapsedSeconds === 'number' ? session.elapsedSeconds : null;
              const mins = elapsed !== null ? Math.floor(elapsed / 60) : 0;
              const secs = elapsed !== null ? elapsed % 60 : 0;
              const timeStr = elapsed !== null ? ` (${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')})` : '';
              playBtn.innerHTML = `<span class="status-dot-sm running"></span> <span>${isEn ? 'Running' : 'Em Execução'}${timeStr}</span>`;
              playBtn.classList.remove('hidden');
              playBtn.classList.add('btn-running');
            } else {
              playBtn.classList.remove('btn-running');
              if (this.isGameInstalled(this.activeModalGame)) {
                playBtn.innerHTML = `${azIcon('play', 14)} <span>${isEn ? 'Play Now' : 'Jogar Agora'}</span>`;
                playBtn.classList.remove('hidden');
              }
            }
          }

          if (killBtn) {
            if (isRunning) {
              killBtn.classList.remove('hidden');
              killBtn.onclick = () => this.killGame(gameId);
            } else {
              killBtn.classList.add('hidden');
            }
          }
        }
      } catch (err) {}
    };

    const scheduleNext = () => {
      const hasActive = (this.runningSessions && this.runningSessions.size > 0);
      if (!hasActive && !this.activeModalGame) {
        this._runningMonitorTimer = null;
        return; // Dorme sem polling quando não há jogos em execução; reativa ao lançar jogo
      }
      const delay = hasActive ? 2500 : 12000;
      this._runningMonitorTimer = setTimeout(async () => {
        await checkStatus();
        scheduleNext();
      }, delay);
    };

    checkStatus().then(() => scheduleNext());
  }

GameLinkerApp.prototype.refreshDiskSpaceWidget = async function() {
    try {
      const res = await apiFetch('/api/disk-space');
      if (!res.ok) return;
      const data = await res.json();
      const lblEl = document.getElementById('sidebar-disk-label');
      const freeEl = document.getElementById('sidebar-disk-free');
      const fillEl = document.getElementById('sidebar-disk-fill');
      if (lblEl && data.drive) lblEl.textContent = data.drive;
      if (freeEl && data.freeBytes > 0) {
        const gb = data.freeBytes / (1024 * 1024 * 1024);
        const label = gb >= 1024 ? `${(gb / 1024).toFixed(2)} TB free` : `${Math.round(gb)} GB free`;
        freeEl.textContent = label;
      }
      if (fillEl && typeof data.usedPct === 'number') {
        fillEl.style.width = `${Math.max(5, Math.min(100, data.usedPct))}%`;
      }
    } catch {}
  }

GameLinkerApp.prototype.applyTheme = function(themeName) {
    const allowed = new Set(['azmeus-v2', 'azmeus-default', 'first-design', 'obsidian', 'neon-violet']);
    // Migrate legacy 'oled' default to the new principal design ('azmeus-v2')
    const normalized = themeName === 'oled' ? 'azmeus-v2' : themeName;
    const chosen = allowed.has(normalized) ? normalized : 'azmeus-v2';
    if (chosen === 'azmeus-v2') {
      document.body.removeAttribute('data-theme');
    } else {
      document.body.setAttribute('data-theme', chosen);
    }
    if (window.__AZMEUS_BOOTED__) {
      if (this.currentView === 'home') this.renderHomeView?.();
      else if (this.currentView === 'catalog') this.render?.();
      else if (this.currentView === 'library') this.renderLibraryView?.();
      else if (this.currentView === 'downloads') this.renderDownloadsView?.();
    }
  }

GameLinkerApp.prototype.setLanguage = function(lang) {
    if (!lang) lang = 'en-US';
    this.currentLang = lang;
    localStorage.setItem('azmeus_lang', lang);
    localStorage.setItem('gamelinker_lang', lang);
    document.documentElement.lang = lang === 'en-US' ? 'en' : 'pt-BR';
    this.applyProfilesLanguage?.();

    if (this.settings) {
      this.settings.language = lang;
      this.saveSettings(this.settings);
    }

    if (this.dom.langCurrentLabel) {
      this.dom.langCurrentLabel.textContent = lang === 'en-US' ? 'EN' : 'PT';
    }
    if (this.dom.cfgLanguage) {
      this.dom.cfgLanguage.value = lang === 'en-US' ? 'en' : 'pt-BR';
    }

    const dict = I18N_DICT[lang] || I18N_DICT['en-US'];

    if (this.dom.searchInput) {
      this.dom.searchInput.placeholder = dict.searchPlaceholder;
    }

    // Traduzir elementos com data-i18n
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      if (dict[key]) {
        el.textContent = dict[key];
      }
    });

    // Traduzir elementos com data-i18n-placeholder
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      if (dict[key]) {
        el.placeholder = dict[key];
      }
    });

    // Traduzir opções de ordenação
    if (this.dom.sortSelect) {
      const sortMap = {
        'popularity-desc': dict.sortPopularityDesc,
        'popularity-asc': dict.sortPopularityAsc,
        'rating-desc': dict.sortRatingDesc,
        'rating-asc': dict.sortRatingAsc,
        'date-desc': dict.sortDateDesc,
        'date-asc': dict.sortDateAsc,
        'name-asc': dict.sortNameAsc,
        'name-desc': dict.sortNameDesc,
        'size-desc': dict.sortSizeDesc,
        'size-asc': dict.sortSizeAsc
      };
      Array.from(this.dom.sortSelect.options).forEach(opt => {
        if (sortMap[opt.value]) opt.textContent = sortMap[opt.value];
      });
    }

    // Traduzir opções de tipo
    if (this.dom.typeSelect) {
      const typeMap = {
        'all': dict.allTypes,
        'magnet': dict.typeMagnet,
        'direct': dict.typeDirect
      };
      Array.from(this.dom.typeSelect.options).forEach(opt => {
        if (typeMap[opt.value]) opt.textContent = typeMap[opt.value];
      });
    }

    // Traduzir primeiro item de gênero
    if (this.dom.genreSelect && this.dom.genreSelect.options[0]) {
      this.dom.genreSelect.options[0].textContent = dict.allGenres;
    }

    // Traduzir badge de ano
    if (this.dom.yearRangeDisplay) {
      this.dom.yearRangeDisplay.textContent = `${this.minYear} ${lang === 'en-US' ? 'to' : 'a'} ${this.maxYear}`;
    }

    // Traduzir Sidebar navigation items
    const navHome = document.querySelector('#nav-btn-home .nav-label');
    if (navHome) navHome.textContent = dict.navHome;
    const navCatalog = document.querySelector('#nav-btn-catalog .nav-label');
    if (navCatalog) navCatalog.textContent = dict.navCatalog;
    const navFav = document.querySelector('#btn-favorites .nav-label');
    if (navFav) navFav.textContent = dict.navFavorites;
    const navLib = document.querySelector('#nav-btn-library .nav-label');
    if (navLib) navLib.textContent = dict.navLibrary;
    const navDl = document.querySelector('#nav-btn-downloads .nav-label');
    if (navDl) navDl.textContent = dict.navDownloads;
    const navSet = document.querySelector('#nav-btn-settings .nav-label');
    if (navSet) navSet.textContent = dict.navSettings;
    const navSync = document.querySelector('#btn-sync .nav-label');
    if (navSync) navSync.textContent = dict.navSync;

    const navTitles = document.querySelectorAll('.nav-group-title');
    if (navTitles[0]) navTitles[0].textContent = dict.navGroupDiscover;
    if (navTitles[1]) navTitles[1].textContent = dict.navGroupCollection;
    if (navTitles[2]) navTitles[2].textContent = dict.navQuickConsoles;

    // Atualizar labels dos filtros
    const lblSource = document.querySelector('label[for="source-select"]');
    if (lblSource) lblSource.textContent = dict.filterSource;
    const lblPlat = document.querySelector('label[for="platform-select"]');
    if (lblPlat) lblPlat.textContent = dict.filterPlatform;
    const lblType = document.querySelector('label[for="type-select"]');
    if (lblType) lblType.textContent = dict.filterType;
    const lblSort = document.querySelector('label[for="sort-select"]');
    if (lblSort) lblSort.textContent = dict.filterSort;
    const lblGenre = document.querySelector('label[for="genre-select"]');
    if (lblGenre) lblGenre.textContent = dict.filterGenre;
    const lblYear = document.querySelector('label[for="year-min-range"]');
    if (lblYear) lblYear.textContent = dict.filterYear;
    const spanReset = document.querySelector('#btn-reset-filters span');
    if (spanReset) spanReset.textContent = dict.resetFilters;

    // Traduzir tooltips dos botões de visualização e sliders de ano
    if (this.dom.btnViewGrid) {
      this.dom.btnViewGrid.title = lang === 'en-US' ? 'Grid View with Covers' : 'Visualização em Grelha com Capas';
    }
    if (this.dom.btnViewList) {
      this.dom.btnViewList.title = lang === 'en-US' ? 'Compact List View' : 'Visualização em Lista Compacta';
    }
    if (this.dom.yearMinRange) {
      this.dom.yearMinRange.title = lang === 'en-US' ? 'Minimum year' : 'Ano mínimo';
    }
    if (this.dom.yearMaxRange) {
      this.dom.yearMaxRange.title = lang === 'en-US' ? 'Maximum year' : 'Ano máximo';
    }

    // Traduzir contador de jogos no rodapé da sidebar
    const totalCountEl = document.getElementById('total-games-count');
    if (totalCountEl) {
      const count = (this.allGames || []).length;
      totalCountEl.textContent = lang === 'en-US' 
        ? `${count.toLocaleString('en-US')} games available`
        : `${count.toLocaleString('pt-BR')} jogos disponíveis`;
    }

    // Atualizar seletores de plataforma ordenados e opções de género
    this.renderPlatformSelectors();
    if (this.dom.genreSelect) {
      const genreMap = {
        all: lang === 'en-US' ? 'All Genres' : 'Todos os Géneros',
        Action: lang === 'en-US' ? 'Action' : 'Ação',
        Adventure: lang === 'en-US' ? 'Adventure' : 'Aventura',
        Shooter: lang === 'en-US' ? 'Shooter / FPS' : 'Tiro / FPS',
        Racing: lang === 'en-US' ? 'Racing' : 'Corridas',
        Fighting: lang === 'en-US' ? 'Fighting' : 'Luta',
        Horror: lang === 'en-US' ? 'Horror' : 'Terror',
        Strategy: lang === 'en-US' ? 'Strategy' : 'Estratégia',
        Platformer: lang === 'en-US' ? 'Platformer' : 'Plataformas',
        Sports: lang === 'en-US' ? 'Sports' : 'Desporto',
        Simulation: lang === 'en-US' ? 'Simulation' : 'Simulação',
        Puzzle: 'Puzzle'
      };
      Array.from(this.dom.genreSelect.options).forEach(opt => {
        if (genreMap[opt.value]) opt.textContent = genreMap[opt.value];
      });
    }
    this.renderSidebarLibraryList?.();

    // Atualizar resumo e view atual
    if (this.dom.resultsSummary) {
      if (this.currentView === 'home') {
        const total = (this.allGames || []).length;
        this.dom.resultsSummary.textContent = lang === 'en-US' ? `${total.toLocaleString('en-US')} games available` : `${total.toLocaleString('pt-BR')} jogos disponíveis`;
      } else if (this.currentView === 'library') {
        const total = (this.library || []).length;
        this.dom.resultsSummary.textContent = lang === 'en-US' ? `${total.toLocaleString('en-US')} items in library` : `${total.toLocaleString('pt-BR')} itens na biblioteca`;
      } else if (this.currentView === 'downloads') {
        const total = (this.torrentTasks || []).length;
        this.dom.resultsSummary.textContent = lang === 'en-US' ? `${total.toLocaleString('en-US')} downloads in queue` : `${total.toLocaleString('pt-BR')} downloads na fila`;
      }
    }

    if (this.currentView === 'home') {
      this.renderHomeView();
    } else if (this.currentView === 'catalog') {
      this.updateResultsSummary();
      this.render();
    } else if (this.currentView === 'library') {
      this.renderLibraryView();
    } else if (this.currentView === 'downloads') {
      this.renderDownloadsView();
    }
  }

GameLinkerApp.prototype.t = function(key, params = {}) {
    const dict = I18N_DICT[this.currentLang] || I18N_DICT['pt-BR'];
    let str = dict[key] || key;
    for (const [k, v] of Object.entries(params)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
    }
    return str;
  }

GameLinkerApp.prototype.updateBatchBar = function() {
    const count = this.selectedGames.size;
    const isEn = this.currentLang === 'en-US';
    if (count > 0) {
      this.dom.batchCount.textContent = isEn
        ? `${count} ${count === 1 ? 'game selected' : 'games selected'}`
        : `${count} ${count === 1 ? 'jogo selecionado' : 'jogos selecionados'}`;
      this.dom.batchBar.classList.remove('hidden');
    } else {
      this.dom.batchBar.classList.add('hidden');
    }
  }

GameLinkerApp.prototype.processUploadedFile = function(file) {
    return this.processUploadedFiles(file ? [file] : []);
  }

GameLinkerApp.prototype.processUploadedFiles = async function(fileList) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (files.length === 0) return;

    const isEn = this.currentLang === 'en-US';
    const jsonFiles = files.filter(f => f.name.toLowerCase().endsWith('.json'));
    if (jsonFiles.length === 0) {
      this.showToast(isEn ? 'Please select at least one .json file.' : 'Por favor, selecione pelo menos um ficheiro com extensão .json.', 'error');
      if (this.dom.fileInput) this.dom.fileInput.value = '';
      return;
    }

    const skippedCount = files.length - jsonFiles.length;
    const uploadFillEl = document.getElementById('upload-progress-fill');
    const cfgStatusWrap = document.getElementById('cfg-upload-status');
    const cfgStatusText = document.getElementById('cfg-upload-status-text');
    const cfgFillEl = document.getElementById('cfg-upload-progress-fill');

    const updateUploadProgressUI = (msg, pct = 0, show = true) => {
      const clampedPct = Math.max(0, Math.min(100, Math.round(pct)));
      [
        { wrap: this.dom.uploadStatus, text: this.dom.uploadStatusText, fill: uploadFillEl },
        { wrap: cfgStatusWrap, text: cfgStatusText, fill: cfgFillEl }
      ].forEach(slot => {
        if (!slot.wrap) return;
        if (show) {
          slot.wrap.classList.remove('hidden');
          if (slot.text) slot.text.textContent = msg;
          if (slot.fill) slot.fill.style.width = `${clampedPct}%`;
        } else {
          slot.wrap.classList.add('hidden');
        }
      });
    };

    updateUploadProgressUI(
      isEn ? `Preparing ${jsonFiles.length} JSON file(s)...` : `A preparar ${jsonFiles.length} ficheiro(s) JSON...`,
      5,
      true
    );

    const readFileAsText = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = ev => resolve(ev.target.result);
      reader.onerror = () => reject(new Error(`Falha ao ler "${file.name}".`));
      reader.readAsText(file);
    });

    let importedCount = 0;
    let totalGamesImported = 0;
    const errors = [];

    try {
      for (let i = 0; i < jsonFiles.length; i++) {
        const file = jsonFiles[i];
        const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
        const startPct = Math.max(8, Math.round((i / jsonFiles.length) * 100));
        updateUploadProgressUI(
          isEn
            ? `Importing ${i + 1}/${jsonFiles.length}: "${file.name}" (${sizeMb} MB)...`
            : `A importar ${i + 1}/${jsonFiles.length}: "${file.name}" (${sizeMb} MB)...`,
          startPct,
          true
        );
        try {
          const text = await readFileAsText(file);
          const sourceName = file.name.replace(/\.json$/i, '');
          const result = await this.handleImportJsonText(text, sourceName, { silent: jsonFiles.length > 1 });
          if (result && result.success) {
            importedCount++;
            totalGamesImported += Number(result.totalGames || 0);
          } else {
            errors.push(`${file.name}: ${(result && result.error) || 'Erro'}`);
          }
        } catch (err) {
          errors.push(`${file.name}: ${err.message}`);
        }
        updateUploadProgressUI(
          isEn
            ? `Processed ${i + 1}/${jsonFiles.length}: "${file.name}"`
            : `Processado ${i + 1}/${jsonFiles.length}: "${file.name}"`,
          Math.round(((i + 1) / jsonFiles.length) * 100),
          true
        );
      }

      if (jsonFiles.length > 1 && importedCount > 0) {
        await this.loadSourcesList();
        await this.loadData();
        this.renderSourcesListInModal?.();
        this.renderSourcesInSettings?.();
      } else if (importedCount > 0) {
        this.renderSourcesInSettings?.();
      }

      if (importedCount > 0) {
        updateUploadProgressUI(
          isEn
            ? `Finished! ${importedCount}/${jsonFiles.length} JSON file(s) imported.`
            : `Concluído! ${importedCount}/${jsonFiles.length} ficheiro(s) JSON importado(s).`,
          100,
          true
        );
      }

      if (jsonFiles.length > 1 || errors.length > 0 || skippedCount > 0) {
        if (importedCount > 0 && errors.length === 0) {
          this.showToast(
            isEn
              ? `Imported ${importedCount} JSON files (${totalGamesImported.toLocaleString()} entries)!`
              : `${importedCount} ficheiros JSON importados (${totalGamesImported.toLocaleString()} jogos)!`,
            'success'
          );
        } else if (importedCount > 0) {
          this.showToast(
            isEn
              ? `Imported ${importedCount}/${jsonFiles.length} JSON files. Failed: ${errors[0]}`
              : `Importados ${importedCount}/${jsonFiles.length} JSONs. Falhou: ${errors[0]}`,
            'warning'
          );
        } else if (errors.length > 0) {
          this.showToast(errors[0], 'error');
        }
      }
    } finally {
      setTimeout(() => updateUploadProgressUI('', 0, false), 1600);
      if (this.dom.fileInput) this.dom.fileInput.value = '';
    }
  }
