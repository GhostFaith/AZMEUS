/**
 * AZMEUS - Local Storage, Settings & Library Persistence
 */

GameLinkerApp.prototype.loadFavorites = function() {
    try {
      const stored = localStorage.getItem('gamelinker_favorites');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

GameLinkerApp.prototype.saveFavorites = function() {
    try {
      localStorage.setItem('gamelinker_favorites', JSON.stringify(Array.from(this.favorites)));
    } catch (e) {
      console.warn('Erro ao salvar favoritos', e);
    }
  }

GameLinkerApp.prototype.toggleFavorite = function(id) {
    let isNowFav = false;
    if (this.favorites.has(id)) {
      this.favorites.delete(id);
      this.showToast('Removido dos favoritos.');
      isNowFav = false;
    } else {
      this.favorites.add(id);
      this.showToast('Salvo nos favoritos! ⭐');
      isNowFav = true;
    }
    this.saveFavorites();
    this.updateFavoritesBadge();
    this.scheduleGoogleAccountPush?.();
    if (this.currentView === 'library') {
      this.renderLibraryView();
    } else if (this.currentView === 'home') {
      this.renderHomeView();
    } else if (this.currentView === 'downloads') {
      this.renderDownloadsView();
    } else {
      this.render();
    }
    return isNowFav;
  }

GameLinkerApp.prototype.updateFavoritesBadge = function() {
    if (this.dom.favoritesBadge) {
      this.dom.favoritesBadge.textContent = this.favorites.size;
    }
  }

GameLinkerApp.prototype.loadSettings = function() {
    const defaults = {
      downloadDir: '',
      closeOnLaunch: false,
      language: 'en-US',
      theme: 'azmeus-v2',
      emulators: { ps1: '', ps2: '', ps3: '', switch: '', snes: '' },
      emulatorArgs: { ps1: '-batch -fullscreen', ps2: '-batch -fullscreen', ps3: '--no-gui', switch: '--fullscreen', snes: '-f' },
      maxDownloadKBps: 0,
      maxUploadKBps: 0,
      autoExtract: true,
      neverSeed: false,
      steamgridApiKey: ''
    };
    try {
      const stored = localStorage.getItem('gamelinker_settings');
      if (stored) return { ...defaults, ...JSON.parse(stored) };
    } catch {
      return defaults;
    }
    return defaults;
  }

GameLinkerApp.prototype.saveSettings = function(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    try {
      localStorage.setItem('gamelinker_settings', JSON.stringify(this.settings));
    } catch {}
  }

GameLinkerApp.prototype.loadConfig = async function() {
    try {
      const resp = await apiFetch('/api/config');
      if (resp.ok) {
        const json = await resp.json();
        if (this.dom.apiKeyMasked && json.maskedKey) {
          this.dom.apiKeyMasked.textContent = json.maskedKey;
        }
        if (this.dom.apiStatusBadge) {
          if (json.isCustom) {
            this.dom.apiStatusBadge.textContent = 'Custom Key Active';
            this.dom.apiStatusBadge.style.color = '#38bdf8';
            this.dom.apiStatusBadge.style.borderColor = 'rgba(56, 189, 248, 0.4)';
          } else if (json.hasSteamgridKey) {
            this.dom.apiStatusBadge.textContent = 'Global Key Active & Protected';
            this.dom.apiStatusBadge.style.color = '#10b981';
            this.dom.apiStatusBadge.style.borderColor = 'rgba(16, 185, 129, 0.4)';
          } else {
            this.dom.apiStatusBadge.textContent = 'Inactive (Steam Store Fallback)';
            this.dom.apiStatusBadge.style.color = '#94a3b8';
            this.dom.apiStatusBadge.style.borderColor = 'rgba(148, 163, 184, 0.3)';
          }
        }
      }
    } catch {}
  }

GameLinkerApp.prototype.saveConfig = async function() {
    const key = (this.dom.steamgridApiKey?.value || '').trim();
    if (!key) {
      this.showToast('Digite uma nova chave para salvar ou clique em Restaurar Padrão.', 'info');
      return false;
    }
    try {
      const resp = await apiFetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ steamgridApiKey: key })
      });
      const data = await resp.json();
      if (resp.ok && data.success) {
        this.showToast(data.message || 'Configuração salva com sucesso!', 'success');
        if (this.dom.steamgridApiKey) this.dom.steamgridApiKey.value = '';
        await this.loadConfig();
        return true;
      } else {
        throw new Error(data.error || 'Erro ao salvar.');
      }
    } catch (e) {
      this.showToast('Erro ao salvar configuração: ' + e.message, 'error');
      return false;
    }
  }

GameLinkerApp.prototype.resetConfig = async function() {
    try {
      const resp = await apiFetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ steamgridApiKey: '' })
      });
      const data = await resp.json();
      if (resp.ok) {
        this.showToast('Chave removida — usando fallback automático da Steam Store.', 'success');
        this.dom.steamgridApiKey.value = '';
        await this.loadConfig();
      }
    } catch {
      this.showToast('Erro ao restaurar chave padrão.', 'error');
    }
  }

GameLinkerApp.prototype.loadSourcesList = async function() {
    try {
      const resp = await apiFetch('/api/sources');
      if (resp.ok) {
        const json = await resp.json();
        this.sources = Array.isArray(json) ? json : (json.sources || []);
      } else {
        throw new Error('Falha HTTP ao carregar fontes');
      }
    } catch {
      if (window.RT_GAMES_DATA && window.RT_GAMES_DATA.sources) {
        this.sources = window.RT_GAMES_DATA.sources;
      } else {
        this.sources = [];
      }
    }
    this.updateSourcesUI();
    this.renderRecommendedSources();
    this.renderSourcesListInModal();
    this.renderSourcesInSettings();
  }

GameLinkerApp.prototype.updateSourcesUI = function() {
    const isEn = this.currentLang === 'en-US';
    const activeCount = this.sources.filter(s => s.enabled).length;
    if (this.dom.sourcesBadge) this.dom.sourcesBadge.textContent = activeCount;
    if (this.dom.sourcesCountLabel) {
      this.dom.sourcesCountLabel.textContent = `${activeCount} ${isEn ? `of ${this.sources.length} active` : `de ${this.sources.length} ativas`}`;
    }

    let optionsHtml = `<option value="all">${isEn ? `All Sources (${activeCount} active)` : `Todas as Fontes (${activeCount} ativas)`}</option>`;
    this.sources.forEach(src => {
      if (src.enabled) {
        const count = src.gameCount || src.itemCount || 0;
        optionsHtml += `<option value="${this.escapeHtml(src.id)}">${this.escapeHtml(src.name)} (${count.toLocaleString(isEn ? 'en-US' : 'pt-BR')})</option>`;
      }
    });
    this.dom.sourceSelect.innerHTML = optionsHtml;
    this.dom.sourceSelect.value = this.currentSource;
  }

GameLinkerApp.prototype.loadLibrary = async function() {
    let tauriItems = [];
    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        tauriItems = (await window.__TAURI__.core.invoke('get_library')) || [];
      } catch (e) {
        console.warn('Tauri get_library fallback:', e);
      }
    }

    let serverItems = [];
    try {
      const res = await apiFetch('/api/library');
      if (res.ok) {
        serverItems = (await res.json()) || [];
      }
    } catch {}

    let localItems = [];
    let prevStored = null;
    try {
      prevStored = localStorage.getItem('gamelinker_local_library');
      localItems = prevStored ? JSON.parse(prevStored) : [];
    } catch {}

    const merged = [...tauriItems];
    const byId = new Map();
    const byTitle = new Map();
    for (const m of merged) {
      if (!m) continue;
      if (m.id) byId.set(m.id, m);
      if (m.title) byTitle.set(m.title.toLowerCase().trim(), m);
    }

    for (const item of [...serverItems, ...localItems]) {
      if (!item || !item.title) continue;
      const tKey = item.title.toLowerCase().trim();
      const existing = (item.id && byId.get(item.id)) || byTitle.get(tKey);
      if (!existing) {
        merged.push(item);
        if (item.id) byId.set(item.id, item);
        byTitle.set(tKey, item);
        if (window.__TAURI__ && window.__TAURI__.core) {
          try {
            await window.__TAURI__.core.invoke('save_installation', { installation: item });
          } catch {}
        }
      } else {
        if (!existing.cover_url && item.cover_url) existing.cover_url = item.cover_url;
        if (!existing.banner_url && item.banner_url) existing.banner_url = item.banner_url;
        if (!existing.logo_url && item.logo_url) existing.logo_url = item.logo_url;
      }
    }

    this.library = merged;
    this.applyClientArtOverrides?.();
    this.rebuildLibraryIndex();
    try {
      const nextSerialized = JSON.stringify(this.library);
      if (nextSerialized !== prevStored) {
        localStorage.setItem('gamelinker_local_library', nextSerialized);
      }
    } catch {}
    this.updateLibraryBadge();
    this.renderSidebarLibraryList?.();
    if (this.currentView === 'library') this.renderLibraryView();
  }

GameLinkerApp.prototype.rebuildLibraryIndex = function() {
    this._libById = new Map();
    this._libByCleanTitle = new Map();
    this._libByCanonTitle = new Map();
    this._libCleanEntries = [];
    if (!Array.isArray(this.library)) return;
    for (const item of this.library) {
      if (!item) continue;
      if (item.id !== undefined && item.id !== null) this._libById.set(String(item.id), item);
      if (item.game_id !== undefined && item.game_id !== null) this._libById.set(String(item.game_id), item);
      const cleanItem = this.cleanGameTitle(item.title || '').toLowerCase().trim();
      if (cleanItem) {
        if (!this._libByCleanTitle.has(cleanItem)) this._libByCleanTitle.set(cleanItem, item);
        this._libCleanEntries.push({ clean: cleanItem, item });
      }
      const canonItem = this.canonicalGameKey ? this.canonicalGameKey(item.title || '') : cleanItem;
      if (canonItem && !this._libByCanonTitle.has(canonItem)) {
        this._libByCanonTitle.set(canonItem, item);
      }
    }
  }

GameLinkerApp.prototype.saveInstallation = async function(installation, options = {}) {
    if (!installation) return null;
    const { silent = false } = options;
    if (!installation.added_at) {
      installation.added_at = installation.installed_at || new Date().toISOString();
    }
    const isEn = this.currentLang === 'en-US';

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        const saved = await window.__TAURI__.core.invoke('save_installation', { installation });
        if (!silent) {
          this.showToast(isEn ? `"${installation.title}" saved to library!` : `"${installation.title}" salvo na biblioteca!`, 'success');
          await this.loadLibrary();
        } else {
          this.rebuildLibraryIndex();
        }
        return saved;
      } catch (e) {
        if (!silent) this.showToast((isEn ? 'Error saving in Tauri: ' : 'Erro ao salvar no Tauri: ') + e, 'error');
        return null;
      }
    }

    // Fallback LocalStorage & Server Sync
    const idx = this.library.findIndex(i => i.id === installation.id);
    if (idx >= 0) this.library[idx] = installation;
    else this.library.push(installation);
    localStorage.setItem('gamelinker_local_library', JSON.stringify(this.library));
    try {
      apiFetch('/api/library/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ installation })
      }).catch(() => {});
    } catch {}
    if (!silent) {
      this.updateLibraryBadge();
      this.renderSidebarLibraryList?.();
      if (this.currentView === 'library') this.renderLibraryView();
      this.showToast(isEn ? `"${installation.title}" saved to library!` : `"${installation.title}" salvo na biblioteca!`, 'success');
    } else {
      this.renderSidebarLibraryList?.();
    }
    return installation;
  }

GameLinkerApp.prototype.handleDeleteInstalled = async function(id) {
    const isEn = this.currentLang === 'en-US';
    if (String(id).startsWith('fav_')) {
      const rawGameId = String(id).slice(4);
      const gameObj = this.getGameById(rawGameId);
      const label = gameObj ? gameObj.title : rawGameId;
      const okFav = await this.showConfirmModal({
        title: isEn ? 'Remove Favorite' : 'Remover Favorito',
        message: isEn ? `Remove "${label}" from favorites?` : `Remover "${label}" dos favoritos?`,
        confirmText: isEn ? 'Yes, remove' : 'Sim, remover',
        cancelText: isEn ? 'No' : 'Não',
        danger: true,
        icon: '⭐'
      });
      if (!okFav) return;
      this.favorites.delete(rawGameId);
      this.favorites.delete(id);
      this.saveFavorites();
      this.updateFavoritesBadge();
      if (this.currentView === 'library') this.renderLibraryView();
      this.showToast(isEn ? `"${label}" removed from favorites.` : `"${label}" removido dos favoritos.`);
      return;
    }
    const item = this.library.find(i => i.id === id);
    if (!item) return;
    const okLib = await this.showConfirmModal({
      title: isEn ? 'Remove from Library' : 'Remover da Biblioteca',
      message: isEn ? `Remove "${item.title}" from your library?` : `Deseja remover "${item.title}" da sua biblioteca?`,
      confirmText: isEn ? 'Yes, remove' : 'Sim, remover',
      cancelText: isEn ? 'No' : 'Não',
      danger: true,
      iconName: 'trash'
    });
    if (!okLib) return;

    this.library = this.library.filter(i => i.id !== id && i.game_id !== id);
    try {
      localStorage.setItem('gamelinker_local_library', JSON.stringify(this.library));
    } catch {}

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('delete_installation', { id });
      } catch (e) {
        console.warn('Tauri delete error:', e);
      }
    }

    try {
      await apiFetch('/api/library/' + encodeURIComponent(id), { method: 'DELETE' });
    } catch (e) {
      console.warn('Server delete error:', e);
    }

    this.updateLibraryBadge();
    this.rebuildLibraryIndex();
    this.scheduleGoogleAccountPush?.();
    if (this.currentView === 'library') this.renderLibraryView();
    this.showToast(isEn ? `"${item.title}" removed from library.` : `"${item.title}" removido da biblioteca.`);
  }

GameLinkerApp.prototype.getGameInLibrary = function(game) {
    if (!game || !this.library || this.library.length === 0) return null;
    if (!this._libById || !this._libByCleanTitle || !this._libByCanonTitle) this.rebuildLibraryIndex();

    const strId = game.id !== undefined && game.id !== null ? String(game.id) : '';
    if (strId && this._libById.has(strId)) return this._libById.get(strId);

    const cleanGame = game._cleanLower || (game._cleanLower = this.cleanGameTitle(game.title || '').toLowerCase().trim());
    if (cleanGame && this._libByCleanTitle.has(cleanGame)) return this._libByCleanTitle.get(cleanGame);

    const canonGame = game._canonKey !== undefined
      ? game._canonKey
      : (game._canonKey = this.canonicalGameKey ? this.canonicalGameKey(game.title || '') : cleanGame);
    if (canonGame && this._libByCanonTitle.has(canonGame)) {
      return this._libByCanonTitle.get(canonGame);
    }
    return null;
  }

GameLinkerApp.prototype.isGameInstalled = function(game) {
    const item = this.getGameInLibrary(game);
    if (!item) return null;
    if (!item.executable_path || item.executable_path.trim() === '' || item.status === 'not_installed' || item.status === 'missing_executable') {
      return null;
    }
    return item;
  }

GameLinkerApp.prototype.autoAddToLibrary = async function(game, downloadUri = '') {
    if (!game) return;
    const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
    const existing = this.library.find(i => 
      String(i.game_id) === String(game.id) || 
      (i.title && this.cleanGameTitle(i.title).toLowerCase().trim() === cleanTitle)
    );
    if (existing) return;

    const coverUrl = game.coverUrl || this.clientCoverCache.get(cleanTitle) || '';
    const heroUrl = game.bannerUrl || (this.clientHeroCache && this.clientHeroCache.get(cleanTitle)) || '';
    const uris = game.uris && game.uris.length > 0 ? game.uris : (downloadUri ? [downloadUri] : []);

    const inst = {
      id: 'inst_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
      game_id: String(game.id),
      title: game.title,
      platform: game.platform || 'pc',
      executable_path: '',
      working_dir: '',
      launch_arguments: '',
      cover_url: coverUrl,
      banner_url: heroUrl,
      added_at: new Date().toISOString(),
      total_play_time_seconds: 0,
      last_played_at: null,
      status: 'not_installed',
      uris: uris,
      file_size: game.fileSize || ''
    };

    await this.saveInstallation(inst);
    this.updateLibraryBadge();

    // Buscar cover e hero em segundo plano se faltar
    if (!coverUrl || !heroUrl) {
      apiFetch(`/api/cover?title=${encodeURIComponent(game.title)}`)
        .then(r => r.json())
        .then(async res => {
          let updated = false;
          if (res.success) {
            const fetchedCover = res.coverUrl || res.url;
            if (fetchedCover && !inst.cover_url) {
              inst.cover_url = fetchedCover;
              this.clientCoverCache.set(cleanTitle, fetchedCover);
              updated = true;
            }
            if (res.heroUrl && !inst.banner_url) {
              inst.banner_url = res.heroUrl;
              if (this.clientHeroCache) this.clientHeroCache.set(cleanTitle, res.heroUrl);
              updated = true;
            }
            if (updated) await this.saveInstallation(inst);
          }
        })
        .catch(() => {});
    }
  }

GameLinkerApp.prototype.exportBackup = async function() {
    const isEn = this.currentLang === 'en-US';
    const defaultName = `AZMEUS-Backup-${new Date().toISOString().split('T')[0]}.json`;
    const backupData = {
      app: 'AZMEUS',
      version: '2.0.0',
      exportedAt: new Date().toISOString(),
      settings: this.settings,
      sources: this.sources,
      library: this.library,
      favorites: Array.from(this.favorites)
    };
    const jsonStr = JSON.stringify(backupData, null, 2);

    try {
      const dialogTitle = isEn ? 'Choose where to save AZMEUS Full Backup' : 'Escolher onde guardar o Backup Completo do AZMEUS';
      const pickRes = await apiFetch(`/api/dialog/save-file?defaultName=${encodeURIComponent(defaultName)}&title=${encodeURIComponent(dialogTitle)}`);
      if (pickRes.ok) {
        const pickData = await pickRes.json();
        if (pickData.canceled) {
          this.showToast(isEn ? 'Backup export canceled.' : 'Exportação de backup cancelada.', 'info');
          return;
        }
        if (pickData.path) {
          const saveRes = await apiFetch('/api/backup/export-to-path', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filePath: pickData.path, content: jsonStr })
          });
          const saveData = await saveRes.json();
          if (!saveRes.ok || !saveData.success) {
            throw new Error(saveData.error || 'Falha ao guardar ficheiro de backup.');
          }
          const savedPath = saveData.path || pickData.path;
          const statusEl = document.getElementById('backup-status-text');
          if (statusEl) {
            statusEl.textContent = isEn ? `Last backup saved to: ${savedPath}` : `Último backup guardado em: ${savedPath}`;
          }
          this.showToast(
            isEn ? `Backup saved to: ${savedPath}` : `Backup guardado em: ${savedPath}`,
            'success'
          );
          return;
        }
      }
    } catch (err) {
      console.warn('[Backup SaveDialog Fallback]', err.message);
    }

    // Fallback para download no navegador caso o diálogo nativo não esteja disponível
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = defaultName;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast(
      isEn ? `Backup exported as "${defaultName}" (Downloads folder)` : `Backup exportado como "${defaultName}" (pasta Transferências/Downloads)`,
      'success'
    );
  }

GameLinkerApp.prototype.importBackup = async function(file) {
    if (!file) return;
    const isEn = this.currentLang === 'en-US';
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data || (data.app !== 'AZMEUS' && data.app !== 'GameLinker')) {
        const warnMsg = isEn 
          ? 'This file does not appear to be a standard AZMEUS backup. Do you want to continue anyway?' 
          : 'Este arquivo não parece ser um backup padrão do AZMEUS. Deseja continuar mesmo assim?';
        const okWarn = await this.showConfirmModal({
          title: isEn ? 'Unrecognized Backup Format' : 'Formato de Backup Não Reconhecido',
          message: warnMsg,
          confirmText: isEn ? 'Yes, continue' : 'Sim, continuar',
          cancelText: isEn ? 'No, cancel' : 'Não, cancelar',
          danger: true,
          iconName: 'alert'
        });
        if (!okWarn) return;
      }
      if (data.settings) this.saveSettings(data.settings);
      if (Array.isArray(data.library)) {
        this.library = data.library;
        localStorage.setItem('azmeus_local_library', JSON.stringify(this.library));
        localStorage.setItem('gamelinker_local_library', JSON.stringify(this.library));
        this.updateLibraryBadge();
      }
      if (Array.isArray(data.favorites)) {
        this.favorites = new Set(data.favorites);
        this.saveFavorites();
        this.updateFavoritesBadge();
      }
      this.showToast(isEn ? 'Backup restored successfully!' : 'Backup restaurado com sucesso!', 'success');
      if (this.currentView === 'library') this.renderLibraryView();
      else this.render();
    } catch (err) {
      this.showToast((isEn ? 'Error importing backup: ' : 'Erro ao importar arquivo de backup: ') + err.message, 'error');
    }
  }
