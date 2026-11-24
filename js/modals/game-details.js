/**
 * AZMEUS - Game Details & Versions Modal
 */

GameLinkerApp.prototype.openModal = async function(id) {
    const game = this.getGameById(id);
    if (!game) return;
    this.activeModalGame = game;
    this.modalPlatformFilter = 'all';

    // Inicializar filtros multi-seleção de plataformas e fontes
    const allSources = game.sources || [];
    const allPlatKeys = [...new Set(allSources.map(s => (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc')))];
    const allSourceNames = [...new Set(allSources.map(s => s.sourceName || 'Unknown'))];
    this.modalSelectedPlatforms = new Set(allPlatKeys.length > 0 ? allPlatKeys : [game.platform || 'pc']);
    this.modalSelectedSources = new Set(allSourceNames.length > 0 ? allSourceNames : [game.sourceName || 'Unknown']);
    this.modalCollapsedGroups = new Set();
    this.activeModalDropdown = null;

    // Prioridade inteligente de fonte inicial:
    // 1. Filtro ativo do utilizador, ou
    // 2. Recomp Nativo (se existir), ou
    // 3. Versão PC Nativa (se existir), ou
    // 4. Primeira fonte disponível
    let initialSource = null;
    if (game.sources && game.sources.length > 0) {
      if (this.currentPlatform !== 'all') {
        initialSource = game.sources.find(s => s.platform === this.currentPlatform);
      }
      if (!initialSource) {
        initialSource = game.sources.find(s => s.is_recomp || s.platform === 'recomp') ||
                        game.sources.find(s => s.platform === 'pc') ||
                        game.sources[0];
      }
    }
    if (!initialSource) initialSource = game;
    this.activeModalSource = initialSource;

    const cfg = PLATFORM_CONFIG[initialSource.platform] || PLATFORM_CONFIG[game.platform] || {
      name: initialSource.platform || game.platform,
      badge: (initialSource.platform || game.platform || 'OUTROS').toUpperCase(),
      color: '#64748b',
      bg: 'rgba(100, 116, 139, 0.15)',
      icon: '🎮'
    };

    // Renderiza dados do jogo, abas de plataforma e lista de fontes/versões
    this.renderModalGameInfo(game, initialSource);
    this.renderModalSourcesList(game, initialSource, 'all');

    // Destaque PC Recomp Integrado (Agente 2)
    const recompHighlightEl = document.getElementById('modal-recomp-highlight-card');
    const hasRecomp = game.hasRecomp || (game.sources && game.sources.some(s => s.is_recomp || s.platform === 'recomp'));
    if (recompHighlightEl) {
      if (hasRecomp) {
        recompHighlightEl.classList.remove('hidden');
        const recompActionBtn = document.getElementById('btn-recomp-highlight-action');
        if (recompActionBtn) {
          recompActionBtn.onclick = () => {
            const recompSrc = game.sources?.find(s => s.is_recomp || s.platform === 'recomp') || game;
            this.handleSetupRecomp(recompSrc.id || game.id);
          };
        }
      } else {
        recompHighlightEl.classList.add('hidden');
      }
    }

    // Consulta HowLongToBeat (Agente 5)
    const hltbBar = document.getElementById('modal-hltb-bar');
    if (hltbBar) {
      apiFetch(`/api/hltb?title=${encodeURIComponent(game.title)}`)
        .then(r => r.json())
        .then(data => {
          if (data.success && data.hltb) {
            const ms = document.getElementById('hltb-main-story');
            const me = document.getElementById('hltb-main-extra');
            const mc = document.getElementById('hltb-completionist');
            if (ms) ms.textContent = data.hltb.mainStory || '-';
            if (me) me.textContent = data.hltb.mainExtra || '-';
            if (mc) mc.textContent = data.hltb.completionist || '-';
            hltbBar.classList.remove('hidden');
          } else {
            hltbBar.classList.add('hidden');
          }
        }).catch(() => hltbBar.classList.add('hidden'));
    }

    // Consulta Saves e Snapshots do Jogo (Agente 4)
    const savesSection = document.getElementById('modal-saves-section');
    if (savesSection) {
      savesSection.classList.remove('hidden');
      apiFetch(`/api/saves/detect?title=${encodeURIComponent(game.title)}&gameId=${encodeURIComponent(game.id)}`)
        .then(r => r.json())
        .then(data => {
          const pathEl = document.getElementById('saves-detected-path');
          const tagEl = document.getElementById('saves-status-tag');
          if (data.success && data.detected && data.primarySavePath) {
            if (pathEl) pathEl.textContent = data.primarySavePath;
            if (tagEl) {
              tagEl.textContent = 'Save Local Detetado';
              tagEl.style.background = 'rgba(34, 197, 94, 0.15)';
              tagEl.style.color = '#4ade80';
            }
          } else {
            if (pathEl) pathEl.textContent = 'Nenhum save local identificado ainda.';
            if (tagEl) {
              tagEl.textContent = 'Sem Save Ativo';
              tagEl.style.background = 'rgba(234, 179, 8, 0.15)';
              tagEl.style.color = '#facc15';
            }
          }
        }).catch(() => {});
      this.refreshSavesList(game.id);
    }

    // Carregar Conquistas do Jogo em Tempo Real (Agente 4)
    this.loadModalGameAchievements(game);

    // Botão de Encerrar Processo
    const killBtn = document.getElementById('modal-kill-game-btn');
    if (killBtn) {
      const isRunning = this.runningSessions && this.runningSessions.has(game.id);
      if (isRunning) {
        killBtn.classList.remove('hidden');
        killBtn.onclick = () => this.killGame(game.id);
      } else {
        killBtn.classList.add('hidden');
      }
    }

    // Capa do modal
    this.dom.modalCoverImg.classList.add('hidden');
    if (this.dom.modalCoverBanner) this.dom.modalCoverBanner.classList.remove('has-cover');
    this.dom.modalCoverPlaceholder.innerHTML = `<span>${cfg.icon || '🎮'}</span>`;
    this.dom.modalCoverPlaceholder.classList.remove('hidden');
    this.dom.modalCoverPlaceholder.style.display = 'flex';

    const backdropEl = document.getElementById('modal-cover-backdrop');
    if (this.dom.modalCoverBanner) this.dom.modalCoverBanner.classList.remove('is-vertical');
    if (backdropEl) backdropEl.classList.add('hidden');

    const setModalCover = (url) => {
      if (backdropEl) {
        backdropEl.src = url;
        backdropEl.classList.remove('hidden');
      }
      this.dom.modalCoverImg.src = url;
      this.dom.modalCoverImg.onload = () => {
        const isVertical = this.dom.modalCoverImg.naturalHeight > (this.dom.modalCoverImg.naturalWidth * 1.05);
        if (this.dom.modalCoverBanner) {
          this.dom.modalCoverBanner.classList.add('has-cover');
          if (isVertical) this.dom.modalCoverBanner.classList.add('is-vertical');
          else this.dom.modalCoverBanner.classList.remove('is-vertical');
        }
        this.dom.modalCoverImg.classList.remove('hidden');
        this.dom.modalCoverPlaceholder.classList.add('hidden');
        this.dom.modalCoverPlaceholder.style.display = 'none';
      };
      this.dom.modalCoverImg.onerror = () => {
        this.dom.modalCoverImg.classList.add('hidden');
        if (backdropEl) backdropEl.classList.add('hidden');
        if (this.dom.modalCoverBanner) {
          this.dom.modalCoverBanner.classList.remove('has-cover');
          this.dom.modalCoverBanner.classList.remove('is-vertical');
        }
        this.dom.modalCoverPlaceholder.classList.remove('hidden');
        this.dom.modalCoverPlaceholder.style.display = 'flex';
      };
    };

    // Configurar Logo Oficial do SteamGridDB ou Título Estilizado no canto inferior esquerdo do Hero
    if (this.dom.modalHeroLogoImg) {
      this.dom.modalHeroLogoImg.src = '';
      this.dom.modalHeroLogoImg.classList.add('hidden');
    }
    if (this.dom.modalHeroTitleText) {
      this.dom.modalHeroTitleText.textContent = game.title;
      this.dom.modalHeroTitleText.classList.remove('hidden');
    }

    const setModalLogo = (logoUrl) => {
      if (!logoUrl || !this.dom.modalHeroLogoImg) return;
      this.dom.modalHeroLogoImg.src = logoUrl;
      this.dom.modalHeroLogoImg.onload = () => {
        if (this.activeModalGame?.id === game.id) {
          this.dom.modalHeroLogoImg.classList.remove('hidden');
          if (this.dom.modalHeroTitleText) this.dom.modalHeroTitleText.classList.add('hidden');
        }
      };
      this.dom.modalHeroLogoImg.onerror = () => {
        if (this.activeModalGame?.id === game.id) {
          this.dom.modalHeroLogoImg.classList.add('hidden');
          if (this.dom.modalHeroTitleText) {
            this.dom.modalHeroTitleText.textContent = game.title;
            this.dom.modalHeroTitleText.classList.remove('hidden');
          }
        }
      };
    };

    // Configurar pasta padrão de instalação para este jogo
    if (this.dom.modalInstallDirInput) {
      this.dom.modalInstallDirInput.value = this.settings.downloadDir || 'D:\\Games';
    }
    if (this.dom.btnModalChangeInstallDir) {
      this.dom.btnModalChangeInstallDir.onclick = async () => {
        const chosen = await this.pickFolder(this.currentLang === 'en-US' ? 'Select installation folder' : 'Selecione a pasta de instalação');
        if (chosen && this.dom.modalInstallDirInput) {
          this.dom.modalInstallDirInput.value = chosen;
          this.settings.downloadDir = chosen;
          this.saveSettings();
        }
      };
    }

    // Buscar Hero oficial do SteamGridDB para o topo do modal (imagem de alta resolução 1920x620)
    const clean = this.canonicalGameTitle(game.title).toLowerCase().trim();
    let heroCached = this.clientHeroCache.get(clean) || this.clientHeroCache.get(game.title);
    if (!heroCached && game.bannerUrl && !game.bannerUrl.includes('/grid/') && !game.bannerUrl.includes('/thumb/')) {
      heroCached = game.bannerUrl;
    }
    const logoCached = this.clientLogoCache.get(clean) || this.clientLogoCache.get(game.title) || game.logoUrl;

    if (logoCached) {
      setModalLogo(logoCached);
    }

    if (heroCached) {
      setModalCover(heroCached);
      if (!logoCached) {
        apiFetch(`/api/logo?title=${encodeURIComponent(game.title)}`)
          .then(r => r.json())
          .then(res => {
            if (res.success && res.logoUrl) {
              this.clientLogoCache.set(clean, res.logoUrl);
              if (this.activeModalGame?.id === game.id) setModalLogo(res.logoUrl);
            }
          }).catch(() => {});
      }
    } else {
      // Buscar hero e logo dedicados via SteamGridDB API
      apiFetch(`/api/hero?title=${encodeURIComponent(game.title)}`)
        .then(r => r.json())
        .then(res => {
          if (res.success && res.heroUrl) {
            this.clientHeroCache.set(clean, res.heroUrl);
            if (this.activeModalGame?.id === game.id) {
              setModalCover(res.heroUrl);
            }
            if (res.logoUrl && !logoCached) {
              this.clientLogoCache.set(clean, res.logoUrl);
              if (this.activeModalGame?.id === game.id) setModalLogo(res.logoUrl);
            }
          } else {
            // Se não houver hero, usar capa padrão (grid) como fallback
            const fallbackCover = this.clientCoverCache.get(clean) || game.coverUrl;
            if (fallbackCover && this.activeModalGame?.id === game.id) {
              setModalCover(fallbackCover);
            } else {
              apiFetch(`/api/cover?title=${encodeURIComponent(game.title)}`)
                .then(r2 => r2.json())
                .then(res2 => {
                  const cUrl = res2.coverUrl || res2.url;
                  if (cUrl) {
                    this.clientCoverCache.set(clean, cUrl);
                    if (this.activeModalGame?.id === game.id) setModalCover(cUrl);
                  }
                }).catch(() => {});
            }
          }

          if (!logoCached && (!res || !res.logoUrl)) {
            apiFetch(`/api/logo?title=${encodeURIComponent(game.title)}`)
              .then(r3 => r3.json())
              .then(res3 => {
                if (res3.success && res3.logoUrl) {
                  this.clientLogoCache.set(clean, res3.logoUrl);
                  if (this.activeModalGame?.id === game.id) setModalLogo(res3.logoUrl);
                }
              }).catch(() => {});
          }
        })
        .catch(() => {
          const fallbackCover = this.clientCoverCache.get(clean) || game.coverUrl;
          if (fallbackCover && this.activeModalGame?.id === game.id) {
            setModalCover(fallbackCover);
          }
        });
    }

    const isEn = this.currentLang === 'en-US';
    const inLibrary = this.getGameInLibrary(game);
    const isInstalled = this.isGameInstalled(game);

    if (isInstalled) {
      if (this.dom.modalPlayGameBtn) {
        this.dom.modalPlayGameBtn.classList.remove('hidden');
        this.dom.modalPlayGameBtn.innerHTML = `<span>▶ ${isEn ? 'Play Now' : 'Jogar Agora'}</span>`;
        this.dom.modalPlayGameBtn.onclick = () => {
          this.closeModal();
          this.launchGame(isInstalled.id);
        };
      }
      if (this.dom.modalAddLibraryBtn) {
        this.dom.modalAddLibraryBtn.innerHTML = `<span>✔ ${isEn ? 'In Library (Installed)' : 'Na Biblioteca (Instalado)'}</span>`;
        this.dom.modalAddLibraryBtn.onclick = () => {
          this.closeModal();
          this.switchView('library');
        };
      }
    } else if (inLibrary) {
      if (this.dom.modalPlayGameBtn) {
        this.dom.modalPlayGameBtn.classList.add('hidden');
      }
      if (this.dom.modalAddLibraryBtn) {
        this.dom.modalAddLibraryBtn.innerHTML = `<span>✔ ${isEn ? 'In Library' : 'Na Biblioteca'}</span>`;
        this.dom.modalAddLibraryBtn.onclick = () => {
          this.closeModal();
          this.switchView('library');
        };
      }
    } else {
      if (this.dom.modalPlayGameBtn) {
        this.dom.modalPlayGameBtn.classList.add('hidden');
      }
      if (this.dom.modalAddLibraryBtn) {
        this.dom.modalAddLibraryBtn.innerHTML = `<span>📁 ${isEn ? 'Add to Library' : 'Adicionar à Biblioteca'}</span>`;
        this.dom.modalAddLibraryBtn.onclick = async () => {
          const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
          const coverUrl = game.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get((game.title || '').toLowerCase().trim()) || '';
          const inst = {
            id: 'inst_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
            game_id: String(game.id),
            title: game.title,
            platform: game.platform || 'pc',
            executable_path: '',
            working_dir: '',
            launch_arguments: '',
            cover_url: coverUrl,
            banner_url: game.bannerUrl || '',
            added_at: new Date().toISOString(),
            total_play_time_seconds: 0,
            last_played_at: null,
            status: 'not_installed',
            uris: game.uris || [],
            file_size: game.fileSize || ''
          };
          await this.saveInstallation(inst);
          this.dom.modalAddLibraryBtn.innerHTML = `<span>✔ ${isEn ? 'In Library' : 'Na Biblioteca'}</span>`;
          this.dom.modalAddLibraryBtn.onclick = () => {
            this.closeModal();
            this.switchView('library');
          };
          this.showToast(isEn ? `Added "${game.title}" to your library!` : `"${game.title}" adicionado à sua biblioteca!`, 'success');

          if (!coverUrl) {
            try {
              const res = await apiFetch(`/api/cover?title=${encodeURIComponent(game.title)}`);
              if (res.ok) {
                const j = await res.json();
                const fetchedCover = j.url || j.coverUrl;
                if (fetchedCover) {
                  inst.cover_url = fetchedCover;
                  this.clientCoverCache.set(cleanTitle, fetchedCover);
                  await this.saveInstallation(inst);
                }
              }
            } catch {}
          }
        };
      }
    }

    const isFav = this.favorites.has(game.id);
    const favText = (fav) => fav ? (isEn ? '⭐ Remove Favorite' : '⭐ Remover dos Favoritos') : (isEn ? '☆ Save to Favorites' : '☆ Salvar nos Favoritos');
    this.dom.modalFavBtn.innerHTML = `<span>${favText(isFav)}</span>`;
    this.dom.modalFavBtn.onclick = () => {
      const nowFav = this.toggleFavorite(game.id);
      this.dom.modalFavBtn.innerHTML = `<span>${favText(nowFav)}</span>`;
    };

    this.dom.modalCopyPrimaryLink.onclick = () => {
      const targetUri = (this.activeModalSource && this.activeModalSource.primaryUri) || game.primaryUri;
      this.copyToClipboard(targetUri, this.t('toastLinkCopied'));
    };

    const crumbTitle = document.getElementById('modal-crumb-title');
    if (crumbTitle) crumbTitle.textContent = game.title;
    const crumbParent = document.getElementById('modal-crumb-parent');
    if (crumbParent) {
      const isEn = this.currentLang === 'en-US';
      if (this.bigPictureActive) crumbParent.textContent = 'Big Picture';
      else if (this.currentView === 'library') crumbParent.textContent = isEn ? 'Library' : 'Biblioteca';
      else if (this.currentView === 'home') crumbParent.textContent = isEn ? 'Home' : 'Início';
      else crumbParent.textContent = isEn ? 'Catalogue' : 'Catálogo';
    }

    const backBtn = document.getElementById('modal-back-btn');
    if (backBtn) {
      backBtn.onclick = () => this.closeModal();
      const backSpan = backBtn.querySelector('span');
      if (backSpan) {
        if (this.bigPictureActive) {
          backSpan.textContent = this.currentLang === 'en-US' ? 'Back to Big Picture' : 'Voltar ao Big Picture';
        } else {
          backSpan.textContent = this.currentLang === 'en-US' ? 'Back' : 'Voltar';
        }
      }
    }

    if (this.bigPictureActive) {
      this.dom.modal.classList.add('in-bigpicture');
    } else {
      this.dom.modal.classList.remove('in-bigpicture');
    }

    this.dom.modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

GameLinkerApp.prototype.closeModal = function() {
    this.dom.modal.classList.add('hidden');
    this.dom.modal.classList.remove('in-bigpicture');
    document.body.style.overflow = '';
    const backdropEl = document.getElementById('modal-cover-backdrop');
    if (backdropEl) backdropEl.classList.add('hidden');
    if (this.dom.modalCoverBanner) this.dom.modalCoverBanner.classList.remove('is-vertical');
    this.activeModalGame = null;
    this.activeModalDropdown = null;
    if (this.bigPictureActive) {
      this.focusBigPictureGame(this.bigPictureIndex || 0);
    }
  }

GameLinkerApp.prototype.renderModalSourcesList = function(game, activeSource, selectedPlatformFilter = 'all') {
    const sec = document.getElementById('modal-sources-selector-section');
    const tabsEl = document.getElementById('modal-platform-tabs');
    const listEl = document.getElementById('modal-sources-list');
    const countEl = document.getElementById('modal-sources-count');
    if (!sec || !listEl) return;

    const sources = game.sources || [];
    if (sources.length === 0) {
      sec.classList.add('hidden');
      return;
    }

    sec.classList.remove('hidden');
    const isEn = this.currentLang === 'en-US';

    // Helper: Ordenar fontes estritamente da versão mais recente para a mais antiga
    const sortSourcesNewestFirst = (list) => {
      return list.slice().sort((a, b) => {
        const va = a.version ? a.version.replace(/^v/i, '') : '';
        const vb = b.version ? b.version.replace(/^v/i, '') : '';
        if (va && vb && va !== vb) {
          return vb.localeCompare(va, undefined, { numeric: true, sensitivity: 'base' });
        }
        if (va && !vb) return -1;
        if (!va && vb) return 1;
        if (a.timestamp && b.timestamp && a.timestamp !== b.timestamp) return b.timestamp - a.timestamp;
        return (b.sizeBytes || 0) - (a.sizeBytes || 0);
      });
    };

    // Mapeamento e contagens de plataformas e fontes do jogo
    const platformsMap = new Map();
    const sourcesMap = new Map();
    sources.forEach(s => {
      const p = (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc');
      platformsMap.set(p, (platformsMap.get(p) || 0) + 1);
      const sName = s.sourceName || 'Unknown';
      sourcesMap.set(sName, (sourcesMap.get(sName) || 0) + 1);
    });

    const allPlatKeys = Array.from(platformsMap.keys());
    const allSourceNames = Array.from(sourcesMap.keys());

    // Garantir que os sets de seleção estejam inicializados
    if (!this.modalSelectedPlatforms) this.modalSelectedPlatforms = new Set(allPlatKeys);
    if (!this.modalSelectedSources) this.modalSelectedSources = new Set(allSourceNames);
    if (!this.modalCollapsedGroups) this.modalCollapsedGroups = new Set();

    // Fontes visíveis conforme filtros de plataforma e fonte
    const visibleSources = sources.filter(s => {
      const p = (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc');
      const sName = s.sourceName || 'Unknown';
      return this.modalSelectedPlatforms.has(p) && this.modalSelectedSources.has(sName);
    });

    if (countEl) countEl.textContent = `${visibleSources.length}/${sources.length}`;

    // 1. Resumos para os botões Dropdown
    const isAllPlats = this.modalSelectedPlatforms.size === allPlatKeys.length;
    const platSummary = isAllPlats 
      ? (isEn ? `All (${allPlatKeys.length})` : `Todas (${allPlatKeys.length})`)
      : (this.modalSelectedPlatforms.size === 0 
          ? (isEn ? 'None' : 'Nenhuma') 
          : `${this.modalSelectedPlatforms.size}/${allPlatKeys.length}`);

    const isAllSources = this.modalSelectedSources.size === allSourceNames.length;
    const sourceSummary = isAllSources 
      ? (isEn ? `All (${allSourceNames.length})` : `Todas (${allSourceNames.length})`)
      : (this.modalSelectedSources.size === 0 
          ? (isEn ? 'None' : 'Nenhuma') 
          : `${this.modalSelectedSources.size}/${allSourceNames.length}`);

    // Gerar checkboxes de Plataformas
    let platItemsHtml = '';
    allPlatKeys.forEach(p => {
      const isRecomp = p === 'recomp';
      const pCfg = PLATFORM_CONFIG[p] || { name: p.toUpperCase(), badge: p.toUpperCase(), icon: '🎮' };
      const label = isRecomp ? '⚡ PC Recomp' : (pCfg.name || p.toUpperCase());
      const isChecked = this.modalSelectedPlatforms.has(p);
      const count = platformsMap.get(p) || 0;

      platItemsHtml += `
        <label class="multi-dropdown-item">
          <span style="display: flex; align-items: center; gap: 0.45rem;">
            <input type="checkbox" value="${p}" ${isChecked ? 'checked' : ''} onchange="app.toggleModalPlatformCheck('${p}', this.checked)">
            <span>${pCfg.icon || '🎮'} ${label}</span>
          </span>
          <span class="multi-item-count">${count}</span>
        </label>
      `;
    });

    // Gerar checkboxes de Fontes
    let sourceItemsHtml = '';
    allSourceNames.forEach(sName => {
      const isChecked = this.modalSelectedSources.has(sName);
      const count = sourcesMap.get(sName) || 0;

      sourceItemsHtml += `
        <label class="multi-dropdown-item">
          <span style="display: flex; align-items: center; gap: 0.45rem;">
            <input type="checkbox" value="${this.escapeHtml(sName)}" ${isChecked ? 'checked' : ''} onchange="app.toggleModalSourceCheck('${this.escapeHtml(sName)}', this.checked)">
            <span>📡 ${this.escapeHtml(sName)}</span>
          </span>
          <span class="multi-item-count">${count}</span>
        </label>
      `;
    });

    // 2. Renderizar Toolbar no topo do selector de fontes (#modal-platform-tabs)
    if (tabsEl) {
      tabsEl.innerHTML = `
        <div class="modal-sources-filter-bar" onclick="event.stopPropagation()">
          <div class="filter-dropdown-group">
            <!-- Dropdown Multi-Choice de Plataformas -->
            <div class="modal-multi-dropdown" id="modal-plat-dropdown-wrap">
              <button type="button" class="btn-multi-dropdown ${this.activeModalDropdown === 'plat' ? 'active' : ''}" onclick="app.toggleModalMultiDropdown('plat', event)">
                <span>🎮 ${isEn ? 'Platforms' : 'Plataformas'}: <strong>${platSummary}</strong></span>
                <span class="dropdown-chevron">▼</span>
              </button>
              <div class="multi-dropdown-menu ${this.activeModalDropdown === 'plat' ? '' : 'hidden'}" id="modal-plat-dropdown-menu" onclick="event.stopPropagation()">
                <div class="multi-dropdown-header">
                  <label class="multi-check-label">
                    <input type="checkbox" ${isAllPlats ? 'checked' : ''} onchange="app.toggleAllModalPlatforms(this.checked)">
                    <span><strong>${isEn ? 'Select All' : 'Selecionar Todas'}</strong></span>
                  </label>
                  <div class="multi-quick-actions">
                    <button type="button" class="btn-quick-pill" onclick="app.quickFilterModalPlatform('pc')">PC</button>
                    <button type="button" class="btn-quick-pill" onclick="app.quickFilterModalPlatform('recomp')">Recomp</button>
                  </div>
                </div>
                <div class="multi-dropdown-list">
                  ${platItemsHtml}
                </div>
              </div>
            </div>

            <!-- Dropdown Multi-Choice de Fontes -->
            <div class="modal-multi-dropdown" id="modal-source-dropdown-wrap">
              <button type="button" class="btn-multi-dropdown ${this.activeModalDropdown === 'source' ? 'active' : ''}" onclick="app.toggleModalMultiDropdown('source', event)">
                <span>📡 ${isEn ? 'Sources' : 'Fontes'}: <strong>${sourceSummary}</strong></span>
                <span class="dropdown-chevron">▼</span>
              </button>
              <div class="multi-dropdown-menu ${this.activeModalDropdown === 'source' ? '' : 'hidden'}" id="modal-source-dropdown-menu" onclick="event.stopPropagation()">
                <div class="multi-dropdown-header">
                  <label class="multi-check-label">
                    <input type="checkbox" ${isAllSources ? 'checked' : ''} onchange="app.toggleAllModalSources(this.checked)">
                    <span><strong>${isEn ? 'Select All' : 'Selecionar Todas'}</strong></span>
                  </label>
                </div>
                <div class="multi-dropdown-list">
                  ${sourceItemsHtml}
                </div>
              </div>
            </div>
          </div>

          <!-- Ações Rápidas de Fechar / Abrir / Só PC -->
          <div class="modal-sources-quick-toggles">
            <button type="button" class="btn-source-toggle" onclick="app.collapseAllModalPlatformGroups()" title="${isEn ? 'Collapse all sources' : 'Fechar todas as fontes'}">
              <span>⊟ ${isEn ? 'Collapse All' : 'Fechar Todas'}</span>
            </button>
            <button type="button" class="btn-source-toggle" onclick="app.expandAllModalPlatformGroups()" title="${isEn ? 'Expand all sources' : 'Abrir todas as fontes'}">
              <span>⊞ ${isEn ? 'Expand All' : 'Abrir Todas'}</span>
            </button>
            <button type="button" class="btn-source-toggle btn-source-toggle-pc" onclick="app.openOnlyPcModalPlatformGroup()" title="${isEn ? 'Open only PC sources' : 'Abrir só as fontes de PC'}">
              <span>💻 ${isEn ? 'Open PC Only' : 'Abrir Só PC'}</span>
            </button>
          </div>
        </div>
      `;
    }

    // 3. Renderizar Lista de Fontes com Accordion Colapsável
    const renderSourceCard = (src) => {
      const realIndex = sources.indexOf(src);
      const isActive = src.id === activeSource.id || (!activeSource.id && realIndex === 0);
      const isRecomp = src.is_recomp || src.platform === 'recomp';
      const isMag = src.hasMagnet;
      const pUpper = (src.platform || 'PC').toUpperCase();

      let verBadge = '';
      if (src.version) {
        verBadge = `<span class="tag-badge" style="background: rgba(0, 240, 255, 0.15); color: var(--accent-cyan); font-weight: 700;">v${this.escapeHtml(src.version.replace(/^v/i, ''))}</span>`;
      } else if (isRecomp) {
        verBadge = `<span class="tag-badge" style="background: rgba(168, 85, 247, 0.2); color: #c084fc;">⚡ RECOMP</span>`;
      }

      return `
        <div class="source-option-card ${isActive ? 'active' : ''}" data-source-index="${realIndex}" onclick="app.selectModalSource(${realIndex})">
          <div class="source-option-left">
            <div class="source-option-radio"></div>
            <div class="source-option-info">
              <div class="source-option-title" title="${this.escapeHtml(src.rawTitle)}">
                ${this.escapeHtml(src.rawTitle)}
              </div>
              <div class="source-option-meta">
                <span class="source-badge">${this.escapeHtml(src.sourceName)}</span>
                <span class="platform-badge" style="font-size: 0.68rem; padding: 0.1rem 0.35rem;">${pUpper}</span>
                ${verBadge}
                <span>💾 ${src.fileSize}</span>
                ${src.uploadDate ? `<span>📅 ${this.formatDate(src.uploadDate)}</span>` : ''}
              </div>
            </div>
          </div>
          <div class="source-option-right">
            <span class="link-type-badge ${isMag ? 'magnet' : 'direct'}">${isMag ? 'MAGNET' : 'DDL'}</span>
          </div>
        </div>
      `;
    };

    if (visibleSources.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state" style="padding: 2.5rem 1rem; text-align: center; background: rgba(0,0,0,0.3); border-radius: var(--radius-sm); border: 1px dashed rgba(255,255,255,0.08);">
          <div style="font-size: 1.8rem; margin-bottom: 0.5rem;">🔍</div>
          <h4 style="font-size: 0.95rem; color: #fff; margin-bottom: 0.3rem;">${isEn ? 'No sources match the selected filters' : 'Nenhuma fonte encontrada com os filtros atuais'}</h4>
          <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 1rem;">${isEn ? 'Try selecting other platforms or repositories in the dropdowns above.' : 'Experimente marcar outras plataformas ou repositórios nos menus acima.'}</p>
          <button type="button" class="btn btn-secondary btn-sm" onclick="app.resetModalSourcesFilter()">
            <span>🔄 ${isEn ? 'Reset All Filters' : 'Redefinir Filtros'}</span>
          </button>
        </div>
      `;
      return;
    }

    // Agrupar fontes visíveis por plataforma
    const groups = new Map();
    visibleSources.forEach(s => {
      const p = (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc');
      if (!groups.has(p)) groups.set(p, []);
      groups.get(p).push(s);
    });

    let html = '';
    for (const [platKey, groupList] of groups.entries()) {
      const sortedGroup = sortSourcesNewestFirst(groupList);
      const pCfg = PLATFORM_CONFIG[platKey] || { name: platKey.toUpperCase(), badge: platKey.toUpperCase(), icon: '🎮' };
      const isCollapsed = this.modalCollapsedGroups.has(platKey);

      html += `
        <div class="modal-platform-group ${isCollapsed ? 'collapsed' : ''}" data-plat-group="${platKey}">
          <div class="modal-platform-group-header" onclick="app.toggleModalPlatformGroup('${platKey}')">
            <div class="group-header-left">
              <span class="group-chevron">${isCollapsed ? '▶' : '▼'}</span>
              <span class="group-title">${pCfg.icon || '🎮'} ${pCfg.name || platKey.toUpperCase()}</span>
              <span class="group-count-badge">${sortedGroup.length}</span>
            </div>
            <div class="group-header-right">
              <span class="group-toggle-hint">${isCollapsed ? (isEn ? 'Click to expand' : 'Clique para abrir') : (isEn ? 'Click to collapse' : 'Clique para fechar')}</span>
            </div>
          </div>
          <div class="modal-platform-group-body ${isCollapsed ? 'hidden' : ''}">
            ${sortedGroup.map(src => renderSourceCard(src)).join('')}
          </div>
        </div>
      `;
    }

    listEl.innerHTML = html;
  }

GameLinkerApp.prototype.toggleModalMultiDropdown = function(type, e) {
    if (e) e.stopPropagation();
    if (this.activeModalDropdown === type) {
      this.activeModalDropdown = null;
    } else {
      this.activeModalDropdown = type;
    }
    if (this.activeModalGame) {
      this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
    }
  }

GameLinkerApp.prototype.toggleModalPlatformCheck = function(platform, isChecked) {
    if (!this.modalSelectedPlatforms) this.modalSelectedPlatforms = new Set();
    if (isChecked) {
      this.modalSelectedPlatforms.add(platform);
    } else {
      this.modalSelectedPlatforms.delete(platform);
    }
    if (this.activeModalGame) {
      this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
    }
  }

GameLinkerApp.prototype.toggleAllModalPlatforms = function(isChecked) {
    if (!this.activeModalGame) return;
    const sources = this.activeModalGame.sources || [];
    const allPlats = sources.map(s => (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc'));
    if (isChecked) {
      this.modalSelectedPlatforms = new Set(allPlats);
    } else {
      this.modalSelectedPlatforms = new Set();
    }
    this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
  }

GameLinkerApp.prototype.quickFilterModalPlatform = function(platform) {
    if (!this.activeModalGame) return;
    this.modalSelectedPlatforms = new Set([platform]);
    if (this.modalCollapsedGroups) {
      this.modalCollapsedGroups.delete(platform);
    }
    this.activeModalDropdown = null;
    this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
  }

GameLinkerApp.prototype.toggleModalSourceCheck = function(sourceName, isChecked) {
    if (!this.modalSelectedSources) this.modalSelectedSources = new Set();
    if (isChecked) {
      this.modalSelectedSources.add(sourceName);
    } else {
      this.modalSelectedSources.delete(sourceName);
    }
    if (this.activeModalGame) {
      this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
    }
  }

GameLinkerApp.prototype.toggleAllModalSources = function(isChecked) {
    if (!this.activeModalGame) return;
    const sources = this.activeModalGame.sources || [];
    const allNames = sources.map(s => s.sourceName || 'Unknown');
    if (isChecked) {
      this.modalSelectedSources = new Set(allNames);
    } else {
      this.modalSelectedSources = new Set();
    }
    this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
  }

GameLinkerApp.prototype.toggleModalPlatformGroup = function(platKey) {
    if (!this.modalCollapsedGroups) this.modalCollapsedGroups = new Set();
    if (this.modalCollapsedGroups.has(platKey)) {
      this.modalCollapsedGroups.delete(platKey);
    } else {
      this.modalCollapsedGroups.add(platKey);
    }
    if (this.activeModalGame) {
      this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
    }
  }

GameLinkerApp.prototype.collapseAllModalPlatformGroups = function() {
    if (!this.activeModalGame) return;
    const sources = this.activeModalGame.sources || [];
    const allPlats = sources.map(s => (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc'));
    this.modalCollapsedGroups = new Set(allPlats);
    this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
  }

GameLinkerApp.prototype.expandAllModalPlatformGroups = function() {
    this.modalCollapsedGroups = new Set();
    if (this.activeModalGame) {
      this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
    }
  }

GameLinkerApp.prototype.openOnlyPcModalPlatformGroup = function() {
    if (!this.activeModalGame) return;
    const sources = this.activeModalGame.sources || [];
    const allPlats = [...new Set(sources.map(s => (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc')))];
    if (!this.modalSelectedPlatforms) this.modalSelectedPlatforms = new Set();
    this.modalSelectedPlatforms.add('pc');
    if (allPlats.includes('recomp')) this.modalSelectedPlatforms.add('recomp');
    this.modalCollapsedGroups = new Set(allPlats.filter(p => p !== 'pc' && p !== 'recomp'));
    this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
  }

GameLinkerApp.prototype.resetModalSourcesFilter = function() {
    if (!this.activeModalGame) return;
    const sources = this.activeModalGame.sources || [];
    const allPlats = sources.map(s => (s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc'));
    const allNames = sources.map(s => s.sourceName || 'Unknown');
    this.modalSelectedPlatforms = new Set(allPlats);
    this.modalSelectedSources = new Set(allNames);
    this.modalCollapsedGroups = new Set();
    this.activeModalDropdown = null;
    this.renderModalSourcesList(this.activeModalGame, this.activeModalSource);
  }

GameLinkerApp.prototype.filterModalSourcesByPlatform = function(platform) {
    if (!this.activeModalGame) return;
    this.modalPlatformFilter = platform;
    const sources = this.activeModalGame.sources || [];
    let match = null;
    if (platform !== 'all') {
      match = sources.find(s => ((s.is_recomp || s.platform === 'recomp') ? 'recomp' : (s.platform || 'pc')) === platform);
    }
    if (!match) match = this.activeModalSource || sources[0];
    this.selectModalSource(sources.indexOf(match), platform);
  }

GameLinkerApp.prototype.selectModalSource = function(index, platformFilter = null) {
    if (!this.activeModalGame || !this.activeModalGame.sources) return;
    const src = this.activeModalGame.sources[index];
    if (!src) return;

    this.activeModalSource = src;
    const filter = platformFilter || this.modalPlatformFilter || 'all';
    this.renderModalSourcesList(this.activeModalGame, src, filter);
    this.renderModalGameInfo(this.activeModalGame, src);
  }

GameLinkerApp.prototype.renderModalGameInfo = function(game, source) {
    const isEn = this.currentLang === 'en-US';
    const cfg = PLATFORM_CONFIG[source.platform] || PLATFORM_CONFIG[game.platform] || {
      name: source.platform || game.platform,
      badge: (source.platform || game.platform || 'OUTROS').toUpperCase(),
      color: '#64748b',
      bg: 'rgba(100, 116, 139, 0.15)',
      icon: '🎮'
    };

    this.dom.modalTitle.textContent = game.title;
    this.dom.modalPlatformBadge.textContent = cfg.badge;
    this.dom.modalPlatformBadge.style.background = cfg.bg;
    this.dom.modalPlatformBadge.style.color = cfg.color;
    this.dom.modalSourceBadge.textContent = source.sourceName;

    this.dom.modalSize.textContent = source.fileSize;
    this.dom.modalDate.textContent = this.formatDate(source.uploadDate);
    this.dom.modalPlatform.textContent = `${cfg.name} • ${game.genre || 'Ação'} • ${game.year || 2020} • ★ ${(game.rating || 4.5).toFixed(1)}`;

    const forumUrl = source.forumUrl || game.forumUrl;
    if (forumUrl) {
      this.dom.modalForumLink.innerHTML = `<a href="${this.escapeHtml(forumUrl)}" target="_blank" rel="noopener noreferrer">${isEn ? 'Open original thread ↗' : 'Abrir tópico original ↗'}</a>`;
    } else {
      this.dom.modalForumLink.textContent = isEn ? 'Not specified' : 'Não especificado';
    }

    // Renderizar lista de links / mirrors da fonte ativa
    const uris = source.uris || [];
    let mirrorsHtml = '';
    uris.forEach((uri, idx) => {
      const isMag = uri.startsWith('magnet:');
      const domain = this.extractDomain(uri);
      const btnClass = isMag ? 'btn-magnet' : 'btn-direct';
      const label = isMag ? `${isEn ? 'Option' : 'Opção'} ${idx + 1}: Magnet Torrent` : `${isEn ? 'Option' : 'Opção'} ${idx + 1}: ${isEn ? 'Direct Download' : 'Download Direto'} (${domain})`;

      mirrorsHtml += `
        <div class="mirror-item">
          <div class="mirror-info">
            <span class="link-type-badge ${isMag ? 'magnet' : 'direct'}">${isMag ? 'MAGNET' : 'DDL'}</span>
            <span class="mirror-url-text" title="${this.escapeHtml(uri)}">${this.escapeHtml(label)}</span>
          </div>
          <div class="mirror-actions">
            <button type="button" class="btn ${btnClass} btn-sm" onclick="app.downloadUriFromModal('${this.escapeHtml(uri)}')" title="${isEn ? 'Download in Launcher' : 'Baixar no Launcher'}">
              <span>${isMag ? (isEn ? '⚡ In-Launcher' : '⚡ No Launcher') : (isEn ? '📥 In-Launcher' : '📥 No Launcher')}</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="copy-link" data-link="${this.escapeHtml(uri)}" title="${isEn ? 'Copy Link' : 'Copiar Link'}">
              <span>📋</span>
            </button>
          </div>
        </div>
      `;
    });

    const isInstalled = this.isGameInstalled(game);
    const inLibrary = this.getGameInLibrary(game);

    if (uris.length === 0) {
      if (isInstalled) {
        this.dom.modalLinksContainer.innerHTML = `<p style="color: var(--accent-cyan); padding: 0.5rem 0; font-size: 0.9rem;">✔ ${isEn ? 'Game already installed and ready to play.' : 'Jogo já instalado e pronto para jogar.'}</p>`;
      } else {
        this.dom.modalLinksContainer.innerHTML = `<p style="color: var(--text-muted);">${isEn ? 'No links available.' : 'Nenhum link disponível.'}</p>`;
      }
    } else {
      this.dom.modalLinksContainer.innerHTML = mirrorsHtml;
    }

    const hash = source.hash || game.hash;
    if (hash) {
      document.getElementById('modal-hash-section').classList.remove('hidden');
      this.dom.modalHash.textContent = hash;
    } else {
      document.getElementById('modal-hash-section').classList.add('hidden');
    }

    if (this.dom.modalDownloadLink) {
      this.dom.modalDownloadLink.classList.add('hidden');
      this.dom.modalDownloadLink.style.display = 'none';
    }

    // Ocultar seção de pasta de instalação se o jogo já estiver instalado
    const installDirSec = document.getElementById('modal-install-dir-section');
    if (installDirSec) {
      if (isInstalled) {
        installDirSec.classList.add('hidden');
      } else {
        installDirSec.classList.remove('hidden');
      }
    }

    // Botões de ação de download com suporte a pasta de instalação customizada
    const directUri = uris.find(u => !u.startsWith('magnet:'));
    if (directUri && this.dom.modalStartDownloadBtn) {
      this.dom.modalStartDownloadBtn.classList.remove('hidden');
      this.dom.modalStartDownloadBtn.className = 'btn btn-primary btn-glow';
      this.dom.modalStartDownloadBtn.innerHTML = `<span>📥 ${isEn ? 'Download in Launcher' : 'Baixar no Launcher'}</span>`;
      this.dom.modalStartDownloadBtn.onclick = () => {
        const customDir = (this.dom.modalInstallDirInput?.value || '').trim() || null;
        this.startDownload(game, directUri, customDir);
      };
    } else if (this.dom.modalStartDownloadBtn) {
      this.dom.modalStartDownloadBtn.classList.add('hidden');
    }

    const magnetUri = uris.find(u => u.startsWith('magnet:'));
    if (magnetUri && this.dom.modalBtnDownloadTorrent) {
      this.dom.modalBtnDownloadTorrent.classList.remove('hidden');
      this.dom.modalBtnDownloadTorrent.className = 'btn btn-primary btn-glow btn-torrent-download';
      this.dom.modalBtnDownloadTorrent.innerHTML = `<span>⚡ ${isEn ? 'Download Torrent in Launcher' : 'Baixar Torrent no Launcher'}</span>`;
      this.dom.modalBtnDownloadTorrent.onclick = () => {
        const customDir = (this.dom.modalInstallDirInput?.value || '').trim() || null;
        this.startTorrentDownload(game, magnetUri, customDir);
      };
    } else if (this.dom.modalBtnDownloadTorrent) {
      this.dom.modalBtnDownloadTorrent.classList.add('hidden');
    }

    const isRecomp = source.is_recomp || source.platform === 'recomp' || game.is_recomp;
    const recompBtn = document.getElementById('modal-recomp-setup-btn');
    if (recompBtn) {
      if (isRecomp && !isInstalled) {
        recompBtn.classList.remove('hidden');
        recompBtn.innerHTML = `<span>⚡ ${isEn ? 'Install Recomp with ROM' : 'Instalar Recomp com ROM'}</span>`;
        recompBtn.onclick = () => {
          const customDir = (this.dom.modalInstallDirInput?.value || '').trim() || null;
          this.closeModal();
          this.openRecompSetupModal(game, customDir);
        };
      } else {
        recompBtn.classList.add('hidden');
      }
    }
  }

GameLinkerApp.prototype.downloadUriFromModal = function(uri) {
    if (!uri || !this.activeModalGame) return;
    const customDir = (this.dom.modalInstallDirInput?.value || '').trim() || null;
    if (uri.startsWith('magnet:')) {
      this.startTorrentDownload(this.activeModalGame, uri, customDir);
    } else {
      this.startDownload(this.activeModalGame, uri, customDir);
    }
  }

GameLinkerApp.prototype.loadModalGameAchievements = async function(game) {
    const section = document.getElementById('modal-game-achievements-section');
    const progressText = document.getElementById('game-ach-progress-text');
    const progressFill = document.getElementById('game-ach-progress-fill');
    const grid = document.getElementById('modal-game-achievements-grid');
    const pillsWrap = document.getElementById('modal-game-ach-filter-pills');
    const searchInput = document.getElementById('modal-game-ach-search');
    if (!section || !grid) return;

    try {
      const q = new URLSearchParams({
        title: game.title || '',
        appId: game.steam_appid || game.appId || '',
        executablePath: game.executable_path || '',
        workingDir: game.working_dir || ''
      });

      const res = await apiFetch(`/api/game-achievements?${q.toString()}`);
      if (!res.ok) {
        section.classList.add('hidden');
        return;
      }
      const data = await res.json();
      const achievements = data.achievements || [];
      if (achievements.length === 0) {
        section.classList.add('hidden');
        return;
      }

      section.classList.remove('hidden');
      this.modalAchievements = achievements;
      this.modalAchievementsFilter = 'all';
      this.modalAchievementsQuery = '';

      const unlockedCount = achievements.filter(a => a.unlocked).length;
      const totalCount = achievements.length;
      const pct = data.completionPercentage !== undefined ? data.completionPercentage : (totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0);
      const points = data.totalPoints || 0;

      if (progressText) {
        const sourceBadge = data.appId ? `<span class="badge" style="margin-left:8px; font-size:0.7rem; background:rgba(0,240,255,0.15); color:var(--accent-cyan);">AppID: ${data.appId}</span>` : '';
        progressText.innerHTML = `${unlockedCount} / ${totalCount} Desbloqueadas (${pct}%) • ${points} XP${sourceBadge}`;
      }
      if (progressFill) progressFill.style.width = `${pct}%`;

      // Renderizar botões de filtro
      if (pillsWrap) {
        const lockedCount = totalCount - unlockedCount;
        pillsWrap.innerHTML = `
          <button type="button" class="game-ach-pill-btn active" data-filter="all">Todas (${totalCount})</button>
          <button type="button" class="game-ach-pill-btn" data-filter="unlocked">🏆 Desbloqueadas (${unlockedCount})</button>
          <button type="button" class="game-ach-pill-btn" data-filter="locked">🔒 Bloqueadas (${lockedCount})</button>
        `;

        pillsWrap.querySelectorAll('.game-ach-pill-btn').forEach(btn => {
          btn.onclick = () => {
            pillsWrap.querySelectorAll('.game-ach-pill-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            this.modalAchievementsFilter = btn.dataset.filter;
            this.renderModalGameAchievementsGrid();
          };
        });
      }

      if (searchInput) {
        searchInput.value = '';
        searchInput.oninput = (e) => {
          this.modalAchievementsQuery = e.target.value.toLowerCase().trim();
          this.renderModalGameAchievementsGrid();
        };
      }

      this.renderModalGameAchievementsGrid();
    } catch (e) {
      if (section) section.classList.add('hidden');
    }
  };

  GameLinkerApp.prototype.renderModalGameAchievementsGrid = function() {
    const grid = document.getElementById('modal-game-achievements-grid');
    if (!grid || !Array.isArray(this.modalAchievements)) return;

    const filter = this.modalAchievementsFilter || 'all';
    const query = this.modalAchievementsQuery || '';

    let filtered = this.modalAchievements.filter(a => {
      if (filter === 'unlocked' && !a.unlocked) return false;
      if (filter === 'locked' && a.unlocked) return false;
      if (query) {
        const nameMatch = (a.displayName || a.title || '').toLowerCase().includes(query);
        const descMatch = (a.description || '').toLowerCase().includes(query);
        if (!nameMatch && !descMatch) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = '<div style="grid-column: 1/-1; color: var(--text-muted); font-size: 0.85rem; padding: 1.5rem; text-align: center;">Nenhuma conquista corresponde ao filtro selecionado.</div>';
      return;
    }

    let html = '';
    filtered.forEach(a => {
      const isUnlocked = !!a.unlocked;
      const isSecret = !!a.hidden && !isUnlocked;
      const rarityClass = a.rarity ? `rarity-${a.rarity}` : 'rarity-comum';
      const rarityLabel = a.globalUnlockPercentage !== null 
        ? `${a.globalUnlockPercentage}% DOS JOGADORES`
        : (a.rarity ? a.rarity.toUpperCase() : 'COMUM');

      const iconSrc = isUnlocked ? a.icon : (a.icongray || a.icon);
      const displayTitle = isSecret ? '🔒 Conquista Oculta' : this.escapeHtml(a.displayName || a.title || 'Conquista');
      const displayDesc = isSecret 
        ? 'Os detalhes desta conquista permanecem em segredo até serem desbloqueados.' 
        : this.escapeHtml(a.description || '');

      const sourceTag = a.source ? `<span class="game-achievement-source-pill">${this.escapeHtml(a.source)}</span>` : '';
      const dateStr = a.unlockDate ? `Desbloqueada em ${this.escapeHtml(a.unlockDate)}` : (isUnlocked ? '✔ Conquistada' : 'Bloqueada');

      html += `
        <div class="game-achievement-card ${isUnlocked ? 'unlocked' : 'locked'} ${isSecret ? 'is-secret' : ''}">
          <div class="game-achievement-icon-wrap">
            <img class="game-achievement-icon-img" src="${this.escapeHtml(iconSrc)}" alt="${this.escapeHtml(a.displayName || 'Conquista')}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
            <div class="game-achievement-icon-fallback" style="display:none;">${isUnlocked ? '🏆' : '🔒'}</div>
          </div>
          <div class="game-achievement-meta">
            <div class="game-achievement-top">
              <span class="game-achievement-name" title="${this.escapeHtml(a.displayName || a.title || '')}">${displayTitle}</span>
              <span class="game-achievement-rarity ${rarityClass}">${rarityLabel}</span>
            </div>
            <div class="game-achievement-desc">${displayDesc}</div>
            ${isSecret ? `<span class="game-achievement-secret-hint" onclick="const p = this.previousElementSibling; p.textContent = '${this.escapeHtml(a.description || 'Sem descrição')}'; this.remove();">👁️ Revelar Segredo</span>` : ''}
            <div class="game-achievement-bottom">
              <span class="game-achievement-xp">+${a.xp || a.points || 50} XP</span>
              <div style="display: flex; align-items: center; gap: 0.4rem;">
                ${sourceTag}
                <span class="game-achievement-status ${isUnlocked ? 'unlocked' : 'locked'}">${dateStr}</span>
              </div>
            </div>
          </div>
        </div>
      `;
    });

    grid.innerHTML = html;
  };

// Fechar dropdowns multi-seleção ao clicar fora
document.addEventListener('click', (e) => {
  if (window.app && window.app.activeModalDropdown) {
    if (!e.target.closest('.modal-multi-dropdown')) {
      window.app.activeModalDropdown = null;
      if (window.app.activeModalGame) {
        window.app.renderModalSourcesList(window.app.activeModalGame, window.app.activeModalSource);
      }
    }
  }
});
