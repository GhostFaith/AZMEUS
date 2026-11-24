/**
 * AZMEUS - Big Picture Fullscreen Console Experience
 */

GameLinkerApp.prototype.initBigPicture = function() {
    this.bigPictureActive = false;
    this.bigPictureIndex = 0;
    this.bigPictureGames = [];
    this.bigPictureCategory = 'hot';
    this.bigPictureSearchQuery = '';
    this.oskActive = false;
    this.oskKeyRow = 2;
    this.oskKeyCol = 4;
    this.modalFocusIndex = 0;

    const toggleBtn = document.getElementById('btn-bigpicture-toggle');
    if (toggleBtn) {
      toggleBtn.onclick = () => this.openBigPicture();
    }

    // Único botão que realmente sai do modo Big Picture
    const exitBtn = document.getElementById('bp-btn-exit');
    if (exitBtn) {
      exitBtn.onclick = () => this.closeBigPicture();
    }

    const playBtn = document.getElementById('bp-spot-btn-play');
    if (playBtn) {
      playBtn.onclick = () => this.launchBigPictureFocusedGame();
    }

    const detailsBtn = document.getElementById('bp-spot-btn-details');
    if (detailsBtn) {
      detailsBtn.onclick = () => this.openModalForBigPictureFocusedGame();
    }

    const favBtn = document.getElementById('bp-spot-btn-fav');
    if (favBtn) {
      favBtn.onclick = () => this.toggleFavoriteBigPictureFocusedGame();
    }

    // Botões da Topbar do Big Picture (Downloads, Definições, Perfil)
    const bpDownloadsBtn = document.getElementById('bp-btn-downloads');
    if (bpDownloadsBtn) {
      bpDownloadsBtn.onclick = () => this.openDownloadsModal();
    }

    const bpSettingsBtn = document.getElementById('bp-btn-settings');
    if (bpSettingsBtn) {
      bpSettingsBtn.onclick = () => this.openSettingsModal();
    }

    const bpUserPill = document.getElementById('bp-user-pill');
    if (bpUserPill) {
      bpUserPill.onclick = () => this.openProfilesModal();
    }

    const dlModalBackBtn = document.getElementById('downloads-modal-back-btn');
    if (dlModalBackBtn) {
      dlModalBackBtn.onclick = () => this.closeDownloadsModal();
    }

    // Barra de Pesquisa do Big Picture
    const bpSearchInput = document.getElementById('bp-search-input');
    const bpSearchClear = document.getElementById('bp-search-clear');
    const bpSearchPill = document.getElementById('bp-search-pill');

    if (bpSearchInput) {
      bpSearchInput.addEventListener('input', (e) => {
        this.filterBigPictureSearch(e.target.value);
      });

      bpSearchInput.addEventListener('click', () => {
        if (this.gamepadConnected) {
          this.openOSK();
        }
      });
    }

    if (bpSearchClear) {
      bpSearchClear.addEventListener('click', (e) => {
        e.stopPropagation();
        this.clearBigPictureSearch();
      });
    }

    if (bpSearchPill) {
      bpSearchPill.addEventListener('click', () => {
        if (this.gamepadConnected) {
          this.openOSK();
        } else if (bpSearchInput) {
          bpSearchInput.focus();
        }
      });
    }

    // Inicializa o Teclado Virtual (OSK)
    this.initOSK();

    // Abas de categorias no Big Picture
    document.querySelectorAll('.bp-cat-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.bp-cat-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.clearBigPictureSearch(false);
        this.filterBigPictureCategory(btn.dataset.cat || 'hot');
      };
    });

    // Teclado físico para Big Picture
    window.addEventListener('keydown', (e) => {
      if (e.key === 'F11') {
        e.preventDefault();
        if (this.bigPictureActive) this.closeBigPicture();
        else this.openBigPicture();
        return;
      }

      if (!this.bigPictureActive) return;

      // Se o Teclado Virtual estiver ativo
      if (this.oskActive) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closeOSK();
        }
        return;
      }

      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        if (this.isAnyModalOpenInBigPicture()) {
          this.closeAllBigPictureModals();
        } else {
          this.closeBigPicture();
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'KeyA' || e.key === 'h') {
        e.preventDefault();
        this.navigateBigPicture(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'KeyD' || e.key === 'l') {
        e.preventDefault();
        this.navigateBigPicture(1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.launchBigPictureFocusedGame();
      } else if (e.key === 'KeyF' || e.key === 'f') {
        e.preventDefault();
        this.toggleFavoriteBigPictureFocusedGame();
      } else if (e.key === 'KeyI' || e.key === 'i') {
        e.preventDefault();
        this.openModalForBigPictureFocusedGame();
      } else if (e.key === 'KeyY' || e.key === 'y') {
        e.preventDefault();
        this.openOSK();
      }
    });

    // Recalcular centralização em redimensionamento da janela
    window.addEventListener('resize', () => {
      if (this.bigPictureActive) {
        this.focusBigPictureGame(this.bigPictureIndex || 0);
      }
    });

    // Relógio do Big Picture
    setInterval(() => {
      const clockEl = document.getElementById('bp-clock');
      if (clockEl) {
        const now = new Date();
        clockEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
    }, 1000);
  }

GameLinkerApp.prototype.setFullscreen = async function(enable) {
    if (window.__TAURI__?.core) {
      try {
        await window.__TAURI__.core.invoke('app_set_fullscreen', { fullscreen: enable });
        return;
      } catch (e) {
        console.warn('[Tauri Fullscreen Warning]', e);
      }
    }
    try {
      if (enable) {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen().catch(() => {});
        }
      } else {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen().catch(() => {});
        }
      }
    } catch (e) {}
  }

GameLinkerApp.prototype.openBigPicture = async function(category = 'hot') {
    const overlay = document.getElementById('bigpicture-overlay');
    if (!overlay) return;

    this.bigPictureActive = true;

    // 1. Ativa Fullscreen Nativo
    await this.setFullscreen(true);

    // 2. Animação Cinemática de Boot com Logótipo AZMEUS
    const curtain = document.getElementById('bp-transition-curtain');
    if (curtain) {
      curtain.classList.remove('hidden');
      curtain.classList.remove('fade-out');
      setTimeout(() => {
        curtain.classList.add('fade-out');
        setTimeout(() => {
          curtain.classList.add('hidden');
        }, 500);
      }, 750);
    }

    overlay.classList.remove('hidden');
    overlay.classList.remove('bp-exiting');
    overlay.classList.add('bp-entering');
    setTimeout(() => {
      overlay.classList.remove('bp-entering');
    }, 600);

    // Atualiza info do utilizador no topo do Big Picture
    if (this.activeProfile) {
      const bpAvatar = document.getElementById('bp-user-avatar');
      const bpName = document.getElementById('bp-user-name');
      const bpLvl = document.getElementById('bp-user-lvl');
      if (bpAvatar) bpAvatar.src = this.activeProfile.avatar || 'icons/icon.png';
      if (bpName) bpName.textContent = this.activeProfile.name || 'Jogador';
      if (bpLvl) bpLvl.textContent = `Nvl ${this.activeProfile.level || 1}`;
    }

    // Atualiza badge de downloads se existir tarefas ativas
    this.updateDownloadsBadge();

    this.filterBigPictureCategory(category);
  }

GameLinkerApp.prototype.closeBigPicture = async function() {
    this.closeOSK();
    this.closeAllBigPictureModals();
    await this.setFullscreen(false);

    const overlay = document.getElementById('bigpicture-overlay');
    if (!overlay) return;
    overlay.classList.add('bp-exiting');
    setTimeout(() => {
      this.bigPictureActive = false;
      overlay.classList.add('hidden');
      overlay.classList.remove('bp-exiting');
    }, 280);
  }

GameLinkerApp.prototype.isAnyModalOpenInBigPicture = function() {
    const modal = document.querySelector('.modal-backdrop.in-bigpicture:not(.hidden)');
    return !!modal;
  }

GameLinkerApp.prototype.closeAllBigPictureModals = function() {
    this.closeModal();
    this.closeSettingsModal();
    this.closeProfilesModal();
    this.closeDownloadsModal();
  }

GameLinkerApp.prototype.filterBigPictureCategory = function(cat) {
    this.bigPictureCategory = cat;
    let list = [];

    if (cat === 'library') {
      list = (this.library || []).map(inst => {
        const full = this.getGameById(inst.game_id);
        return full || {
          id: inst.game_id || inst.id,
          title: inst.title,
          platform: inst.platform || 'pc',
          coverUrl: inst.cover_url,
          bannerUrl: inst.banner_url,
          rating: 5.0,
          genre: 'Biblioteca',
          year: 2024
        };
      });
    } else if (cat === 'recomp') {
      list = (this.allGames || []).filter(g => g.hasRecomp || g.platform === 'recomp' || g.is_recomp).slice(0, 30);
    } else if (cat === 'all') {
      list = (this.allGames || []).slice(0, 50);
    } else if (cat === 'downloads') {
      const isEn = this.currentLang === 'en-US';
      const torrents = (this.torrentTasks || []).map(t => {
        const full = t.game_id ? this.getGameById(t.game_id) : null;
        return full || {
          id: t.id || t.infoHash,
          title: t.title || 'Download Torrent',
          platform: 'pc',
          coverUrl: t.cover_url || this.clientCoverCache?.get(this.cleanGameTitle(t.title || '').toLowerCase().trim()) || 'icons/icon.png',
          bannerUrl: t.banner_url || null,
          rating: 5.0,
          genre: `Torrent (${t.status})`,
          year: 2024,
          isDownloadItem: true,
          downloadType: 'torrent',
          taskData: t
        };
      });
      const directs = (this.downloads || []).map(d => {
        const full = d.game_id ? this.getGameById(d.game_id) : null;
        return full || {
          id: d.id,
          title: d.title || d.file_name || 'Download Direto',
          platform: 'pc',
          coverUrl: d.cover_url || this.clientCoverCache?.get(this.cleanGameTitle(d.title || '').toLowerCase().trim()) || 'icons/icon.png',
          bannerUrl: d.banner_url || null,
          rating: 5.0,
          genre: `DDL (${d.status})`,
          year: 2024,
          isDownloadItem: true,
          downloadType: 'direct',
          taskData: d
        };
      });
      list = [...torrents, ...directs];
      if (list.length === 0) {
        list = [{
          id: 'bp_empty_dl',
          title: isEn ? 'No Active Downloads' : 'Nenhum Download Ativo',
          platform: 'pc',
          coverUrl: 'icons/icon.png',
          rating: 5.0,
          genre: isEn ? 'Queue Empty' : 'Fila Vazia',
          year: 2024,
          description: isEn 
            ? 'There are no active downloads in the queue right now. Select any game in the catalog to begin downloading.'
            : 'Não há downloads em andamento ou na fila no momento. Selecione qualquer jogo no catálogo para baixar via Torrent ou DDL no launcher.',
          isEmptyState: true
        }];
      }
    } else {
      // Hot: Populares + Biblioteca combinados
      const hot = (this.allGames || []).slice(0, 24);
      const lib = (this.library || []).slice(0, 6).map(inst => this.getGameById(inst.game_id)).filter(Boolean);
      const combined = [...lib, ...hot];
      const seen = new Set();
      list = combined.filter(g => {
        if (!g || seen.has(g.id)) return false;
        seen.add(g.id);
        return true;
      });
    }

    if (list.length === 0 && this.allGames && this.allGames.length > 0) {
      list = this.allGames.slice(0, 24);
    }

    this.bigPictureGames = list;
    this.renderBigPictureTrack();
    this.focusBigPictureGame(0);
  }

GameLinkerApp.prototype.filterBigPictureSearch = function(rawQuery) {
    this.bigPictureSearchQuery = (rawQuery || '').trim();
    const query = this.bigPictureSearchQuery.toLowerCase();
    const clearBtn = document.getElementById('bp-search-clear');
    if (clearBtn) clearBtn.classList.toggle('hidden', !this.bigPictureSearchQuery);

    const oskPreview = document.getElementById('bp-osk-preview-text');
    if (oskPreview) oskPreview.textContent = this.bigPictureSearchQuery || (this.currentLang === 'en-US' ? 'Type to search catalog...' : 'Digite para pesquisar no catálogo...');

    if (!query) {
      this.filterBigPictureCategory(this.bigPictureCategory || 'hot');
      return;
    }

    const matches = (this.allGames || []).filter(g => {
      const title = (g.title || '').toLowerCase();
      const clean = this.cleanGameTitle(g.title || '').toLowerCase();
      const genre = (g.genre || '').toLowerCase();
      const plat = (g.platform || '').toLowerCase();
      return title.includes(query) || clean.includes(query) || genre.includes(query) || plat.includes(query);
    }).slice(0, 40);

    if (matches.length === 0) {
      const isEn = this.currentLang === 'en-US';
      this.bigPictureGames = [{
        id: 'search_empty',
        title: isEn ? 'No Games Found' : 'Nenhum Jogo Encontrado',
        platform: 'AZMEUS',
        coverUrl: 'icons/icon.png',
        rating: 5.0,
        genre: isEn ? 'Search' : 'Pesquisa',
        year: 2025,
        description: isEn 
          ? `No games found in catalog matching "${this.escapeHtml(this.bigPictureSearchQuery)}".`
          : `Nenhum jogo encontrado no catálogo para o termo "${this.escapeHtml(this.bigPictureSearchQuery)}". Tente outra palavra-chave.`,
        isEmptyState: true
      }];
    } else {
      this.bigPictureGames = matches;
    }

    this.renderBigPictureTrack();
    this.focusBigPictureGame(0);
  }

GameLinkerApp.prototype.clearBigPictureSearch = function(refilter = true) {
    this.bigPictureSearchQuery = '';
    const input = document.getElementById('bp-search-input');
    if (input) input.value = '';
    const clearBtn = document.getElementById('bp-search-clear');
    if (clearBtn) clearBtn.classList.add('hidden');
    const oskPreview = document.getElementById('bp-osk-preview-text');
    if (oskPreview) oskPreview.textContent = this.currentLang === 'en-US' ? 'Type to search catalog...' : 'Digite para pesquisar no catálogo...';

    if (refilter) {
      this.filterBigPictureCategory(this.bigPictureCategory || 'hot');
    }
  }

/* ==========================================================================
   Teclado Virtual On-Screen Keyboard (OSK) para Comando
   ========================================================================== */
const BP_OSK_LAYOUT = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
  [
    { label: '⌫ Apagar', action: 'backspace', class: 'wide-key action-key' },
    { label: 'Espaço', action: 'space', class: 'space-key' },
    { label: 'Limpar', action: 'clear', class: 'wide-key' },
    { label: '🔍 Concluir', action: 'submit', class: 'wide-key action-key' }
  ]
];

GameLinkerApp.prototype.initOSK = function() {
    const grid = document.getElementById('bp-osk-grid');
    if (!grid) return;

    let html = '';
    BP_OSK_LAYOUT.forEach((row, rIdx) => {
      html += `<div class="bp-osk-row" data-row="${rIdx}">`;
      row.forEach((item, cIdx) => {
        const isObj = typeof item === 'object';
        const label = isObj ? item.label : item;
        const val = isObj ? item.action : item;
        const extraClass = isObj ? (item.class || '') : '';
        html += `
          <button type="button" class="bp-osk-key ${extraClass}" data-row="${rIdx}" data-col="${cIdx}" data-val="${val}">
            ${label}
          </button>
        `;
      });
      html += `</div>`;
    });
    grid.innerHTML = html;

    // Vincula cliques do rato nas teclas
    grid.querySelectorAll('.bp-osk-key').forEach(keyEl => {
      keyEl.onclick = () => {
        const val = keyEl.dataset.val;
        this.handleOSKKeyInput(val);
      };
    });
  }

GameLinkerApp.prototype.openOSK = function() {
    const overlay = document.getElementById('bp-osk-overlay');
    if (!overlay) return;

    this.oskActive = true;
    overlay.classList.remove('hidden');

    const preview = document.getElementById('bp-osk-preview-text');
    if (preview) {
      preview.textContent = this.bigPictureSearchQuery || (this.currentLang === 'en-US' ? 'Type to search catalog...' : 'Digite para pesquisar no catálogo...');
    }

    this.oskKeyRow = 2; // Linha central (A S D F G...)
    this.oskKeyCol = 4; // Letra G
    this.updateOSKFocus();
  }

GameLinkerApp.prototype.closeOSK = function() {
    const overlay = document.getElementById('bp-osk-overlay');
    if (!overlay) return;
    this.oskActive = false;
    overlay.classList.add('hidden');
    document.querySelectorAll('.bp-osk-key.focused').forEach(k => k.classList.remove('focused', 'gamepad-focused'));

    // Foco de volta ao carrossel
    this.focusBigPictureGame(this.bigPictureIndex || 0);
  }

GameLinkerApp.prototype.updateOSKFocus = function() {
    document.querySelectorAll('.bp-osk-key.focused').forEach(k => k.classList.remove('focused', 'gamepad-focused'));
    const targetKey = document.querySelector(`.bp-osk-key[data-row="${this.oskKeyRow}"][data-col="${this.oskKeyCol}"]`);
    if (targetKey) {
      targetKey.classList.add('focused', 'gamepad-focused');
      targetKey.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }

GameLinkerApp.prototype.navigateOSK = function(direction) {
    const maxRows = BP_OSK_LAYOUT.length;
    if (direction === 'up') {
      this.oskKeyRow = (this.oskKeyRow - 1 + maxRows) % maxRows;
    } else if (direction === 'down') {
      this.oskKeyRow = (this.oskKeyRow + 1) % maxRows;
    }

    const rowItems = BP_OSK_LAYOUT[this.oskKeyRow];
    const maxCols = rowItems.length;

    if (direction === 'left') {
      this.oskKeyCol = (this.oskKeyCol - 1 + maxCols) % maxCols;
    } else if (direction === 'right') {
      this.oskKeyCol = (this.oskKeyCol + 1) % maxCols;
    } else {
      // Ajusta coluna ao mudar de linha com comprimentos diferentes
      if (this.oskKeyCol >= maxCols) {
        this.oskKeyCol = maxCols - 1;
      }
    }

    this.updateOSKFocus();
  }

GameLinkerApp.prototype.pressCurrentOSKKey = function() {
    const activeKey = document.querySelector(`.bp-osk-key[data-row="${this.oskKeyRow}"][data-col="${this.oskKeyCol}"]`);
    if (activeKey) {
      activeKey.click();
    }
  }

GameLinkerApp.prototype.handleOSKKeyInput = function(actionOrChar) {
    let current = this.bigPictureSearchQuery || '';

    if (actionOrChar === 'backspace') {
      current = current.slice(0, -1);
    } else if (actionOrChar === 'space') {
      current += ' ';
    } else if (actionOrChar === 'clear') {
      current = '';
    } else if (actionOrChar === 'submit') {
      this.closeOSK();
      return;
    } else if (actionOrChar && actionOrChar.length === 1) {
      current += actionOrChar;
    }

    this.bigPictureSearchQuery = current;
    const input = document.getElementById('bp-search-input');
    if (input) input.value = current;

    const preview = document.getElementById('bp-osk-preview-text');
    if (preview) {
      preview.textContent = current || (this.currentLang === 'en-US' ? 'Type to search catalog...' : 'Digite para pesquisar no catálogo...');
    }

    this.filterBigPictureSearch(current);
  }

/* ==========================================================================
   Carrossel e Centralização Geométrica Suave
   ========================================================================== */
GameLinkerApp.prototype.renderBigPictureTrack = function() {
    const track = document.getElementById('bp-carousel-track');
    if (!track) return;

    let html = '';
    this.bigPictureGames.forEach((g, idx) => {
      const cleanTitle = this.cleanGameTitle(g.title || '').toLowerCase().trim();
      const coverUrl = g.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get((g.title || '').toLowerCase().trim()) || 'icons/icon.png';
      const isRecomp = g.hasRecomp || g.platform === 'recomp' || g.is_recomp;
      let platformBadge = isRecomp ? '⚡ RECOMP' : (g.platform || 'PC').toUpperCase();
      if (g.isDownloadItem) {
        platformBadge = `📥 ${(g.taskData?.status || 'DL').toUpperCase()}`;
      }

      html += `
        <div class="bp-card ${idx === 0 ? 'active focused gamepad-focused' : ''}" data-index="${idx}" onclick="app.focusBigPictureGame(${idx})">
          <div class="bp-card-cover-wrap">
            <img src="${coverUrl}" class="bp-card-cover" alt="${this.escapeHtml(g.title)}" onerror="this.src='icons/icon.png'">
            <div class="bp-card-badge">${platformBadge}</div>
          </div>
          <div class="bp-card-info">
            <div class="bp-card-title">${this.escapeHtml(g.title)}</div>
          </div>
        </div>
      `;
    });
    track.innerHTML = html;
  }

GameLinkerApp.prototype.focusBigPictureGame = function(index) {
    if (!this.bigPictureGames || this.bigPictureGames.length === 0) return;
    const clamped = Math.max(0, Math.min(index, this.bigPictureGames.length - 1));
    this.bigPictureIndex = clamped;
    const game = this.bigPictureGames[clamped];
    if (!game) return;

    // 1. Atualiza classes ativas e focadas nos cards
    const cards = document.querySelectorAll('.bp-card');
    cards.forEach((card, idx) => {
      if (idx === clamped) {
        card.classList.add('active', 'focused', 'gamepad-focused');
      } else {
        card.classList.remove('active', 'focused', 'gamepad-focused');
      }
    });

    // 2. Centralização exata do card selecionado na tela
    const centerActiveCard = () => {
      const allCards = document.querySelectorAll('.bp-card');
      const activeCard = allCards[this.bigPictureIndex];
      const track = document.getElementById('bp-carousel-track');
      if (track && activeCard) {
        const wrap = track.parentElement || document.querySelector('.bp-carousel-wrap');
        const wrapWidth = wrap ? wrap.clientWidth : window.innerWidth;
        const cardCenter = activeCard.offsetLeft + (activeCard.offsetWidth / 2);
        const targetOffset = (wrapWidth / 2) - cardCenter;
        track.style.transform = `translateX(${Math.round(targetOffset)}px)`;
      }
    };
    centerActiveCard();
    requestAnimationFrame(centerActiveCard);

    // 3. Atualiza Backdrop ambiente com Hero ou Capa
    const ambientBg = document.getElementById('bp-ambient-bg');
    const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
    const canonTitle = this.canonicalGameTitle(game.title || '').toLowerCase().trim();
    const coverUrl = game.coverUrl || this.clientCoverCache.get(cleanTitle) || 'icons/icon.png';
    const heroUrl = this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(canonTitle) || game.bannerUrl || coverUrl;
    if (ambientBg) {
      ambientBg.style.backgroundImage = `url("${heroUrl}")`;
    }

    // 4. Atualiza Spotlight Info
    const spotTitle = document.getElementById('bp-spot-title');
    const spotLogoImg = document.getElementById('bp-spot-logo-img');
    const spotDesc = document.getElementById('bp-spot-desc');
    const spotPlatform = document.getElementById('bp-spot-platform');
    const spotRating = document.getElementById('bp-spot-rating');
    const spotGenre = document.getElementById('bp-spot-genre');
    const spotYear = document.getElementById('bp-spot-year');
    const isInstalled = this.isGameInstalled(game);
    const playBtn = document.getElementById('bp-spot-btn-play');
    const playText = document.getElementById('bp-spot-play-text');
    const favIcon = document.getElementById('bp-spot-fav-icon');
    const favBtn = document.getElementById('bp-spot-btn-fav');
    const detailsBtn = document.getElementById('bp-spot-btn-details');

    // ELIMINAÇÃO DEFINITIVA DO PISCAR DE TEXTO (Zero Flicker):
    // Verifica primeiro se o logótipo oficial já está no cache de memória.
    // Se existir, mantém o texto oculto desde o primeiro milissegundo para evitar o flash visual.
    const logoCached = this.clientLogoCache.get(cleanTitle) || 
                       this.clientLogoCache.get(canonTitle) || 
                       this.clientLogoCache.get((game.title || '').toLowerCase().trim()) || 
                       game.logoUrl;

    if (!game.isEmptyState && logoCached) {
      if (spotTitle) {
        spotTitle.textContent = game.title;
        spotTitle.classList.add('hidden'); // Texto permanece oculto!
      }
      if (spotLogoImg) {
        spotLogoImg.src = logoCached;
        spotLogoImg.classList.remove('hidden');
      }
    } else {
      // Caso não esteja em cache, exibe o texto imediatamente
      if (spotTitle) {
        spotTitle.textContent = game.title;
        spotTitle.classList.remove('hidden');
      }
      if (spotLogoImg) {
        spotLogoImg.src = '';
        spotLogoImg.classList.add('hidden');
      }

      // Busca assíncrona com transição suave (sem piscar)
      if (!game.isEmptyState) {
        apiFetch(`/api/logo?title=${encodeURIComponent(game.title)}`)
          .then(r => r.json())
          .then(res => {
            if (res.success && res.logoUrl) {
              this.clientLogoCache.set(cleanTitle, res.logoUrl);
              this.clientLogoCache.set(canonTitle, res.logoUrl);
              if (this.bigPictureGames[this.bigPictureIndex]?.id === game.id) {
                if (spotLogoImg) {
                  spotLogoImg.src = res.logoUrl;
                  spotLogoImg.onload = () => {
                    if (this.bigPictureGames[this.bigPictureIndex]?.id === game.id) {
                      spotLogoImg.classList.remove('hidden');
                      if (spotTitle) spotTitle.classList.add('hidden');
                    }
                  };
                  spotLogoImg.onerror = () => {
                    if (this.bigPictureGames[this.bigPictureIndex]?.id === game.id) {
                      spotLogoImg.classList.add('hidden');
                      if (spotTitle) spotTitle.classList.remove('hidden');
                    }
                  };
                }
              }
            }
          }).catch(() => {});
      }
    }

    // Metadados do Spotlight
    if (game.isDownloadItem && game.taskData) {
      const task = game.taskData;
      const speedMB = ((task.downloadSpeed || task.speed_bytes_per_sec || 0) / (1024 * 1024)).toFixed(2);
      const isTorrent = game.downloadType === 'torrent';
      const progress = isTorrent
        ? Math.min(100, Math.round((task.progress || 0) * 100))
        : (task.total_bytes > 0 ? Math.min(100, Math.round(task.progress_percent || 0)) : 0);

      if (spotDesc) {
        spotDesc.textContent = `${task.status === 'downloading' ? 'Baixando' : (task.status === 'paused' ? 'Pausado' : 'Concluído')} • ${progress}% • ${speedMB} MB/s ${isTorrent ? `• ${task.numPeers || 0} pares` : ''}`;
      }
      if (spotPlatform) spotPlatform.textContent = isTorrent ? 'TORRENT P2P' : 'DOWNLOAD DIRETO';
      if (spotRating) spotRating.textContent = `Progresso: ${progress}%`;
      if (spotGenre) spotGenre.textContent = task.status ? task.status.toUpperCase() : 'DOWNLOAD';
      if (spotYear) spotYear.textContent = '2025';

      if (playText) {
        if (task.status === 'downloading') playText.textContent = 'PAUSAR DOWNLOAD';
        else if (task.status === 'paused') playText.textContent = 'RETOMAR DOWNLOAD';
        else if (task.status === 'completed') playText.textContent = 'JOGAR AGORA';
        else playText.textContent = 'GERENCIAR DOWNLOAD';
      }
      if (detailsBtn) detailsBtn.style.display = 'inline-flex';
      if (favBtn) favBtn.style.display = 'none';
    } else if (game.isEmptyState) {
      if (spotDesc) spotDesc.textContent = game.description;
      if (spotPlatform) spotPlatform.textContent = 'AZMEUS';
      if (spotRating) spotRating.textContent = '★ 5.0';
      if (spotGenre) spotGenre.textContent = 'Pesquisa';
      if (spotYear) spotYear.textContent = '2025';
      if (playBtn) playBtn.style.display = 'none';
      if (detailsBtn) detailsBtn.style.display = 'none';
      if (favBtn) favBtn.style.display = 'none';
    } else {
      if (playBtn) playBtn.style.display = 'inline-flex';
      if (detailsBtn) detailsBtn.style.display = 'inline-flex';
      if (favBtn) favBtn.style.display = 'inline-flex';

      if (spotDesc) spotDesc.textContent = game.description || `${game.title} disponível para jogar no AZMEUS com suporte a alta performance, saves na nuvem e conquistas.`;
      if (spotPlatform) spotPlatform.textContent = (game.platform || 'PC').toUpperCase();
      if (spotRating) spotRating.textContent = `★ ${game.rating ? game.rating.toFixed(1) : '5.0'}`;
      if (spotGenre) spotGenre.textContent = game.genre || 'Ação / Aventura';
      if (spotYear) spotYear.textContent = game.year || '2024';
      if (playText) playText.textContent = isInstalled ? 'JOGAR AGORA' : 'INSTALAR / JOGAR';
      if (favIcon) favIcon.textContent = this.favorites.has(game.id) ? '⭐' : '☆';
    }
  }

GameLinkerApp.prototype.navigateBigPicture = function(delta) {
    this.focusBigPictureGame((this.bigPictureIndex || 0) + delta);
  }

GameLinkerApp.prototype.launchBigPictureFocusedGame = function() {
    const game = this.bigPictureGames[this.bigPictureIndex || 0];
    if (!game || game.isEmptyState) return;

    // Se for um item da fila de downloads
    if (game.isDownloadItem && game.taskData) {
      const task = game.taskData;
      if (game.downloadType === 'torrent') {
        const hash = task.infoHash || task.id;
        if (task.status === 'downloading') {
          this.pauseTorrent(hash);
        } else if (task.status === 'paused') {
          this.resumeTorrent(hash);
        } else if (task.status === 'completed') {
          const isInst = this.isGameInstalled(game);
          if (isInst) this.launchGame(isInst.id);
          else this.openModal(game.id);
        }
      } else {
        const id = task.id;
        if (task.status === 'downloading') {
          this.pauseDirectDownload(id);
        } else if (task.status === 'paused') {
          this.resumeDirectDownload(id);
        } else if (task.status === 'completed') {
          const isInst = this.isGameInstalled(game);
          if (isInst) this.launchGame(isInst.id);
          else this.openModal(game.id);
        }
      }
      return;
    }

    const isInstalled = this.isGameInstalled(game);
    if (isInstalled) {
      // Inicia o jogo mantendo o Big Picture ativo (nunca sai do Big Picture!)
      this.showToast(`Iniciando ${game.title}... 🎮`, 'info');
      this.launchGame(isInstalled.id);
    } else {
      // Abre detalhes diretamente dentro do Big Picture
      this.openModalForBigPictureFocusedGame();
    }
  }

GameLinkerApp.prototype.openModalForBigPictureFocusedGame = function() {
    const game = this.bigPictureGames[this.bigPictureIndex || 0];
    if (!game || game.isEmptyState) return;
    this.openModal(game.id);
  }

GameLinkerApp.prototype.toggleFavoriteBigPictureFocusedGame = function() {
    const game = this.bigPictureGames[this.bigPictureIndex || 0];
    if (!game || game.isEmptyState) return;
    const isFav = this.toggleFavorite(game.id);
    const favIcon = document.getElementById('bp-spot-fav-icon');
    if (favIcon) favIcon.textContent = isFav ? '⭐' : '☆';
    this.showToast(isFav ? `"${game.title}" adicionado aos favoritos!` : `"${game.title}" removido dos favoritos!`, 'info');
  }
