/**
 * AZMEUS - Big Picture Fullscreen Console Experience
 */

GameLinkerApp.prototype.initBigPicture = function() {
    this.bigPictureActive = false;
    this.bigPictureIndex = 0;
    this.bigPictureGames = [];
    this.bigPictureCategory = 'home';
    this.bigPictureSearchQuery = '';
    this.bpFilterPlatform = 'all';
    this.bpFilterType = 'all';
    this.bpFilterSort = 'popularity-desc';
    this.bpFocusZone = 'shelf-my';
    this.bpZoneIndex = 0;
    this.bpHomeMyGames = [];
    this.bpHomeFeaturedGames = [];
    this.bpHomeActiveShelf = 'my';
    this.bpHomeMyIndex = 0;
    this.bpHomeFeaturedIndex = 0;
    this.bpActiveFocusedGame = null;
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
        this.filterBigPictureCategory(btn.dataset.cat || 'home');
      };
    });

    // Filtros inline no Big Picture (Plataforma, Tipo, Ordenação)
    const platSel = document.getElementById('bp-filter-platform');
    const typeSel = document.getElementById('bp-filter-type');
    const sortSel = document.getElementById('bp-filter-sort');
    const resetBtn = document.getElementById('bp-filter-reset');
    const refreshFilters = () => {
      this.bpFilterPlatform = platSel ? platSel.value : 'all';
      this.bpFilterType = typeSel ? typeSel.value : 'all';
      this.bpFilterSort = sortSel ? sortSel.value : 'popularity-desc';
      if (resetBtn) {
        const isFiltered = this.bpFilterPlatform !== 'all' || this.bpFilterType !== 'all' || this.bpFilterSort !== 'popularity-desc';
        resetBtn.classList.toggle('hidden', !isFiltered);
      }
      if (this.bigPictureSearchQuery) this.filterBigPictureSearch(this.bigPictureSearchQuery);
      else this.filterBigPictureCategory(this.bigPictureCategory || 'home');
    };
    if (platSel) platSel.onchange = refreshFilters;
    if (typeSel) typeSel.onchange = refreshFilters;
    if (sortSel) sortSel.onchange = refreshFilters;
    if (resetBtn) {
      resetBtn.onclick = () => {
        if (platSel) platSel.value = 'all';
        if (typeSel) typeSel.value = 'all';
        if (sortSel) sortSel.value = 'popularity-desc';
        refreshFilters();
      };
    }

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
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.navigateOSK('up');
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.navigateOSK('down');
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.navigateOSK('left');
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.navigateOSK('right');
        } else if (e.key === 'Enter') {
          e.preventDefault();
          this.pressCurrentOSKKey();
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          this.handleOSKKeyInput('backspace');
        }
        return;
      }

      const ae = document.activeElement;
      const isTyping = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT');

      if (e.key === 'Escape' || (e.key === 'Backspace' && !isTyping)) {
        e.preventDefault();
        if (this.isAnyModalOpenInBigPicture()) {
          this.closeAllBigPictureModals();
        } else {
          this.backBigPictureZone();
        }
      } else if (!isTyping && !this.isAnyModalOpenInBigPicture()) {
        const lowerKey = (e.key || '').toLowerCase();
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.navigateBigPictureZone('left');
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.navigateBigPictureZone('right');
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.navigateBigPictureZone('up');
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.navigateBigPictureZone('down');
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.activateBigPictureFocusedElement();
        } else if (lowerKey === 'f') {
          e.preventDefault();
          this.toggleFavoriteBigPictureFocusedGame();
        } else if (lowerKey === 'i') {
          e.preventDefault();
          this.openModalForBigPictureFocusedGame();
        } else if (lowerKey === 'y') {
          e.preventDefault();
          this.openOSK();
        }
      }
    });

    // Recalcular centralização em redimensionamento da janela sem roubar o foco da fila ativa
    let bpResizeTimer = null;
    window.addEventListener('resize', () => {
      if (!this.bigPictureActive) return;
      if (bpResizeTimer) clearTimeout(bpResizeTimer);
      bpResizeTimer = setTimeout(() => {
        bpResizeTimer = null;
        if (this.bigPictureActive) this.recenterVisibleBigPictureTracks?.();
      }, 90);
    });

    // Relógio do Big Picture (iniciado apenas ao entrar no Big Picture para zero overhead em segundo plano)
    this._updateBpClock = () => {
      if (!this.bigPictureActive) return;
      const clockEl = document.getElementById('bp-clock');
      if (clockEl) {
        clockEl.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
    };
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

GameLinkerApp.prototype.openBigPicture = async function(category = 'home') {
    const overlay = document.getElementById('bigpicture-overlay');
    if (!overlay) return;

    this.bigPictureActive = true;
    this._updateBpClock?.();
    if (this._bpClockInterval) clearInterval(this._bpClockInterval);
    this._bpClockInterval = setInterval(() => this._updateBpClock?.(), 15000);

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

    // Popular filtro de plataformas do Big Picture
    const bpPlatSel = document.getElementById('bp-filter-platform');
    if (bpPlatSel) {
      const plats = Array.from(new Set((this.allGames || []).map(g => g.platform).filter(Boolean))).sort();
      let opts = `<option value="all">All Consoles / Platforms</option>`;
      plats.forEach(p => {
        const cfg = (typeof PLATFORM_CONFIG !== 'undefined' && PLATFORM_CONFIG[p]) ? PLATFORM_CONFIG[p] : null;
        opts += `<option value="${this.escapeHtml(p)}">${cfg ? (cfg.icon + ' · ' + cfg.name) : p.toUpperCase()}</option>`;
      });
      bpPlatSel.innerHTML = opts;
      bpPlatSel.value = this.bpFilterPlatform || 'all';
    }

    document.querySelectorAll('.bp-cat-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.cat === category);
    });

    this.filterBigPictureCategory(category);

    // Recalibrar centralização após transição de ecrã inteiro e entrada cinemática
    setTimeout(() => {
      if (this.bigPictureActive) this.recenterVisibleBigPictureTracks?.();
    }, 650);
  }

GameLinkerApp.prototype.centerBigPictureTrack = function(trackEl, activeCardEl) {
    if (!trackEl || !activeCardEl) return;
    if (!this._bpTrackRaf) this._bpTrackRaf = new WeakMap();
    const prevRaf = this._bpTrackRaf.get(trackEl);
    if (prevRaf) cancelAnimationFrame(prevRaf);

    const apply = () => {
      const wrap = trackEl.parentElement;
      const wrapWidth = (wrap && wrap.clientWidth > 0) ? wrap.clientWidth : window.innerWidth;
      const cardWidth = activeCardEl.offsetWidth || parseFloat(getComputedStyle(activeCardEl).width) || 210;
      const cardCenter = activeCardEl.offsetLeft + (cardWidth / 2);
      const targetOffset = (wrapWidth / 2) - cardCenter;
      trackEl.style.transform = `translateX(${Math.round(targetOffset)}px)`;
    };
    apply();
    const rafId = requestAnimationFrame(() => {
      this._bpTrackRaf.delete(trackEl);
      apply();
    });
    this._bpTrackRaf.set(trackEl, rafId);
  }

GameLinkerApp.prototype.setHomeDualActiveShelfMode = function(mode) {
    const mainStage = document.getElementById('bp-main-stage');
    if (!mainStage) return;
    const isHome = this.bigPictureCategory === 'home' && !this.bigPictureSearchQuery;
    if (!isHome) {
      mainStage.classList.remove('bp-home-focus-my', 'bp-home-focus-featured');
      return;
    }
    const targetMode = mode === 'featured' ? 'featured' : 'my';
    const targetClass = targetMode === 'my' ? 'bp-home-focus-my' : 'bp-home-focus-featured';
    if (mainStage.classList.contains(targetClass)) return;

    mainStage.classList.toggle('bp-home-focus-my', targetMode === 'my');
    mainStage.classList.toggle('bp-home-focus-featured', targetMode === 'featured');

    if (this._bpModeTimer) clearTimeout(this._bpModeTimer);
    // Recalibrar uma única vez após a transição de tamanho entre fila ativa e inativa
    this._bpModeTimer = setTimeout(() => {
      this._bpModeTimer = null;
      this.recenterVisibleBigPictureTracks?.();
    }, 260);
  }

GameLinkerApp.prototype.recenterVisibleBigPictureTracks = function() {
    const myTrack = document.getElementById('bp-home-my-track');
    const myCard = myTrack?.querySelector(`.bp-home-card[data-index="${this.bpHomeMyIndex || 0}"]`)
      || myTrack?.querySelector('.bp-home-card-empty');
    if (myTrack && myCard && !document.getElementById('bp-home-shelves')?.classList.contains('hidden')) {
      this.centerBigPictureTrack(myTrack, myCard);
    }
    const carTrack = document.getElementById('bp-carousel-track');
    const carCard = carTrack?.querySelector(`.bp-card[data-index="${this.bigPictureIndex || 0}"]`);
    if (carTrack && carCard && !document.getElementById('bp-carousel-wrap')?.classList.contains('hidden')) {
      this.centerBigPictureTrack(carTrack, carCard);
    }
  }

GameLinkerApp.prototype.closeBigPicture = async function() {
    if (this._bpClockInterval) {
      clearInterval(this._bpClockInterval);
      this._bpClockInterval = null;
    }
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
    const modal = document.querySelector('.modal-backdrop.in-bigpicture:not(.hidden), #sources-modal:not(.hidden), #recomp-setup-modal:not(.hidden), #cloudflare-challenge-modal:not(.hidden), #add-game-modal:not(.hidden), #scan-games-modal:not(.hidden)');
    return !!modal;
  }

GameLinkerApp.prototype.closeAllBigPictureModals = function() {
    this.closeCloudflareChallengeModal?.();
    this.closeRecompSetupModal?.();
    this.closeScanModal?.();
    this.closeAddGameModal?.();
    this.closeSourcesModal?.();
    this.closeModal?.();
    this.closeSettingsModal?.();
    this.closeProfilesModal?.();
    this.closeDownloadsModal?.();
    this.applyBigPictureZoneFocus?.();
  }

GameLinkerApp.prototype.applyBigPictureFilters = function(list, maxLimit = 0) {
    const src = Array.isArray(list) ? list : [];
    const plat = (this.bpFilterPlatform || 'all').toLowerCase();
    const type = this.bpFilterType || 'all';
    const sort = this.bpFilterSort || 'popularity-desc';
    const isAllPreSorted = (src === this.allGames) && sort === 'popularity-desc';

    let out = [];
    const needFullScan = !isAllPreSorted || !maxLimit;
    for (let i = 0; i < src.length; i++) {
      const g = src[i];
      if (!g) continue;
      if (plat !== 'all' && (g.platform || '').toLowerCase() !== plat) continue;
      if (type === 'magnet' && !(Array.isArray(g.uris) && g.uris.some(u => u.startsWith('magnet:')))) continue;
      if (type === 'direct' && !(Array.isArray(g.uris) && g.uris.some(u => !u.startsWith('magnet:')))) continue;
      if (type === 'installed' && !this.isGameInstalled(g)) continue;
      out.push(g);
      if (!needFullScan && out.length >= maxLimit) return out;
    }

    if (sort === 'title-asc') {
      out.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (sort === 'rating-desc') {
      out.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sort === 'year-desc') {
      out.sort((a, b) => (parseInt(b.year, 10) || 0) - (parseInt(a.year, 10) || 0));
    } else if (!isAllPreSorted) {
      out.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    }
    return maxLimit > 0 ? out.slice(0, maxLimit) : out;
  }

GameLinkerApp.prototype.filterBigPictureCategory = function(cat) {
    this.bigPictureCategory = cat;
    document.querySelectorAll('.bp-cat-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.cat === cat);
    });

    const homeShelves = document.getElementById('bp-home-shelves');
    const carouselWrap = document.getElementById('bp-carousel-wrap');
    const carouselHeading = document.getElementById('bp-carousel-heading');
    const mainStage = document.getElementById('bp-main-stage');

    if (cat === 'home' && !this.bigPictureSearchQuery) {
      if (homeShelves) homeShelves.classList.remove('hidden');
      if (carouselHeading) carouselHeading.classList.remove('hidden');
      if (carouselWrap) carouselWrap.classList.remove('hidden');
      if (mainStage) mainStage.classList.add('is-home-dual');
      this.renderBigPictureHome();
      return;
    }

    if (homeShelves) homeShelves.classList.add('hidden');
    if (carouselHeading) carouselHeading.classList.add('hidden');
    if (mainStage) mainStage.classList.remove('is-home-dual', 'bp-home-focus-my', 'bp-home-focus-featured');
    if (carouselWrap) carouselWrap.classList.remove('hidden');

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
      list = this.applyBigPictureFilters(list);
    } else if (cat === 'recomp') {
      list = this.applyBigPictureFilters((this.allGames || []).filter(g => g.hasRecomp || g.platform === 'recomp' || g.is_recomp)).slice(0, 40);
    } else if (cat === 'favorites') {
      list = this.applyBigPictureFilters((this.allGames || []).filter(g => this.favorites && this.favorites.has(g.id))).slice(0, 40);
    } else if (cat === 'recent') {
      const libSorted = (this.library || []).slice().sort((a, b) => (b.last_played_at ? new Date(b.last_played_at).getTime() : 0) - (a.last_played_at ? new Date(a.last_played_at).getTime() : 0));
      list = this.applyBigPictureFilters(libSorted.map(inst => this.getGameById(inst.game_id) || { id: inst.game_id || inst.id, title: inst.title, platform: inst.platform || 'pc', coverUrl: inst.cover_url, bannerUrl: inst.banner_url, rating: 5.0, genre: 'Recent', year: 2024 })).slice(0, 30);
    } else if (cat === 'all') {
      list = this.applyBigPictureFilters(this.allGames || [], 60);
    } else if (cat === 'downloads') {
      const isEn = this.currentLang === 'en-US';
      const torrents = (this.torrentTasks || []).map(t => {
        const full = t.game_id ? this.getGameById(t.game_id) : null;
        if (full) {
          return { ...full, isDownloadItem: true, downloadType: 'torrent', taskData: t };
        }
        return {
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
        if (full) {
          return { ...full, isDownloadItem: true, downloadType: 'direct', taskData: d };
        }
        return {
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
      // Fallback: Populares + Biblioteca combinados
      const hot = this.applyBigPictureFilters(this.allGames || [], 30);
      const lib = (this.library || []).slice(0, 6).map(inst => this.getGameById(inst.game_id)).filter(Boolean);
      const combined = [...lib, ...hot];
      const seen = new Set();
      list = combined.filter(g => {
        if (!g || seen.has(g.id)) return false;
        seen.add(g.id);
        return true;
      });
    }

    if (list.length === 0 && cat !== 'downloads') {
      const isEn = this.currentLang === 'en-US';
      const emptyLabels = {
        library: isEn ? ['No Installed Games', 'Add or install games to see them in your Library.'] : ['Sem Jogos na Biblioteca', 'Adicione ou instale jogos para os ver na Biblioteca.'],
        favorites: isEn ? ['No Favorite Games', 'Press X on any game to mark it as a favorite.'] : ['Sem Favoritos', 'Prima X em qualquer jogo para o adicionar aos favoritos.'],
        recent: isEn ? ['No Recently Played Games', 'Launch a game from your library to track recent sessions.'] : ['Sem Jogos Recentes', 'Inicie um jogo da sua biblioteca para registar sessões recentes.'],
        recomp: isEn ? ['No Recomp Games Found', 'Enable the RecompLauncher Hub source or adjust filters.'] : ['Sem Jogos Recomp', 'Ative a fonte RecompLauncher Hub ou ajuste os filtros.']
      };
      const [emptyTitle, emptyDesc] = emptyLabels[cat] || (isEn ? ['No Results', 'No games match your current filters.'] : ['Sem Resultados', 'Nenhum jogo corresponde aos filtros atuais.']);
      list = [{
        id: `bp_empty_${cat}`,
        title: emptyTitle,
        platform: 'pc',
        coverUrl: 'icons/icon.png',
        rating: 5.0,
        genre: isEn ? 'Empty' : 'Vazio',
        year: 2025,
        description: emptyDesc,
        isEmptyState: true
      }];
    }

    this.bigPictureGames = list;
    this.bpFocusZone = 'cards';
    this.renderBigPictureTrack();
    this.focusBigPictureGame(0);
  }

GameLinkerApp.prototype.renderBigPictureHome = function() {
    const isEn = this.currentLang === 'en-US';
    // 1. Ordenar "Os Meus Jogos" por mais recentemente jogados (last_played_at desc), depois por adição mais recente
    const sortedLib = (this.library || []).slice().sort((a, b) => {
      const aPlay = a.last_played_at ? new Date(a.last_played_at).getTime() : 0;
      const bPlay = b.last_played_at ? new Date(b.last_played_at).getTime() : 0;
      if (aPlay !== bPlay) return bPlay - aPlay;
      const aAdd = a.added_at ? new Date(a.added_at).getTime() : 0;
      const bAdd = b.added_at ? new Date(b.added_at).getTime() : 0;
      return bAdd - aAdd;
    });

    const myRaw = sortedLib.map(inst => {
      const full = this.getGameById(inst.game_id);
      if (full) {
        return { ...full, _lastPlayedAt: inst.last_played_at || null, _addedAt: inst.added_at || null };
      }
      return {
        id: inst.game_id || inst.id,
        title: inst.title,
        platform: inst.platform || 'pc',
        coverUrl: inst.cover_url,
        bannerUrl: inst.banner_url,
        logoUrl: inst.logo_url,
        rating: 5.0,
        genre: isEn ? 'Library' : 'Biblioteca',
        year: 2024,
        _lastPlayedAt: inst.last_played_at || null,
        _addedAt: inst.added_at || null
      };
    });

    // Se a ordenação estiver no padrão, preservar exatamente a ordem de recentes jogados em "Os Meus Jogos"
    const isDefaultSort = !this.bpFilterSort || this.bpFilterSort === 'popularity-desc';
    const platFilter = this.bpFilterPlatform || 'all';
    const typeFilter = this.bpFilterType || 'all';
    if (isDefaultSort) {
      this.bpHomeMyGames = myRaw.filter(g => {
        if (platFilter !== 'all' && (g.platform || '').toLowerCase() !== platFilter.toLowerCase()) return false;
        if (typeFilter === 'magnet' && !(Array.isArray(g.uris) && g.uris.some(u => u.startsWith('magnet:')))) return false;
        if (typeFilter === 'direct' && !(Array.isArray(g.uris) && g.uris.some(u => !u.startsWith('magnet:')))) return false;
        if (typeFilter === 'installed' && !this.isGameInstalled(g)) return false;
        return true;
      });
    } else {
      this.bpHomeMyGames = this.applyBigPictureFilters(myRaw);
    }

    // 2. Jogos em Destaque no Carrossel Central Grande (streaming rápido até 28 sem copiar 34k)
    const myIds = new Set(this.bpHomeMyGames.map(g => String(g.id)));
    const rawFeat = this.applyBigPictureFilters(this.allGames || [], 28 + myIds.size);
    const featuredPool = rawFeat.filter(g => !myIds.has(String(g.id)));
    this.bpHomeFeaturedGames = featuredPool.length > 0 ? featuredPool.slice(0, 28) : rawFeat.slice(0, 28);
    this.bigPictureGames = this.bpHomeFeaturedGames;

    const myCountEl = document.getElementById('bp-home-my-count');
    const featCountEl = document.getElementById('bp-home-featured-count');
    if (myCountEl) myCountEl.textContent = this.bpHomeMyGames.length;
    if (featCountEl) featCountEl.textContent = this.bpHomeFeaturedGames.length;

    const myTrack = document.getElementById('bp-home-my-track');
    if (myTrack) {
      if (this.bpHomeMyGames.length === 0) {
        myTrack.innerHTML = `
          <div class="bp-home-card-empty" data-shelf="my">
            <span style="display:inline-flex; color:var(--accent-cyan);">${azIcon('gamepad', 22)}</span>
            <span>${isEn ? 'No games in your Library yet. Press Down to browse Featured!' : 'Ainda sem jogos na Biblioteca. Prime Baixo para explorar os Destaques!'}</span>
          </div>
        `;
      } else {
        let html = '';
        this.bpHomeMyGames.forEach((g, idx) => {
          const cleanTitle = this.cleanGameTitle(g.title || '').toLowerCase().trim();
          const coverUrl = g.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get((g.title || '').toLowerCase().trim()) || 'icons/icon.png';
          const isRecomp = g.hasRecomp || g.platform === 'recomp' || g.is_recomp;
          const badge = isRecomp ? 'RECOMP' : (g.platform || 'PC').toUpperCase();
          html += `
            <div class="bp-home-card" data-shelf="my" data-index="${idx}" onclick="app.focusBigPictureHomeCard('my', ${idx})">
              <img src="${coverUrl}" alt="${this.escapeHtml(g.title)}" onerror="this.src='icons/icon.png'">
              <div class="bp-card-badge">${badge}</div>
            </div>
          `;
        });
        myTrack.innerHTML = html;
      }
    }

    // Renderizar Carrossel Grande Central com "Jogos em Destaque"
    this.renderBigPictureTrack();
    this.bigPictureIndex = 0;

    // Centralizar o primeiro card do carrossel de destaques
    const carTrack = document.getElementById('bp-carousel-track');
    const firstCarCard = carTrack?.querySelector('.bp-card[data-index="0"]');
    if (carTrack && firstCarCard) {
      this.centerBigPictureTrack(carTrack, firstCarCard);
    }

    if (this.bpHomeMyGames.length > 0) {
      this.bpHomeActiveShelf = 'my';
      this.bpFocusZone = 'shelf-my';
      this.setHomeDualActiveShelfMode('my');
      this.focusBigPictureHomeCard('my', 0);
    } else if (this.bpHomeFeaturedGames.length > 0) {
      this.bpHomeActiveShelf = 'cards';
      this.bpFocusZone = 'cards';
      this.setHomeDualActiveShelfMode('featured');
      this.focusBigPictureGame(0);
    } else {
      const emptyCard = document.querySelector('#bp-home-my-track .bp-home-card-empty');
      const myTrackEl = document.getElementById('bp-home-my-track');
      this.setHomeDualActiveShelfMode('featured');
      if (myTrackEl && emptyCard) this.centerBigPictureTrack(myTrackEl, emptyCard);
      this.bpFocusZone = 'categories';
    }
  }

GameLinkerApp.prototype.focusBigPictureHomeCard = function(shelfKey, index) {
    const list = this.bpHomeMyGames || [];
    if (!list || list.length === 0) return;
    const clamped = Math.max(0, Math.min(index, list.length - 1));
    this.bpHomeActiveShelf = 'my';
    this.bpFocusZone = 'shelf-my';
    this.bpHomeMyIndex = clamped;
    this.setHomeDualActiveShelfMode('my');

    document.querySelectorAll('.bp-home-card, .bp-card, .gamepad-focused').forEach(el => {
      el.classList.remove('active', 'focused', 'gamepad-focused');
    });
    const track = document.getElementById('bp-home-my-track');
    const targetCard = track ? track.querySelector(`.bp-home-card[data-index="${clamped}"]`) : null;
    if (targetCard) {
      targetCard.classList.add('active', 'focused', 'gamepad-focused');
      this.centerBigPictureTrack(track, targetCard);
    }
    this.updateBigPictureSpotlight(list[clamped]);
  }

GameLinkerApp.prototype.filterBigPictureSearch = function(rawQuery) {
    this.bigPictureSearchQuery = (rawQuery || '').trim();
    const query = this.bigPictureSearchQuery.toLowerCase();
    const clearBtn = document.getElementById('bp-search-clear');
    if (clearBtn) clearBtn.classList.toggle('hidden', !this.bigPictureSearchQuery);

    const oskPreview = document.getElementById('bp-osk-preview-text');
    if (oskPreview) oskPreview.textContent = this.bigPictureSearchQuery || (this.currentLang === 'en-US' ? 'Type to search catalog...' : 'Digite para pesquisar no catálogo...');

    if (!query) {
      this.filterBigPictureCategory(this.bigPictureCategory || 'home');
      return;
    }

    const homeShelves = document.getElementById('bp-home-shelves');
    const carouselWrap = document.getElementById('bp-carousel-wrap');
    const carouselHeading = document.getElementById('bp-carousel-heading');
    const mainStage = document.getElementById('bp-main-stage');
    if (homeShelves) homeShelves.classList.add('hidden');
    if (carouselHeading) carouselHeading.classList.add('hidden');
    if (mainStage) mainStage.classList.remove('is-home-dual', 'bp-home-focus-my', 'bp-home-focus-featured');
    if (carouselWrap) carouselWrap.classList.remove('hidden');

    const matches = this.applyBigPictureFilters((this.allGames || []).filter(g => {
      const title = (g.title || '').toLowerCase();
      const clean = this.cleanGameTitle(g.title || '').toLowerCase();
      const genre = (g.genre || '').toLowerCase();
      const plat = (g.platform || '').toLowerCase();
      return title.includes(query) || clean.includes(query) || genre.includes(query) || plat.includes(query);
    })).slice(0, 40);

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
      this.filterBigPictureCategory(this.bigPictureCategory || 'home');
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
    { label: 'Backspace', action: 'backspace', class: 'wide-key action-key' },
    { label: 'Space', action: 'space', class: 'space-key' },
    { label: 'Clear', action: 'clear', class: 'wide-key' },
    { label: 'Done', action: 'submit', class: 'wide-key action-key' }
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

    // Foco de volta à zona ativa do Big Picture
    if (this.bpFocusZone === 'shelf-my' && this.bpHomeMyGames?.length > 0) {
      this.focusBigPictureHomeCard('my', this.bpHomeMyIndex || 0);
    } else {
      this.bpFocusZone = 'cards';
      this.focusBigPictureGame(this.bigPictureIndex || 0);
    }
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
      let platformBadge = isRecomp ? 'RECOMP' : (g.platform || 'PC').toUpperCase();
      if (g.isDownloadItem) {
        platformBadge = (g.taskData?.status || 'DL').toUpperCase();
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
    this.bpFocusZone = 'cards';
    if (this.bigPictureCategory === 'home' && !this.bigPictureSearchQuery) {
      this.setHomeDualActiveShelfMode('featured');
    }
    const game = this.bigPictureGames[clamped];
    if (!game) return;

    // 1. Atualiza classes ativas e focadas nos cards (limpando eventual foco da fila superior)
    document.querySelectorAll('.bp-home-card, .gamepad-focused').forEach(el => el.classList.remove('active', 'focused', 'gamepad-focused'));
    const cards = document.querySelectorAll('.bp-card');
    cards.forEach((card, idx) => {
      if (idx === clamped) {
        card.classList.add('active', 'focused', 'gamepad-focused');
      } else {
        card.classList.remove('active', 'focused', 'gamepad-focused');
      }
    });

    // 2. Centralização exata do card selecionado na tela
    const track = document.getElementById('bp-carousel-track');
    const activeCard = cards[clamped];
    this.centerBigPictureTrack(track, activeCard);

    this.updateBigPictureSpotlight(game);
  }

GameLinkerApp.prototype.updateBigPictureSpotlight = function(game) {
    if (!game) return;
    this.bpActiveFocusedGame = game;

    // 3. Atualiza Backdrop ambiente com Hero ou Capa
    const ambientBg = document.getElementById('bp-ambient-bg');
    const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
    const canonTitle = this.canonicalGameTitle(game.title || '').toLowerCase().trim();
    const coverUrl = game.coverUrl || this.clientCoverCache.get(cleanTitle) || 'icons/icon.png';
    const heroUrl = this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(canonTitle) || game.bannerUrl || coverUrl;
    if (ambientBg) {
      ambientBg.style.backgroundImage = `url("${heroUrl}")`;
    }

    // 4. Atualiza Spotlight Info + Deteção de Proporção de Logótipos (Emblemas vs Wordmarks)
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

    const applyLogoPresentation = () => {
      if (!spotLogoImg || !spotTitle) return;
      const w = spotLogoImg.naturalWidth || 0;
      const h = spotLogoImg.naturalHeight || 0;
      const ratio = h > 0 ? (w / h) : 3;
      spotLogoImg.classList.remove('hidden');
      // Nunca exibir o texto do título por cima/ao lado quando o logótipo já carregou
      spotTitle.classList.remove('bp-title-beside-emblem');
      spotTitle.classList.add('hidden');
      if (w > 0 && (ratio < 2.3 || w < 360)) {
        // Logótipo compacto/quadrado ou pequeno (ex: Zelda, How to Fish): amplia a altura para máxima legibilidade
        spotLogoImg.classList.add('bp-logo-emblem');
      } else {
        spotLogoImg.classList.remove('bp-logo-emblem');
      }
    };

    const logoCached = this.clientLogoCache.get(cleanTitle) || 
                       this.clientLogoCache.get(canonTitle) || 
                       this.clientLogoCache.get((game.title || '').toLowerCase().trim()) || 
                       game.logoUrl;

    if (!game.isEmptyState && logoCached) {
      if (spotTitle) {
        spotTitle.textContent = game.title;
        spotTitle.classList.remove('bp-title-beside-emblem');
        // Mostra o texto enquanto a imagem do logótipo carrega; o onload oculta-o automaticamente
        spotTitle.classList.remove('hidden');
      }
      if (spotLogoImg) {
        spotLogoImg.classList.add('hidden');
        spotLogoImg.onload = () => {
          if (this.bpActiveFocusedGame?.id === game.id) applyLogoPresentation();
        };
        spotLogoImg.onerror = () => {
          if (this.bpActiveFocusedGame?.id === game.id) {
            spotLogoImg.classList.add('hidden');
            if (spotTitle) spotTitle.classList.remove('hidden', 'bp-title-beside-emblem');
          }
        };
        spotLogoImg.src = logoCached;
        if (spotLogoImg.complete && spotLogoImg.naturalWidth > 0) {
          applyLogoPresentation();
        }
      }
    } else {
      if (spotTitle) {
        spotTitle.textContent = game.title;
        spotTitle.classList.remove('hidden', 'bp-title-beside-emblem');
      }
      if (spotLogoImg) {
        spotLogoImg.src = '';
        spotLogoImg.classList.add('hidden');
        spotLogoImg.classList.remove('bp-logo-emblem');
      }

      if (!game.isEmptyState) {
        apiFetch(`/api/logo?title=${encodeURIComponent(game.title)}`)
          .then(r => r.json())
          .then(res => {
            if (res.success && res.logoUrl) {
              this.clientLogoCache.set(cleanTitle, res.logoUrl);
              this.clientLogoCache.set(canonTitle, res.logoUrl);
              if (this.bpActiveFocusedGame?.id === game.id && spotLogoImg) {
                spotLogoImg.onload = () => {
                  if (this.bpActiveFocusedGame?.id === game.id) applyLogoPresentation();
                };
                spotLogoImg.onerror = () => {
                  if (this.bpActiveFocusedGame?.id === game.id) {
                    spotLogoImg.classList.add('hidden');
                    if (spotTitle) spotTitle.classList.remove('hidden', 'bp-title-beside-emblem');
                  }
                };
                spotLogoImg.src = res.logoUrl;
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
      if (spotRating) spotRating.textContent = '5.0';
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
      if (spotRating) spotRating.textContent = `${game.rating ? game.rating.toFixed(1) : '5.0'}`;
      if (spotGenre) spotGenre.textContent = game.genre || 'Ação / Aventura';
      if (spotYear) spotYear.textContent = game.year || '2024';
      if (playText) playText.textContent = isInstalled ? 'JOGAR AGORA' : 'INSTALAR / JOGAR';
      const achTrack = document.getElementById('bp-spot-ach-track');
      const achFill = document.getElementById('bp-spot-ach-fill');
      if (achTrack && achFill) {
        const cleanTitle = this.cleanGameTitle ? this.cleanGameTitle(game.title || '').toLowerCase().trim() : (game.title || '').toLowerCase().trim();
        const achInfo = this._achSummaryByTitle?.get(cleanTitle) || null;
        if (isInstalled && achInfo && achInfo.totalCount > 0) {
          const pct = Math.max(0, Math.min(100, Math.round((achInfo.unlockedCount / achInfo.totalCount) * 100)));
          achTrack.classList.remove('hidden');
          achFill.style.width = `${pct}%`;
        } else {
          achTrack.classList.add('hidden');
        }
      }
      if (favIcon) {
        const isFavNow = this.favorites.has(game.id);
        favIcon.innerHTML = isFavNow
          ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="var(--accent-cyan)" stroke="var(--accent-cyan)" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
          : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
      }
    }
  }

GameLinkerApp.prototype.getBigPictureFocusedGame = function() {
    if (this.bpActiveFocusedGame) return this.bpActiveFocusedGame;
    if (this.bpFocusZone === 'shelf-my') {
      return (this.bpHomeMyGames || [])[this.bpHomeMyIndex || 0] || null;
    }
    return (this.bigPictureGames || [])[this.bigPictureIndex || 0] || null;
  }

GameLinkerApp.prototype.getBigPictureZoneElements = function(zone) {
    const isVis = (el) => {
      if (!el || el.closest('.hidden') || el.classList.contains('hidden')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    if (zone === 'topbar') {
      return ['#bp-search-pill', '#bp-btn-downloads', '#bp-btn-settings', '#bp-user-pill', '#bp-btn-exit']
        .map(s => document.querySelector(s)).filter(isVis);
    }
    if (zone === 'categories') {
      return Array.from(document.querySelectorAll('.bp-cat-btn')).filter(isVis);
    }
    if (zone === 'filters') {
      return Array.from(document.querySelectorAll('#bp-filters-inline select, #bp-filters-inline button')).filter(isVis);
    }
    if (zone === 'actions') {
      return ['#bp-spot-btn-play', '#bp-spot-btn-details', '#bp-spot-btn-fav']
        .map(s => document.querySelector(s)).filter(isVis);
    }
    return [];
  }

GameLinkerApp.prototype.getBigPictureZonesOrder = function() {
    const isHome = this.bigPictureCategory === 'home' && !this.bigPictureSearchQuery;
    const hasMyGames = Array.isArray(this.bpHomeMyGames) && this.bpHomeMyGames.length > 0;
    return (isHome && hasMyGames)
      ? ['topbar', 'categories', 'filters', 'shelf-my', 'cards', 'actions']
      : ['topbar', 'categories', 'filters', 'cards', 'actions'];
  }

GameLinkerApp.prototype.applyBigPictureZoneFocus = function() {
    document.querySelectorAll('.gamepad-focused').forEach(el => el.classList.remove('gamepad-focused'));
    const zone = this.bpFocusZone;
    if (zone === 'shelf-my') {
      if (this.bpHomeMyGames && this.bpHomeMyGames.length > 0) this.focusBigPictureHomeCard('my', this.bpHomeMyIndex || 0);
      else {
        const emptyCard = document.querySelector('#bp-home-my-track .bp-home-card-empty');
        if (emptyCard) emptyCard.classList.add('gamepad-focused');
      }
      return;
    }
    if (zone === 'cards') {
      this.focusBigPictureGame(this.bigPictureIndex || 0);
      return;
    }
    const els = this.getBigPictureZoneElements(zone);
    if (els.length === 0) return;
    this.bpZoneIndex = Math.max(0, Math.min(this.bpZoneIndex || 0, els.length - 1));
    const el = els[this.bpZoneIndex];
    if (el) {
      el.classList.add('gamepad-focused');
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }

GameLinkerApp.prototype.navigateBigPictureZone = function(dir) {
    const zones = this.getBigPictureZonesOrder();
    if (!zones.includes(this.bpFocusZone)) {
      this.bpFocusZone = (zones.includes('shelf-my') && this.bpHomeMyGames?.length > 0) ? 'shelf-my' : 'cards';
    }

    if (dir === 'left' || dir === 'right') {
      const delta = dir === 'left' ? -1 : 1;
      if (this.bpFocusZone === 'cards') {
        this.navigateBigPicture(delta);
      } else if (this.bpFocusZone === 'shelf-my') {
        this.focusBigPictureHomeCard('my', (this.bpHomeMyIndex || 0) + delta);
      } else {
        const els = this.getBigPictureZoneElements(this.bpFocusZone);
        if (els.length > 0) {
          this.bpZoneIndex = ((this.bpZoneIndex || 0) + delta + els.length) % els.length;
          this.applyBigPictureZoneFocus();
        }
      }
      return;
    }

    // Vertical movement (up / down) across all Big Picture zones
    const curIdx = zones.indexOf(this.bpFocusZone);
    const step = dir === 'up' ? -1 : 1;
    let nextIdx = curIdx + step;
    while (nextIdx >= 0 && nextIdx < zones.length) {
      const candidate = zones[nextIdx];
      if (candidate === 'shelf-my' || candidate === 'cards' || this.getBigPictureZoneElements(candidate).length > 0) {
        this.bpFocusZone = candidate;
        this.bpZoneIndex = 0;
        this.applyBigPictureZoneFocus();
        return;
      }
      nextIdx += step;
    }
  }

GameLinkerApp.prototype.activateBigPictureFocusedElement = function() {
    const zone = this.bpFocusZone;
    if (zone === 'cards' || zone === 'shelf-my') {
      this.launchBigPictureFocusedGame();
      return;
    }
    const els = this.getBigPictureZoneElements(zone);
    const el = els[this.bpZoneIndex || 0];
    if (!el) return;
    if (el.id === 'bp-search-pill') {
      this.openOSK();
    } else if (el.tagName === 'SELECT') {
      const opts = el.options;
      if (opts && opts.length > 0) {
        el.selectedIndex = (el.selectedIndex + 1) % opts.length;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    } else {
      el.click();
    }
  }

GameLinkerApp.prototype.backBigPictureZone = function() {
    if (this.bpFocusZone !== 'cards' && this.bpFocusZone !== 'shelf-my') {
      const isHome = this.bigPictureCategory === 'home' && !this.bigPictureSearchQuery;
      this.bpFocusZone = (isHome && this.bpHomeMyGames?.length > 0) ? 'shelf-my' : 'cards';
      this.applyBigPictureZoneFocus();
    } else {
      this.closeBigPicture();
    }
  }

GameLinkerApp.prototype.navigateBigPicture = function(delta) {
    this.focusBigPictureGame((this.bigPictureIndex || 0) + delta);
  }

GameLinkerApp.prototype.launchBigPictureFocusedGame = function() {
    const game = this.getBigPictureFocusedGame();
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
          this.pauseDownload(id);
        } else if (task.status === 'paused') {
          this.resumeDownload(id);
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
      this.showToast(`Iniciando ${game.title}...`, 'info');
      this.launchGame(isInstalled.id);
    } else {
      // Abre detalhes diretamente dentro do Big Picture
      this.openModalForBigPictureFocusedGame();
    }
  }

GameLinkerApp.prototype.openModalForBigPictureFocusedGame = function() {
    const game = this.getBigPictureFocusedGame();
    if (!game || game.isEmptyState) return;
    this.openModal(game.id);
  }

GameLinkerApp.prototype.toggleFavoriteBigPictureFocusedGame = function() {
    const game = this.getBigPictureFocusedGame();
    if (!game || game.isEmptyState) return;
    const isFav = this.toggleFavorite(game.id);
    const favIcon = document.getElementById('bp-spot-fav-icon');
    if (favIcon) favIcon.innerHTML = isFav
      ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="var(--accent-cyan)" stroke="var(--accent-cyan)" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
    this.showToast(isFav ? `"${game.title}" adicionado aos favoritos!` : `"${game.title}" removido dos favoritos!`, 'info');
  }
