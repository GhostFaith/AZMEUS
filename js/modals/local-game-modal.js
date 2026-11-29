/**
 * AZMEUS - Add Local Game & File Dialogs Modal
 */

GameLinkerApp.prototype.openAddGameModal = function(editId = null, fromGame = null) {
    if (editId) {
      const item = this.library.find(i => i.id === editId);
      if (item) {
        this.dom.editGameId.value = item.id;
        this.dom.addGameTitle.value = item.title || '';
        this.dom.addGamePlatform.value = item.platform || 'pc';
        this.dom.addGameExecutable.value = item.executable_path || '';
        this.dom.addGameWorkdir.value = item.working_dir || '';
        this.dom.addGameArgs.value = item.launch_arguments || '';
        this.dom.addGameCover.value = item.cover_url || '';
        const isEn = this.currentLang === 'en-US';
        document.getElementById('add-game-modal-title').textContent = isEn ? 'Edit Local Game' : 'Editar Jogo Local';
      }
    } else if (fromGame) {
      this.dom.editGameId.value = '';
      this.dom.addGameTitle.value = fromGame.title || '';
      this.dom.addGamePlatform.value = fromGame.platform || 'pc';
      this.dom.addGameExecutable.value = '';
      this.dom.addGameWorkdir.value = '';
      this.dom.addGameArgs.value = '';
      const cached = this.clientCoverCache.get(fromGame.title.toLowerCase().trim());
      this.dom.addGameCover.value = (cached && cached.url) ? cached.url : '';
      const isEn = this.currentLang === 'en-US';
      document.getElementById('add-game-modal-title').textContent = isEn ? 'Add to Library' : 'Adicionar à Biblioteca';
    } else {
      const isEn = this.currentLang === 'en-US';
      this.dom.editGameId.value = '';
      this.dom.addGameTitle.value = '';
      this.dom.addGamePlatform.value = 'pc';
      this.dom.addGameExecutable.value = '';
      this.dom.addGameWorkdir.value = '';
      this.dom.addGameArgs.value = '';
      this.dom.addGameCover.value = '';
      document.getElementById('add-game-modal-title').textContent = isEn ? 'Add Local Game' : 'Adicionar Jogo Local';
    }
    this.dom.addGameModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

GameLinkerApp.prototype.closeAddGameModal = function() {
    this.dom.addGameModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

GameLinkerApp.prototype.handleSaveGameForm = async function() {
    const title = this.dom.addGameTitle.value.trim();
    const exePath = this.dom.addGameExecutable.value.trim();
    const platform = this.dom.addGamePlatform.value;
    const workDir = this.dom.addGameWorkdir.value.trim();
    const launchArgs = this.dom.addGameArgs.value.trim();
    const coverUrl = this.dom.addGameCover.value.trim();
    const editId = this.dom.editGameId.value.trim();

    const isEn = this.currentLang === 'en-US';
    if (!title) {
      this.showToast(isEn ? 'Please provide the game title.' : 'Informe o título do jogo.', 'error');
      this.dom.addGameTitle.focus();
      return;
    }
    if (!exePath) {
      this.showToast(isEn ? 'Please provide the executable path (.exe).' : 'Informe o caminho do executável (.exe).', 'error');
      this.dom.addGameExecutable.focus();
      return;
    }

    const installation = {
      id: editId || `inst_${Date.now()}`,
      title,
      platform,
      executable_path: exePath,
      working_dir: workDir || null,
      launch_arguments: launchArgs || null,
      cover_url: coverUrl || null,
      added_at: new Date().toISOString(),
      total_play_time_seconds: 0,
      status: 'ready',
      user_tags: []
    };

    if (editId) {
      const existing = this.library.find(i => i.id === editId);
      if (existing) {
        installation.game_id = existing.game_id || installation.game_id;
        installation.banner_url = existing.banner_url || null;
        installation.logo_url = existing.logo_url || null;
        installation.uris = existing.uris || [];
        installation.file_size = existing.file_size || '';
        installation.added_at = existing.added_at;
        installation.total_play_time_seconds = existing.total_play_time_seconds || 0;
        installation.last_played_at = existing.last_played_at;
      }
    }

    await this.saveInstallation(installation);
    this.closeAddGameModal();
    if (this.activeModalGame && this.dom.modal && !this.dom.modal.classList.contains('hidden')) {
      this.renderModalGameInfo?.(this.activeModalGame, this.activeModalSource || this.activeModalGame);
      this.renderModalGameSettingsSection?.(this.activeModalGame);
    }
  }

GameLinkerApp.prototype.pickFile = async function(title = 'Select executable or game file', filter = null) {
    const tauriInvoke = (window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke) ||
                        (window.__TAURI__ && typeof window.__TAURI__.invoke === 'function' ? window.__TAURI__.invoke : null);
    if (tauriInvoke) {
      try {
        const res = await tauriInvoke('pick_file', { title: title || 'Select executable or file', filter: filter || null });
        if (typeof res === 'string' && res.trim()) return res.trim();
        if (res === null) return null; // Usuário cancelou no diálogo nativo
      } catch (err) {
        console.warn('Tauri pick_file error, falling back to server API:', err);
      }
    }

    try {
      const apiBase = (window.location && window.location.port === '3000') ? '' : 'http://localhost:3000';
      const url = `${apiBase}/api/dialog/pick-file?title=${encodeURIComponent(title)}${filter ? `&filter=${encodeURIComponent(filter)}` : ''}`;
      const resp = await fetch(url);
      if (resp.ok) {
        const json = await resp.json();
        if (json.success && json.path && !json.canceled) {
          return json.path;
        }
        if (json.canceled) return null;
      }
    } catch (e) {
      console.warn('Server pick-file dialog error:', e);
    }

    // Fallback gracioso para navegador WEB
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.exe,.bat,.cmd,.iso,.bin,.chd,.cso,.zip,.7z,*.*';
      input.style.display = 'none';
      document.body.appendChild(input);
      input.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        document.body.removeChild(input);
        if (file) {
          resolve(file.path || file.name || null);
        } else {
          resolve(null);
        }
      };
      input.oncancel = () => {
        document.body.removeChild(input);
        resolve(null);
      };
      input.click();
    });
  }

GameLinkerApp.prototype.pickFolder = async function(title = 'Select folder') {
    const tauriInvoke = (window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke) ||
                        (window.__TAURI__ && typeof window.__TAURI__.invoke === 'function' ? window.__TAURI__.invoke : null);
    if (tauriInvoke) {
      try {
        const res = await tauriInvoke('pick_directory', { title: title || 'Select folder' });
        if (typeof res === 'string' && res.trim()) return res.trim();
        if (res === null) return null; // Usuário cancelou
      } catch (err) {
        console.warn('Tauri pick_directory error, falling back to server API:', err);
      }
    }

    try {
      const apiBase = (window.location && window.location.port === '3000') ? '' : 'http://localhost:3000';
      const resp = await fetch(`${apiBase}/api/dialog/pick-folder?title=${encodeURIComponent(title)}`);
      if (resp.ok) {
        const json = await resp.json();
        if (json.success && json.path && !json.canceled) {
          return json.path;
        }
        if (json.canceled) return null;
      }
    } catch (e) {
      console.warn('Server pick-folder dialog error:', e);
    }

    // Fallback gracioso para navegador WEB
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.webkitdirectory = true;
      input.style.display = 'none';
      document.body.appendChild(input);
      input.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        document.body.removeChild(input);
        if (file) {
          const fullPath = file.path || (file.webkitRelativePath ? file.webkitRelativePath.split('/')[0] : file.name);
          resolve(fullPath || null);
        } else {
          resolve(null);
        }
      };
      input.oncancel = () => {
        document.body.removeChild(input);
        resolve(null);
      };
      input.click();
    });
  }
