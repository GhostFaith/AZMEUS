/**
 * AZMEUS - Settings & Sources Configuration Modal
 */

GameLinkerApp.prototype.openSettingsModal = function(defaultTab = 'tab-cfg-general') {
    if (!this.dom.settingsModal) return;
    if (this.dom.cfgDownloadDir) this.dom.cfgDownloadDir.value = this.settings.downloadDir || '';
    if (this.dom.cfgCloseOnLaunch) this.dom.cfgCloseOnLaunch.checked = !!this.settings.closeOnLaunch;
    const winStartEl = document.getElementById('cfg-windows-startup');
    if (winStartEl) {
      winStartEl.checked = !!this.settings.windowsStartup;
      if (window.__TAURI__?.core?.invoke) {
        window.__TAURI__.core.invoke('get_windows_startup').then(val => {
          winStartEl.checked = !!val;
          this.settings.windowsStartup = !!val;
        }).catch(() => {});
      }
    }
    const compEl = document.getElementById('cfg-azmeus-companion');
    if (compEl) {
      compEl.checked = !!this.settings.companionEnabled;
    }
    const autoExtEl = document.getElementById('cfg-auto-extract');
    if (autoExtEl) autoExtEl.checked = this.settings.autoExtract !== false;
    const neverSeedEl = document.getElementById('cfg-never-seed');
    if (neverSeedEl) neverSeedEl.checked = !!this.settings.neverSeed;
    const dlLimitEl = document.getElementById('cfg-max-dl-kbps');
    if (dlLimitEl) dlLimitEl.value = this.settings.maxDownloadKBps || 0;
    const ulLimitEl = document.getElementById('cfg-max-ul-kbps');
    if (ulLimitEl) ulLimitEl.value = this.settings.maxUploadKBps || 0;
    const romDirEl = document.getElementById('cfg-recomp-rom-dir');
    if (romDirEl) romDirEl.value = this.settings.recompRomDir || 'D:\\Games\\ROMs';
    const concEl = document.getElementById('cfg-max-concurrent');
    if (concEl) concEl.value = String(this.settings.maxConcurrentDownloads || 3);
    const seedEl = document.getElementById('cfg-seed-ratio');
    if (seedEl) seedEl.value = String(this.settings.torrentSeedRatio || '1.50');
    const postEl = document.getElementById('cfg-post-dl-action');
    if (postEl) postEl.value = this.settings.postDownloadAction || 'verify_extract';
    const chimeEl = document.getElementById('cfg-ach-chime');
    if (chimeEl) chimeEl.checked = this.settings.achievementChime !== false;
    const hwEl = document.getElementById('cfg-hw-accel');
    if (hwEl) hwEl.checked = this.settings.hardwareAccel !== false;

    const bindBrowseRom = document.getElementById('btn-browse-recomp-rom-dir');
    if (bindBrowseRom && !bindBrowseRom.dataset.bound) {
      bindBrowseRom.dataset.bound = 'true';
      bindBrowseRom.onclick = async () => {
        const picked = await this.pickFolder?.('Recomp ROMs Directory');
        if (picked && romDirEl) romDirEl.value = picked;
      };
    }
    if (this.dom.cfgLanguage) {
      const lang = this.settings.language || this.currentLang || 'en-US';
      this.dom.cfgLanguage.value = (lang === 'en-US' || lang === 'en') ? 'en' : 'pt-BR';
    }
    if (this.dom.cfgTheme) {
      const t = this.settings.theme === 'oled' ? 'azmeus-v2' : (this.settings.theme || 'azmeus-v2');
      this.dom.cfgTheme.value = t;
      this.syncSettingsQuickPills?.();
    }

    if (this.dom.cfgEmuPs1) this.dom.cfgEmuPs1.value = this.settings.emulators?.ps1 || '';
    if (this.dom.cfgEmuPs2) this.dom.cfgEmuPs2.value = this.settings.emulators?.ps2 || '';
    if (this.dom.cfgEmuPs3) this.dom.cfgEmuPs3.value = this.settings.emulators?.ps3 || '';
    if (this.dom.cfgEmuSwitch) this.dom.cfgEmuSwitch.value = this.settings.emulators?.switch || '';
    if (this.dom.cfgEmuSnes) this.dom.cfgEmuSnes.value = this.settings.emulators?.snes || '';

    const defaultEmuArgs = { ps1: '-batch -fullscreen', ps2: '-batch -fullscreen', ps3: '--no-gui', switch: '--fullscreen', snes: '-f' };
    const curArgs = this.settings.emulatorArgs || defaultEmuArgs;
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setVal('cfg-emu-args-ps1', curArgs.ps1 ?? defaultEmuArgs.ps1);
    setVal('cfg-emu-args-ps2', curArgs.ps2 ?? defaultEmuArgs.ps2);
    setVal('cfg-emu-args-ps3', curArgs.ps3 ?? defaultEmuArgs.ps3);
    setVal('cfg-emu-args-switch', curArgs.switch ?? defaultEmuArgs.switch);
    setVal('cfg-emu-args-snes', curArgs.snes ?? defaultEmuArgs.snes);

    this.bindEmulatorTabHelpers();

    this.renderSourcesInSettings();
    this.switchSettingsTab(defaultTab);

    const backBtn = document.getElementById('settings-back-btn');
    if (backBtn) {
      backBtn.onclick = () => this.closeSettingsModal();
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
      this.dom.settingsModal.classList.add('in-bigpicture');
      const crumbParent = this.dom.settingsModal.querySelector('.crumb-parent');
      if (crumbParent) crumbParent.textContent = 'Big Picture';
    } else {
      this.dom.settingsModal.classList.remove('in-bigpicture');
      const crumbParent = this.dom.settingsModal.querySelector('.crumb-parent');
      if (crumbParent) crumbParent.textContent = 'AZMEUS';
    }

    this.dom.settingsModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

GameLinkerApp.prototype.syncSettingsQuickPills = function() {
    const curTheme = this.dom.cfgTheme ? this.dom.cfgTheme.value : (this.settings?.theme || 'azmeus-v2');
    const curLang = this.dom.cfgLanguage ? this.dom.cfgLanguage.value : 'en';
    const themeWrap = document.getElementById('cfg-theme-pills');
    const langWrap = document.getElementById('cfg-lang-pills');
    if (themeWrap) {
      themeWrap.querySelectorAll('.settings-pill-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.themeVal === curTheme);
      });
      if (!themeWrap.dataset.bound) {
        themeWrap.dataset.bound = 'true';
        themeWrap.addEventListener('click', (e) => {
          const btn = e.target.closest('.settings-pill-btn');
          if (!btn || !btn.dataset.themeVal) return;
          if (this.dom.cfgTheme) this.dom.cfgTheme.value = btn.dataset.themeVal;
          this.settings.theme = btn.dataset.themeVal;
          this.saveSettings?.(this.settings);
          this.applyTheme?.(btn.dataset.themeVal);
          this.syncSettingsQuickPills();
        });
      }
    }
    if (langWrap) {
      langWrap.querySelectorAll('.settings-pill-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.langVal === curLang);
      });
      if (!langWrap.dataset.bound) {
        langWrap.dataset.bound = 'true';
        langWrap.addEventListener('click', (e) => {
          const btn = e.target.closest('.settings-pill-btn');
          if (!btn || !btn.dataset.langVal) return;
          if (this.dom.cfgLanguage) this.dom.cfgLanguage.value = btn.dataset.langVal;
          const normLang = btn.dataset.langVal === 'en' ? 'en-US' : 'pt-BR';
          this.setLanguage?.(normLang);
          this.syncSettingsQuickPills();
        });
      }
    }
    if (this.dom.cfgTheme && !this.dom.cfgTheme.dataset.pillSyncBound) {
      this.dom.cfgTheme.dataset.pillSyncBound = 'true';
      this.dom.cfgTheme.addEventListener('change', () => {
        this.settings.theme = this.dom.cfgTheme.value;
        this.applyTheme?.(this.dom.cfgTheme.value);
        this.syncSettingsQuickPills();
      });
    }
  }

GameLinkerApp.prototype.closeSettingsModal = function() {
    if (!this.dom.settingsModal) return;
    this.dom.settingsModal.classList.add('hidden');
    this.dom.settingsModal.classList.remove('in-bigpicture');
    document.body.style.overflow = '';
    if (!this.bigPictureActive && this.currentView === 'settings') {
      this.switchView('catalog');
    }
  }

GameLinkerApp.prototype.switchSettingsTab = function(tabId) {
    if (!this.dom.settingsModal) return;
    if (tabId === 'tab-cfg-sources') this.renderSourcesInSettings();
    if (tabId === 'tab-cfg-info') {
      const infoCovers = document.getElementById('info-covers-count');
      if (infoCovers) {
        const coverCount = (this.clientCoverCache ? this.clientCoverCache.size : 0) + (this.clientHeroCache ? this.clientHeroCache.size : 0);
        infoCovers.textContent = `${coverCount} capas e heroes em cache local`;
      }
    }
    const tabBtns = this.dom.settingsModal.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      if (btn.dataset.tab === tabId) btn.classList.add('active');
      else btn.classList.remove('active');
    });

    const panes = this.dom.settingsModal.querySelectorAll('.tab-pane');
    panes.forEach(pane => {
      if (pane.id === tabId) {
        pane.classList.remove('hidden');
        pane.classList.add('active');
      } else {
        pane.classList.add('hidden');
        pane.classList.remove('active');
      }
    });

    // Controlar visibilidade do rodapé de salvar preferências (exibir apenas onde há formulários com opções a salvar)
    const footer = this.dom.settingsModal.querySelector('.modal-footer');
    if (footer) {
      const needsSave = (tabId === 'tab-cfg-general' || tabId === 'tab-cfg-emulators');
      footer.classList.toggle('hidden', !needsSave);
    }
  }

GameLinkerApp.prototype.saveSettingsFromForm = function() {
    this.settings.downloadDir = this.dom.cfgDownloadDir ? this.dom.cfgDownloadDir.value.trim() : '';
    this.settings.closeOnLaunch = this.dom.cfgCloseOnLaunch ? this.dom.cfgCloseOnLaunch.checked : false;
    const winStartEl = document.getElementById('cfg-windows-startup');
    const wantWinStart = winStartEl ? !!winStartEl.checked : false;
    this.settings.windowsStartup = wantWinStart;
    if (window.__TAURI__?.core?.invoke) {
      window.__TAURI__.core.invoke('set_windows_startup', { enabled: wantWinStart }).catch(() => {});
    }
    const compEl = document.getElementById('cfg-azmeus-companion');
    const wantCompanion = compEl ? !!compEl.checked : false;
    this.settings.companionEnabled = wantCompanion;
    if (window.__TAURI__?.core?.invoke) {
      window.__TAURI__.core.invoke('set_companion_mode', { enabled: wantCompanion }).catch(() => {});
    }
    apiFetch('/api/companion/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: wantCompanion })
    }).catch(() => {});
    const autoExtEl = document.getElementById('cfg-auto-extract');
    this.settings.autoExtract = autoExtEl ? autoExtEl.checked : true;
    const neverSeedEl = document.getElementById('cfg-never-seed');
    this.settings.neverSeed = neverSeedEl ? neverSeedEl.checked : false;
    const dlLimitEl = document.getElementById('cfg-max-dl-kbps');
    const ulLimitEl = document.getElementById('cfg-max-ul-kbps');
    this.settings.maxDownloadKBps = Math.max(0, parseInt(dlLimitEl?.value || '0', 10) || 0);
    this.settings.maxUploadKBps = Math.max(0, parseInt(ulLimitEl?.value || '0', 10) || 0);
    const romDirEl = document.getElementById('cfg-recomp-rom-dir');
    if (romDirEl) this.settings.recompRomDir = romDirEl.value.trim();
    const concEl = document.getElementById('cfg-max-concurrent');
    if (concEl) this.settings.maxConcurrentDownloads = parseInt(concEl.value, 10) || 3;
    const seedEl = document.getElementById('cfg-seed-ratio');
    if (seedEl) this.settings.torrentSeedRatio = seedEl.value;
    const postEl = document.getElementById('cfg-post-dl-action');
    if (postEl) this.settings.postDownloadAction = postEl.value;
    const chimeEl = document.getElementById('cfg-ach-chime');
    if (chimeEl) this.settings.achievementChime = !!chimeEl.checked;
    const hwEl = document.getElementById('cfg-hw-accel');
    if (hwEl) this.settings.hardwareAccel = !!hwEl.checked;
    const selectedLangVal = this.dom.cfgLanguage ? this.dom.cfgLanguage.value : 'en';
    const normalizedLang = (selectedLangVal === 'en' || selectedLangVal === 'en-US') ? 'en-US' : 'pt-BR';
    this.settings.language = normalizedLang;
    this.settings.theme = this.dom.cfgTheme ? this.dom.cfgTheme.value : 'azmeus-v2';

    this.settings.emulators = {
      ps1: this.dom.cfgEmuPs1 ? this.dom.cfgEmuPs1.value.trim() : '',
      ps2: this.dom.cfgEmuPs2 ? this.dom.cfgEmuPs2.value.trim() : '',
      ps3: this.dom.cfgEmuPs3 ? this.dom.cfgEmuPs3.value.trim() : '',
      switch: this.dom.cfgEmuSwitch ? this.dom.cfgEmuSwitch.value.trim() : '',
      snes: this.dom.cfgEmuSnes ? this.dom.cfgEmuSnes.value.trim() : ''
    };
    const getVal = (id) => (document.getElementById(id)?.value || '').trim();
    this.settings.emulatorArgs = {
      ps1: getVal('cfg-emu-args-ps1'),
      ps2: getVal('cfg-emu-args-ps2'),
      ps3: getVal('cfg-emu-args-ps3'),
      switch: getVal('cfg-emu-args-switch'),
      snes: getVal('cfg-emu-args-snes')
    };

    this.saveSettings(this.settings);
    apiFetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        downloadDir: this.settings.downloadDir || '',
        maxDownloadKBps: this.settings.maxDownloadKBps || 0,
        maxUploadKBps: this.settings.maxUploadKBps || 0,
        neverSeed: !!this.settings.neverSeed
      })
    }).catch(() => {});
    if (this.applyTheme) this.applyTheme(this.settings.theme);
    if (normalizedLang !== this.currentLang) {
      this.setLanguage(normalizedLang);
    }
    this.syncGoogleAccountWithDrive?.('push').catch(() => {});
    const msg = this.currentLang === 'en-US' ? 'Preferences saved successfully!' : 'Configurações salvas com sucesso!';
    this.showToast(msg, 'success');
  }

  GameLinkerApp.prototype.bindEmulatorTabHelpers = function() {
    const detectBtn = document.getElementById('btn-detect-emulators');
    if (detectBtn && !detectBtn.dataset.bound) {
      detectBtn.dataset.bound = 'true';
      detectBtn.onclick = async () => {
        const orig = detectBtn.innerHTML;
        detectBtn.disabled = true;
        detectBtn.innerHTML = `${azIcon('search', 13)} A procurar...`;
        try {
          const res = await apiFetch('/api/emulators/detect');
          const data = await res.json();
          if (data.success && data.emulators) {
            let count = 0;
            const map = { ps1: this.dom.cfgEmuPs1, ps2: this.dom.cfgEmuPs2, ps3: this.dom.cfgEmuPs3, switch: this.dom.cfgEmuSwitch, snes: this.dom.cfgEmuSnes };
            Object.entries(data.emulators).forEach(([k, v]) => {
              if (v && map[k]) {
                map[k].value = v;
                count++;
              }
            });
            this.showToast(count > 0 ? `${count} emulador(es) detetado(s) automaticamente!` : 'Nenhum emulador encontrado nas pastas padrão.', count > 0 ? 'success' : 'info');
          }
        } catch (e) {
          this.showToast('Erro ao detetar emuladores: ' + e.message, 'error');
        } finally {
          detectBtn.disabled = false;
          detectBtn.innerHTML = orig;
        }
      };
    }

    const presetsBtn = document.getElementById('btn-apply-emu-presets');
    if (presetsBtn && !presetsBtn.dataset.bound) {
      presetsBtn.dataset.bound = 'true';
      presetsBtn.onclick = () => {
        const presets = { ps1: '-batch -fullscreen', ps2: '-batch -fullscreen', ps3: '--no-gui', switch: '--fullscreen', snes: '-f' };
        Object.entries(presets).forEach(([k, val]) => {
          const el = document.getElementById(`cfg-emu-args-${k}`);
          if (el) el.value = val;
        });
        this.showToast('Presets padrão aplicados! Clique em Salvar Preferências.', 'success');
      };
    }
  }

  GameLinkerApp.prototype.openSourcesModal = function(defaultTabId = null) {
    this.renderSourcesListInModal();

    const targetTab = (defaultTabId && defaultTabId !== 'tab-suggestions')
      ? defaultTabId
      : 'tab-upload';
    if (this.dom.sourcesModal) {
      const tabs = this.dom.sourcesModal.querySelectorAll('.tab-btn');
      const panes = this.dom.sourcesModal.querySelectorAll('.tab-pane');
      let matched = false;
      tabs.forEach(b => {
        const isActive = b.dataset.tab === targetTab;
        b.classList.toggle('active', isActive);
        if (isActive) matched = true;
      });
      if (!matched && tabs.length > 0) tabs[0].classList.add('active');
      const effectiveTab = matched ? targetTab : (tabs[0]?.dataset?.tab || 'tab-upload');
      panes.forEach(p => {
        const isTarget = p.id === effectiveTab;
        p.classList.toggle('hidden', !isTarget);
        p.classList.toggle('active', isTarget);
      });
      const modalBody = this.dom.sourcesModal.querySelector('.modal-body');
      if (modalBody) modalBody.scrollTop = 0;

      this.dom.sourcesModal.classList.toggle('in-bigpicture', !!this.bigPictureActive);
      this.dom.sourcesModal.classList.remove('hidden');
    }
    document.body.style.overflow = 'hidden';
  }

GameLinkerApp.prototype.closeSourcesModal = function() {
    if (this.dom.sourcesModal) {
      this.dom.sourcesModal.classList.add('hidden');
      this.dom.sourcesModal.classList.remove('in-bigpicture');
    }
    document.body.style.overflow = '';
  }

GameLinkerApp.prototype.renderSourcesListInModal = function() {
    const isEn = this.currentLang === 'en-US';
    if (!this.sources || this.sources.length === 0) {
      this.dom.sourcesListContainer.innerHTML = `
        <p style="color: var(--text-muted); font-size: 0.9rem; padding: 1rem 0;">
          ${isEn ? 'No active sources yet. Add your own URL or import .json files above!' : 'Nenhuma fonte ativa ainda. Insira uma URL ou importe ficheiros .json acima!'}
        </p>
      `;
      return;
    }

    let html = '';
    this.sources.forEach(src => {
      const isEnabled = src.enabled !== false;
      const count = (src.gameCount || src.itemCount || 0).toLocaleString(isEn ? 'en-US' : 'pt-BR');
      const syncDate = src.lastSync ? this.formatDate(src.lastSync) : (isEn ? 'Pending' : 'Pendente');
      const isLocal = src.isLocal || src.url === 'Arquivo Local';

      html += `
        <div class="source-item-card ${isEnabled ? '' : 'disabled'}" data-source-id="${src.id}">
          <div class="source-info-wrap">
            <div class="source-switch-toggle" title="${isEnabled ? (isEn ? 'Disable this source' : 'Desativar esta fonte') : (isEn ? 'Enable this source' : 'Ativar esta fonte')}">
              <input type="checkbox" class="switch-checkbox" data-action="toggle-source" data-id="${src.id}" ${isEnabled ? 'checked' : ''}>
            </div>
            <div class="source-details">
              <div class="source-name-row">
                <span class="source-title">${this.escapeHtml(src.name)}</span>
                <span class="source-games-tag">${count} ${isEn ? 'games' : 'jogos'}</span>
                ${isLocal ? '<span class="tag-badge format">Local</span>' : ''}
              </div>
              <span class="source-url-text" title="${this.escapeHtml(src.url)}">${this.escapeHtml(src.url)}</span>
              <span class="source-sync-time">${isEn ? 'Last synced' : 'Última sincronização'}: ${syncDate}</span>
            </div>
          </div>
          <div class="source-actions">
            ${!isLocal ? `
              <button class="btn btn-secondary btn-sm" data-action="sync-source" data-id="${src.id}" title="Sincronizar esta fonte">
                ${azIcon('refresh', 13)} Atualizar
              </button>
            ` : ''}
            <button class="btn btn-danger btn-sm" data-action="delete-source" data-id="${src.id}" title="Excluir esta fonte">
              ${azIcon('trash', 13)} Excluir
            </button>
          </div>
        </div>
      `;
    });

    this.dom.sourcesListContainer.innerHTML = html;
  }

GameLinkerApp.prototype.renderSourcesInSettings = function() {
    if (!this.dom.cfgSourcesList) return;
    const isEn = this.currentLang === 'en-US';
    if (this.dom.cfgSourcesCount) {
      this.dom.cfgSourcesCount.textContent = (this.sources || []).length;
    }

    if (!this.sources || this.sources.length === 0) {
      this.dom.cfgSourcesList.innerHTML = `
        <p style="color: var(--text-muted); font-size: 0.85rem; padding: 1.5rem; text-align: center;">
          ${isEn ? 'No active sources registered. Add a JSON URL above.' : 'Nenhuma fonte cadastrada. Adicione uma URL JSON acima.'}
        </p>
      `;
      return;
    }

    let html = '';
    this.sources.forEach(src => {
      const isEnabled = src.enabled !== false;
      const count = (src.gameCount || src.itemCount || 0).toLocaleString(isEn ? 'en-US' : 'pt-BR');
      html += `
        <div class="source-item ${isEnabled ? 'source-active' : 'source-disabled'}" style="display: flex; align-items: center; justify-content: space-between; padding: 0.85rem 1rem; border-bottom: 1px solid rgba(255, 255, 255, 0.05); gap: 1rem; transition: all 0.2s ease;">
          <div style="min-width: 0; flex: 1;">
            <div style="display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;">
              <span style="font-weight: 700; color: ${isEnabled ? 'var(--text-main)' : 'var(--text-muted)'}; font-size: 0.95rem;">${this.escapeHtml(src.name)}</span>
              <span style="font-size: 0.72rem; padding: 0.15rem 0.5rem; border-radius: 4px; background: rgba(56, 189, 248, 0.12); color: var(--accent-cyan); font-weight: 700;">${count} ${isEn ? 'games' : 'jogos'}</span>
              ${isEnabled ? `<span class="status-pill status-pill-active">${isEn ? 'ACTIVE' : 'ATIVA'}</span>` : `<span class="status-pill status-pill-disabled">${isEn ? 'DISABLED' : 'DESATIVADA'}</span>`}
            </div>
            <div style="font-size: 0.76rem; font-family: var(--font-mono); color: var(--text-muted); text-overflow: ellipsis; overflow: hidden; white-space: nowrap; margin-top: 0.25rem;" title="${this.escapeHtml(src.url)}">
              ${this.escapeHtml(src.url)}
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-shrink: 0;">
            <button class="btn btn-sm btn-source-toggle ${isEnabled ? 'btn-toggle-on' : 'btn-toggle-off'}" data-action="toggle-source" data-id="${this.escapeHtml(src.id)}" title="${isEnabled ? (isEn ? 'Disable Source' : 'Desativar Fonte') : (isEn ? 'Enable Source' : 'Ativar Fonte')}">
              <span class="toggle-switch-slider"></span>
              <span class="toggle-switch-label">${isEnabled ? (isEn ? 'Enabled' : 'Ativa') : (isEn ? 'Disabled' : 'Desativada')}</span>
            </button>
            <button class="btn btn-secondary btn-sm" data-action="sync-source" data-id="${this.escapeHtml(src.id)}" title="${isEn ? 'Sync Source' : 'Sincronizar Fonte'}">${azIcon('refresh', 13)}</button>
            <button class="btn btn-danger btn-sm" data-action="delete-source" data-id="${this.escapeHtml(src.id)}" title="${isEn ? 'Remove Source' : 'Remover Fonte'}">${azIcon('trash', 13)}</button>
          </div>
        </div>
      `;
    });
    this.dom.cfgSourcesList.innerHTML = html;
  }

GameLinkerApp.prototype.handleAddSourceByUrl = async function(url, name, suggestedFileName = null) {
    const targetUrl = (url || this.dom.newSourceUrl.value || '').trim();
    let targetName = (name || this.dom.newSourceName.value || '').trim();
    const isEn = this.currentLang === 'en-US';

    if (!targetUrl) {
      this.showToast(isEn ? 'Please enter a valid JSON URL.' : 'Por favor, informe a URL do JSON da fonte.', 'error');
      if (this.dom.newSourceUrl) this.dom.newSourceUrl.focus();
      return;
    }

    const btn = this.dom.btnAddSource;
    const originalBtnText = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner" style="width: 14px; height: 14px; border-width: 2px;"></span> ${isEn ? 'Adding...' : 'Adicionando...'}`;
    }

    try {
      this.showToast(isEn ? 'Checking and downloading source...' : 'A verificar e baixar fonte...', 'info');

      const resp = await apiFetch('/api/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl, name: targetName })
      });

      const data = await resp.json();

      // Caso o Cloudflare Turnstile exija validação pelo navegador
      if (data.cloudflare) {
        this.promptCloudflareChallenge(targetUrl, targetName, data.suggestedFileName || suggestedFileName);
        return;
      }

      if (!resp.ok || !data.success) {
        throw new Error(data.error || (isEn ? 'Error adding source.' : 'Erro ao adicionar fonte.'));
      }

      this.showToast(data.message || (isEn ? `Source added successfully! (${data.totalGames || ''} games)` : `Fonte adicionada com sucesso! (${data.totalGames || ''} jogos)`), 'success');
      if (this.dom.newSourceUrl) this.dom.newSourceUrl.value = '';
      if (this.dom.newSourceName) this.dom.newSourceName.value = '';

      await this.loadSourcesList();
      await this.loadData();
      this.renderSourcesListInModal();
      this.renderSourcesInSettings();
      this.scheduleGoogleAccountPush?.();
    } catch (err) {
      console.error(err);
      this.showToast(err.message || (isEn ? 'Failed to add source.' : 'Falha ao adicionar fonte.'), 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = originalBtnText;
      }
    }
  }

  GameLinkerApp.prototype.promptCloudflareChallenge = function(url, name, suggestedFileName) {
    const isEn = this.currentLang === 'en-US';
    const modal = document.getElementById('cloudflare-challenge-modal');
    const displayName = name || (url.split('/').pop().replace(/\.json$/i, '')) || 'Fonte Externa';
    const fileName = suggestedFileName || (url.split('/').pop().endsWith('.json') ? url.split('/').pop() : 'source.json');

    this.activeCloudflareChallenge = {
      url,
      name: displayName,
      fileName,
      startTime: Date.now(),
      pollInterval: null
    };

    if (!modal) {
      return this.showCloudflareAssist(url, displayName, fileName);
    }

    const nameEl = document.getElementById('cf-source-name-display');
    if (nameEl) nameEl.textContent = displayName;

    const stagePrompt = document.getElementById('cf-prompt-stage');
    const stageListening = document.getElementById('cf-listening-stage');
    if (stagePrompt) stagePrompt.classList.remove('hidden');
    if (stageListening) stageListening.classList.add('hidden');

    const statusEl = document.getElementById('cf-live-status-text');
    if (statusEl) {
      statusEl.style.color = '#38bdf8';
      statusEl.textContent = isEn ? 'Monitoring Downloads folder... (0s)' : 'A monitorizar a pasta Downloads... (0s)';
    }

    modal.classList.toggle('in-bigpicture', !!this.bigPictureActive);
    modal.classList.remove('hidden');
  }

  GameLinkerApp.prototype.startCloudflareChallengeSession = function() {
    if (!this.activeCloudflareChallenge) return;
    const challenge = this.activeCloudflareChallenge;
    const isEn = this.currentLang === 'en-US';

    // 1. Abre a URL no navegador externo padrão para o utilizador resolver o desafio
    this.openExternalUrl(challenge.url);

    // 2. Transição visual para a tela de escuta do radar
    const stagePrompt = document.getElementById('cf-prompt-stage');
    const stageListening = document.getElementById('cf-listening-stage');
    if (stagePrompt) stagePrompt.classList.add('hidden');
    if (stageListening) stageListening.classList.remove('hidden');

    this.showToast(
      isEn
        ? 'Link opened in browser. Pass the check to import automatically!'
        : 'Link aberto no navegador. Passa o desafio para importar automaticamente!',
      'info'
    );

    // 3. Inicia o loop de auto-detecção em tempo real
    if (challenge.pollInterval) clearInterval(challenge.pollInterval);
    challenge.startTime = Date.now();
    const statusEl = document.getElementById('cf-live-status-text');

    challenge.pollInterval = setInterval(async () => {
      const elapsedSecs = Math.round((Date.now() - challenge.startTime) / 1000);
      if (statusEl) {
        statusEl.textContent = isEn
          ? `Monitoring Downloads folder... (${elapsedSecs}s)`
          : `A monitorizar a pasta Downloads... (${elapsedSecs}s)`;
      }

      try {
        const resp = await apiFetch('/api/sources/detect-downloads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: challenge.fileName,
            url: challenge.url,
            name: challenge.name
          })
        });

        const data = await resp.json();
        if (resp.ok && data.success) {
          clearInterval(challenge.pollInterval);
          challenge.pollInterval = null;

          if (statusEl) {
            statusEl.style.color = '#34d399';
            statusEl.textContent = isEn ? 'Source detected and imported!' : 'Fonte detetada e importada!';
          }

          this.showToast(
            isEn
              ? `Cloudflare challenge passed! Source "${challenge.name}" added (${data.totalGames || ''} games).`
              : `Desafio superado! Fonte "${challenge.name}" adicionada (${data.totalGames || ''} jogos).`,
            'success'
          );

          // Fecha tudo automaticamente após 600ms
          setTimeout(async () => {
            this.closeCloudflareChallengeModal();
            await this.loadSourcesList();
            await this.loadData();
            this.renderSourcesListInModal();
            this.renderSourcesInSettings();
          }, 600);
        }
      } catch (e) {
        // Ignora erros transitórios
      }

      // Timeout de 120 segundos
      if (elapsedSecs >= 120) {
        clearInterval(challenge.pollInterval);
        challenge.pollInterval = null;
        if (statusEl) {
          statusEl.style.color = '#f59e0b';
          statusEl.textContent = isEn
            ? 'Timed out waiting. If you copied the JSON, click "Paste JSON".'
            : 'Tempo limite atingido. Se copiaste o JSON, clica em "Colar JSON".';
        }
      }
    }, 1200);
  }

  GameLinkerApp.prototype.closeCloudflareChallengeModal = function() {
    const modal = document.getElementById('cloudflare-challenge-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('in-bigpicture');
    }
    if (this.activeCloudflareChallenge && this.activeCloudflareChallenge.pollInterval) {
      clearInterval(this.activeCloudflareChallenge.pollInterval);
      this.activeCloudflareChallenge.pollInterval = null;
    }
  }

GameLinkerApp.prototype.showCloudflareAssist = function(url, name, suggestedFileName) {
    const isEn = this.currentLang === 'en-US';
    const card = document.getElementById('cloudflare-helper-card');
    const fileName = suggestedFileName || (url.split('/').pop().endsWith('.json') ? url.split('/').pop() : 'source.json');

    // Abre o link oficial no navegador externo padrão para o Cloudflare validar
    this.openExternalUrl(url);

    this.activeCloudflareSource = { url, name, fileName };

    if (card) {
      card.classList.remove('hidden');
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });

      const statusBox = document.getElementById('cf-helper-status');
      if (statusBox) {
        statusBox.className = 'cf-helper-status hidden';
        statusBox.textContent = '';
      }
    }

    this.showToast(
      isEn
        ? `Link opened in browser. Save it (Ctrl+S) and click "Detect from Downloads"!`
        : `Link aberto no navegador. Salva o ficheiro (Ctrl+S) e clica em "Detetar do Downloads"!`,
      'info'
    );
  }

GameLinkerApp.prototype.handleDetectFromDownloads = async function() {
    const active = this.activeCloudflareSource || {};
    const isEn = this.currentLang === 'en-US';
    const statusBox = document.getElementById('cf-helper-status');

    this.showToast(isEn ? 'Checking Downloads folder...' : 'A verificar pasta Downloads...', 'info');

    try {
      const res = await apiFetch('/api/sources/detect-downloads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: active.fileName,
          url: active.url,
          name: active.name
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        if (statusBox) {
          statusBox.className = 'cf-helper-status error';
          statusBox.textContent = data.error || (isEn ? 'File not found in Downloads folder yet.' : 'Ficheiro ainda não encontrado na pasta Downloads.');
          statusBox.classList.remove('hidden');
        }
        this.showToast(data.error || (isEn ? 'File not found in Downloads folder.' : 'Ficheiro ainda não encontrado.'), 'warning');
        return;
      }

      if (statusBox) {
        statusBox.className = 'cf-helper-status success';
        statusBox.textContent = isEn
          ? `Detected "${data.detectedFile}"! Imported ${data.source ? data.source.gameCount : ''} games.`
          : `Ficheiro "${data.detectedFile}" detetado! Importados ${data.source ? data.source.gameCount : ''} jogos.`;
        statusBox.classList.remove('hidden');
      }

      this.showToast(isEn ? `Source "${data.source?.name}" imported successfully!` : `Fonte "${data.source?.name}" importada com sucesso!`, 'success');

      setTimeout(() => {
        const card = document.getElementById('cloudflare-helper-card');
        if (card) card.classList.add('hidden');
      }, 2500);

      await this.loadSourcesList();
      await this.loadData();
      this.renderSourcesListInModal();
      this.renderSourcesInSettings();
      this.scheduleGoogleAccountPush?.();
    } catch (err) {
      console.error(err);
      if (statusBox) {
        statusBox.className = 'cf-helper-status error';
        statusBox.textContent = err.message;
        statusBox.classList.remove('hidden');
      }
      this.showToast(err.message, 'error');
    }
  }

GameLinkerApp.prototype.handlePasteFromClipboard = async function() {
    const isEn = this.currentLang === 'en-US';
    try {
      const text = await navigator.clipboard.readText();
      if (!text || (!text.includes('downloads') && !text.includes('games') && !text.includes('name'))) {
        this.showToast(isEn ? 'Clipboard does not contain valid JSON.' : 'A área de transferência não contém um JSON de catálogo válido.', 'warning');
        return;
      }
      const active = this.activeCloudflareChallenge || this.activeCloudflareSource || {};
      await this.handleImportJsonText(text, active.name || 'Fonte Importada');
      this.closeCloudflareChallengeModal();
      const card = document.getElementById('cloudflare-helper-card');
      if (card) card.classList.add('hidden');
    } catch (err) {
      this.showToast(isEn ? 'Failed to read clipboard.' : 'Falha ao ler área de transferência.', 'error');
    }
  }

GameLinkerApp.prototype.handleImportJsonText = async function(jsonText, name, options = {}) {
    const silent = !!(options && options.silent);
    try {
      if (!silent) this.showToast('Importando dados...');
      const resp = await apiFetch('/api/sources/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonText, name })
      });

      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || 'Falha ao importar.');

      if (!silent) {
        this.showToast(data.message || 'Fonte importada com sucesso!', 'success');
        await this.loadSourcesList();
        await this.loadData();
        this.renderSourcesListInModal();
        this.renderSourcesInSettings?.();
      }
      return data;
    } catch (err) {
      console.error(err);
      if (!silent) this.showToast(err.message || 'Erro ao importar JSON.', 'error');
      return { success: false, error: err.message || 'Erro ao importar JSON.' };
    }
  }

GameLinkerApp.prototype.handleToggleSource = async function(sourceId) {
    const isEn = this.currentLang === 'en-US';
    const src = (this.sources || []).find(s => s.id === sourceId);
    if (src) {
      src.enabled = src.enabled === false ? true : false;
      this.renderSourcesInSettings();
      this.showToast(src.enabled ? (isEn ? `Source "${src.name}" enabled.` : `Fonte "${src.name}" ativada.`) : (isEn ? `Source "${src.name}" disabled.` : `Fonte "${src.name}" desativada.`), 'info');
    }

    try {
      const resp = await apiFetch(`/api/sources/${sourceId}/toggle`, { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        if (src) {
          src.enabled = src.enabled === false ? true : false;
          this.renderSourcesInSettings();
        }
        throw new Error(data.error || 'Falha ao alterar fonte.');
      }

      await this.loadSourcesList();
      this.renderSourcesInSettings();
      this.scheduleGoogleAccountPush?.();
    } catch (err) {
      console.error(err);
      this.showToast(isEn ? 'Error toggling source state.' : 'Erro ao alternar status da fonte.', 'error');
    }
  }

GameLinkerApp.prototype.handleSyncSingleSource = async function(sourceId) {
    this.showToast('Sincronizando fonte...');
    try {
      const resp = await apiFetch(`/api/sources/${sourceId}/sync`, { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || 'Falha ao atualizar fonte.');

      await this.loadSourcesList();
      await this.loadData();
      this.renderSourcesListInModal();
      this.renderSourcesInSettings();
      this.scheduleGoogleAccountPush?.();
      this.showToast(data.message || 'Fonte sincronizada com sucesso!', 'success');
    } catch (err) {
      console.error(err);
      this.showToast(err.message || 'Erro ao sincronizar fonte.', 'error');
    }
  }

GameLinkerApp.prototype.handleDeleteSource = async function(sourceId) {
    const isEn = this.currentLang === 'en-US';
    const src = this.sources.find(s => s.id === sourceId);
    const name = src ? src.name : (isEn ? 'this source' : 'esta fonte');
    const ok = await this.showConfirmModal({
      title: isEn ? 'Remove Source' : 'Excluir Fonte',
      message: isEn ? `Are you sure you want to remove "${name}"?` : `Tem a certeza que deseja excluir a fonte "${name}"?`,
      confirmText: isEn ? 'Yes, remove' : 'Sim, excluir',
      cancelText: isEn ? 'No' : 'Não',
      danger: true,
      iconName: 'trash'
    });
    if (!ok) return;

    try {
      const resp = await apiFetch(`/api/sources/${sourceId}`, { method: 'DELETE' });
      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || 'Falha ao excluir fonte.');

      await this.loadSourcesList();
      await this.loadData();
      this.renderSourcesListInModal();
      this.renderSourcesInSettings();
      this.scheduleGoogleAccountPush?.();
      this.showToast(isEn ? `Source "${name}" removed.` : `Fonte "${name}" excluída.`, 'success');
    } catch (err) {
      console.error(err);
      this.showToast(err.message || 'Erro ao excluir fonte.', 'error');
    }
  }

GameLinkerApp.prototype.handleDeleteAllSources = async function() {
    const isEn = this.currentLang === 'en-US';
    const count = (this.sources || []).length;
    if (count === 0) {
      this.showToast(isEn ? 'There are no sources to remove.' : 'Não existem fontes para apagar.', 'info');
      return;
    }
    const ok = await this.showConfirmModal({
      title: isEn ? 'Delete All Sources' : 'Apagar Todas as Fontes',
      message: isEn
        ? `Are you sure you want to delete ALL ${count} registered sources and clear the catalog?`
        : `Tem a certeza que deseja apagar TODAS as ${count} fontes cadastradas e limpar o catálogo?`,
      confirmText: isEn ? 'Yes, delete all' : 'Sim, apagar todas',
      cancelText: isEn ? 'No' : 'Não',
      danger: true,
      iconName: 'trash'
    });
    if (!ok) return;

    try {
      const resp = await apiFetch('/api/sources', { method: 'DELETE' });
      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || 'Falha ao apagar todas as fontes.');

      await this.loadSourcesList();
      await this.loadData();
      this.renderSourcesListInModal();
      this.renderSourcesInSettings();
      this.scheduleGoogleAccountPush?.();
      this.showToast(isEn ? 'All sources deleted successfully.' : 'Todas as fontes foram apagadas com sucesso.', 'success');
    } catch (err) {
      console.error(err);
      this.showToast(err.message || 'Erro ao apagar fontes.', 'error');
    }
  }

GameLinkerApp.prototype.handleAddSourceFromSettings = async function() {
    if (!this.dom.cfgSourceUrlInput) return;
    const url = this.dom.cfgSourceUrlInput.value.trim();
    if (!url) {
      this.showToast(this.currentLang === 'en-US' ? 'Please enter a valid JSON URL.' : 'Por favor insira uma URL JSON válida.', 'warning');
      return;
    }
    const btn = this.dom.btnCfgAddSourceUrl;
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '⏳ ...';
    }
    try {
      await this.handleAddSourceByUrl(url, '');
      this.dom.cfgSourceUrlInput.value = '';
      this.renderSourcesInSettings();
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  }

GameLinkerApp.prototype.handleSyncAllSources = async function() {
    const isEn = this.currentLang === 'en-US';
    this.showToast(isEn ? 'Syncing all sources...' : 'Sincronizando todas as fontes...', 'info');
    await this.syncRemoteData();
    this.renderSourcesInSettings();
  }

GameLinkerApp.prototype.renderRecommendedSources = function() {
    if (this.dom.recommendedSourcesGrid) {
      this.dom.recommendedSourcesGrid.innerHTML = '';
    }
  }
