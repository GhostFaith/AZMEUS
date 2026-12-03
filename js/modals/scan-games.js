/**
 * AZMEUS - PC Installed Games Scanner Modal
 */

GameLinkerApp.prototype.openScanModal = async function() {
    const modal = document.getElementById('scan-games-modal');
    if (!modal) return;
    modal.classList.remove('hidden');

    const loading = document.getElementById('scan-loading-indicator');
    const results = document.getElementById('scan-results-container');
    const list = document.getElementById('scan-games-list');
    const countLabel = document.getElementById('scan-count-label');
    const importBtn = document.getElementById('btn-import-scanned-games');
    const toggleBtn = document.getElementById('btn-scan-toggle-all');
    const addFolderBtn = document.getElementById('btn-scan-add-folder');
    const rescanBtn = document.getElementById('btn-scan-rescan');

    if (loading) loading.classList.remove('hidden');
    if (results) results.classList.add('hidden');
    if (list) list.innerHTML = '';
    if (importBtn) importBtn.disabled = true;

    const isEn = this.currentLang === 'en-US';

    const tauriInvoke = (window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke) ||
                        (window.__TAURI__ && typeof window.__TAURI__.invoke === 'function' ? window.__TAURI__.invoke : null);

    let scanned = [];
    if (tauriInvoke) {
      try {
        scanned = await tauriInvoke('scan_installed_games', { customPath: null });
      } catch (err) {
        console.warn('Tauri scan_installed_games error, falling back to server API:', err);
      }
    }

    if (!scanned || scanned.length === 0) {
      try {
        const resp = await apiFetch('/api/games/scan');
        if (resp.ok) {
          const data = await resp.json();
          if (data.success && Array.isArray(data.games)) {
            scanned = data.games;
          }
        }
      } catch (e) {
        console.error('Scan error:', e);
      }
    }

    this.scannedGamesData = scanned || [];

    if (loading) loading.classList.add('hidden');
    if (results) results.classList.remove('hidden');

    this.renderScannedGamesList();

    // Conectar botão de Adicionar Pasta Customizada para Escanear
    if (addFolderBtn) {
      addFolderBtn.onclick = async () => {
        const folder = await this.pickFolder(isEn ? 'Select folder to scan for games' : 'Selecione a pasta para escanear jogos');
        if (!folder) return;

        if (loading) loading.classList.remove('hidden');
        if (results) results.classList.add('hidden');

        let newScanned = [];
        if (tauriInvoke) {
          try {
            newScanned = await tauriInvoke('scan_installed_games', { customPath: folder });
          } catch (e) {
            console.warn('Tauri custom scan error, falling back to server API:', e);
          }
        }
        if (!newScanned || newScanned.length === 0) {
          try {
            const resp = await apiFetch(`/api/games/scan?customFolder=${encodeURIComponent(folder)}`);
            if (resp.ok) {
              const data = await resp.json();
              if (data.success && Array.isArray(data.games)) newScanned = data.games;
            }
          } catch {}
        }

        if (loading) loading.classList.add('hidden');
        if (results) results.classList.remove('hidden');

        if (newScanned && newScanned.length > 0) {
          const seen = new Set((this.scannedGamesData || []).map(g => (g.executable_path || '').toLowerCase()));
          for (const g of newScanned) {
            const norm = (g.executable_path || '').toLowerCase();
            if (!seen.has(norm)) {
              seen.add(norm);
              this.scannedGamesData.push(g);
            }
          }
          this.renderScannedGamesList();
          this.showToast(isEn ? `Discovered ${newScanned.length} games in folder!` : `Encontrados ${newScanned.length} jogos na pasta!`, 'success');
        } else {
          this.showToast(isEn ? 'No game executables found in that folder.' : 'Nenhum executável de jogo encontrado nessa pasta.', 'warning');
        }
      };
    }

    if (rescanBtn) {
      rescanBtn.onclick = () => this.openScanModal();
    }
  }

GameLinkerApp.prototype.renderScannedGamesList = function() {
    const list = document.getElementById('scan-games-list');
    const countLabel = document.getElementById('scan-count-label');
    const toggleBtn = document.getElementById('btn-scan-toggle-all');
    const isEn = this.currentLang === 'en-US';
    const scanned = this.scannedGamesData || [];

    if (countLabel) {
      countLabel.textContent = isEn ? `${scanned.length} games discovered on your PC` : `${scanned.length} jogos encontrados no seu PC`;
    }

    if (scanned.length === 0) {
      if (list) {
        list.innerHTML = `
          <div style="padding: 2.5rem 1rem; text-align: center; color: var(--text-secondary);">
            <p style="font-size: 1.05rem; font-weight: 600; color: var(--text-primary); margin-bottom: 0.5rem;">
              ${isEn ? 'No installed games detected' : 'Nenhum jogo instalado detectado'}
            </p>
            <p style="font-size: 0.85rem;">
              ${isEn ? 'Click "Add Folder to Scan" above to choose custom folders (e.g. D:\\ZG, D:\\Games) or add manually.' : 'Clique em "Adicionar Pasta para Escanear" acima para escolher pastas manuais (ex: D:\\ZG, D:\\Jogos).'}
            </p>
          </div>
        `;
      }
      return;
    }

    let html = '';
    scanned.forEach((g, idx) => {
      const alreadyInstalled = this.library.some(lib =>
        lib.executable_path && g.executable_path && lib.executable_path.toLowerCase() === g.executable_path.toLowerCase()
      );
      const isChecked = !alreadyInstalled;
      html += `
        <label class="scanned-game-item" for="scan-chk-${idx}">
          <input type="checkbox" id="scan-chk-${idx}" data-idx="${idx}" ${isChecked ? 'checked' : ''} ${alreadyInstalled ? 'disabled' : ''}>
          <div class="scanned-game-info">
            <div style="display:flex; align-items:center; gap:0.5rem;">
              <span class="scanned-game-title">${this.escapeHtml(g.title)}</span>
              ${alreadyInstalled ? `<span style="font-size:0.72rem; color:var(--accent-green); font-weight:600; display:inline-flex; align-items:center; gap:0.25rem;">${azIcon('check', 12)} ${isEn ? 'In Library' : 'Já na biblioteca'}</span>` : ''}
            </div>
            <span class="scanned-game-path" title="${this.escapeHtml(g.executable_path)}">${this.escapeHtml(g.executable_path)}</span>
          </div>
          <span class="scanned-game-badge">${this.escapeHtml(g.source || 'PC')}</span>
        </label>
      `;
    });

    if (list) list.innerHTML = html;
    this.updateScanImportButtonState();

    list.querySelectorAll('input[type="checkbox"]').forEach(chk => {
      chk.addEventListener('change', () => this.updateScanImportButtonState());
    });

    if (toggleBtn) {
      let allSelected = true;
      toggleBtn.onclick = () => {
        allSelected = !allSelected;
        list.querySelectorAll('input[type="checkbox"]:not(:disabled)').forEach(chk => {
          chk.checked = allSelected;
        });
        toggleBtn.textContent = allSelected ? (isEn ? 'Deselect All' : 'Desmarcar Todos') : (isEn ? 'Select All' : 'Selecionar Todos');
        this.updateScanImportButtonState();
      };
    }
  }

GameLinkerApp.prototype.updateScanImportButtonState = function() {
    const list = document.getElementById('scan-games-list');
    const importBtn = document.getElementById('btn-import-scanned-games');
    if (!list || !importBtn) return;
    const checked = list.querySelectorAll('input[type="checkbox"]:checked:not(:disabled)');
    importBtn.disabled = checked.length === 0;
    const isEn = this.currentLang === 'en-US';
    importBtn.innerHTML = `${azIcon('download', 14)} <span>${isEn ? `Add Selected (${checked.length}) to Library` : `Adicionar Selecionados (${checked.length}) à Biblioteca`}</span>`;
  }

GameLinkerApp.prototype.importSelectedScannedGames = async function() {
    const list = document.getElementById('scan-games-list');
    if (!list || !this.scannedGamesData) return;
    const checkedBoxes = Array.from(list.querySelectorAll('input[type="checkbox"]:checked:not(:disabled)'));
    if (checkedBoxes.length === 0) return;

    const modal = document.getElementById('scan-games-modal');
    const isEn = this.currentLang === 'en-US';
    const importBtn = document.getElementById('btn-import-scanned-games');
    if (importBtn) {
      importBtn.disabled = true;
      importBtn.innerHTML = `<span>⏳ ${isEn ? 'Importing games...' : 'Importando jogos...'}</span>`;
    }

    let addedCount = 0;
    for (const chk of checkedBoxes) {
      const idx = parseInt(chk.dataset.idx, 10);
      const g = this.scannedGamesData[idx];
      if (!g) continue;

      const nowIso = new Date().toISOString();
      const cleanTitle = this.cleanGameTitle(g.title || '').toLowerCase().trim();
      const rawTitle = (g.title || '').toLowerCase().trim();
      const coverUrl = g.cover_url || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle) || '';

      const inst = {
        id: 'inst_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
        title: g.title,
        platform: g.platform || 'pc',
        executable_path: g.executable_path,
        working_dir: g.working_dir || '',
        launch_arguments: '',
        cover_url: coverUrl,
        banner_url: '',
        added_at: nowIso,
        installed_at: nowIso,
        total_play_time_seconds: 0,
        last_played_at: null,
        status: 'ready'
      };

      await this.saveInstallation(inst, { silent: true });
      addedCount++;

      // Se a capa ainda não existir, busca online em segundo plano e persiste
      if (!coverUrl) {
        apiFetch(`/api/cover?title=${encodeURIComponent(g.title)}`)
          .then(r => r.json())
          .then(j => {
            const fetched = j.url || j.coverUrl;
            if (fetched) {
              inst.cover_url = fetched;
              this.clientCoverCache.set(cleanTitle, fetched);
              this.saveInstallation(inst, { silent: true });
            }
          })
          .catch(() => {});
      }
    }

    if (window.__TAURI__ && window.__TAURI__.core) {
      await this.loadLibrary();
    } else {
      this.updateLibraryBadge();
      if (this.currentView === 'library') this.renderLibraryView();
    }

    if (modal) modal.classList.add('hidden');
    this.showToast(isEn ? `Successfully added ${addedCount} games to your library!` : `${addedCount} jogos adicionados à sua biblioteca com sucesso!`, 'success');
  }
