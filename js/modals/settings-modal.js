/**
 * AZMEUS - Settings & Sources Configuration Modal
 */

GameLinkerApp.prototype.openSettingsModal = function(defaultTab = 'tab-cfg-general') {
    if (!this.dom.settingsModal) return;
    if (this.dom.cfgDownloadDir) this.dom.cfgDownloadDir.value = this.settings.downloadDir || '';
    if (this.dom.cfgCloseOnLaunch) this.dom.cfgCloseOnLaunch.checked = !!this.settings.closeOnLaunch;
    if (this.dom.cfgLanguage) this.dom.cfgLanguage.value = this.settings.language || 'en-US';
    if (this.dom.cfgTheme) this.dom.cfgTheme.value = this.settings.theme || 'oled';

    if (this.dom.cfgEmuPs1) this.dom.cfgEmuPs1.value = this.settings.emulators?.ps1 || '';
    if (this.dom.cfgEmuPs2) this.dom.cfgEmuPs2.value = this.settings.emulators?.ps2 || '';
    if (this.dom.cfgEmuPs3) this.dom.cfgEmuPs3.value = this.settings.emulators?.ps3 || '';
    if (this.dom.cfgEmuSwitch) this.dom.cfgEmuSwitch.value = this.settings.emulators?.switch || '';
    if (this.dom.cfgEmuSnes) this.dom.cfgEmuSnes.value = this.settings.emulators?.snes || '';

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
    this.settings.language = this.dom.cfgLanguage ? this.dom.cfgLanguage.value : 'en-US';
    this.settings.theme = this.dom.cfgTheme ? this.dom.cfgTheme.value : 'oled';

    this.settings.emulators = {
      ps1: this.dom.cfgEmuPs1 ? this.dom.cfgEmuPs1.value.trim() : '',
      ps2: this.dom.cfgEmuPs2 ? this.dom.cfgEmuPs2.value.trim() : '',
      ps3: this.dom.cfgEmuPs3 ? this.dom.cfgEmuPs3.value.trim() : '',
      switch: this.dom.cfgEmuSwitch ? this.dom.cfgEmuSwitch.value.trim() : '',
      snes: this.dom.cfgEmuSnes ? this.dom.cfgEmuSnes.value.trim() : ''
    };

    this.saveSettings(this.settings);
    const msg = this.currentLang === 'en-US' ? 'Preferences saved successfully! ⚙️' : 'Configurações salvas com sucesso! ⚙️';
    this.showToast(msg, 'success');
  }

GameLinkerApp.prototype.openSourcesModal = function(defaultTabId = null) {
    this.renderSourcesListInModal();
    this.renderRecommendedSources();
    this.loadAndRenderHydraSources();

    if (defaultTabId) {
      const tabBtn = this.dom.sourcesModal.querySelector(`.tab-btn[data-tab="${defaultTabId}"]`);
      if (tabBtn) tabBtn.click();
    }

    this.dom.sourcesModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

GameLinkerApp.prototype.closeSourcesModal = function() {
    this.dom.sourcesModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

GameLinkerApp.prototype.renderSourcesListInModal = function() {
    if (!this.sources || this.sources.length === 0) {
      this.dom.sourcesListContainer.innerHTML = `
        <p style="color: var(--text-muted); font-size: 0.9rem; padding: 1rem 0;">
          Nenhuma fonte ativa. Adicione uma das fontes recomendadas ou insira uma URL/arquivo acima!
        </p>
      `;
      return;
    }

    let html = '';
    const isEn = this.currentLang === 'en-US';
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
                <span>🔄</span> Atualizar
              </button>
            ` : ''}
            <button class="btn btn-danger btn-sm" data-action="delete-source" data-id="${src.id}" title="Excluir esta fonte">
              <span>🗑️</span> Excluir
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
              ${isEnabled ? '<span class="status-pill status-pill-active">🟢 ' + (isEn ? 'Active' : 'Ativa') + '</span>' : '<span class="status-pill status-pill-disabled">⚪ ' + (isEn ? 'Disabled' : 'Desativada') + '</span>'}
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
            <button class="btn btn-secondary btn-sm" data-action="sync-source" data-id="${this.escapeHtml(src.id)}" title="${isEn ? 'Sync Source' : 'Sincronizar Fonte'}">🔄</button>
            <button class="btn btn-danger btn-sm" data-action="delete-source" data-id="${this.escapeHtml(src.id)}" title="${isEn ? 'Remove Source' : 'Remover Fonte'}">🗑️</button>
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
      this.loadAndRenderHydraSources();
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

    modal.classList.remove('hidden');
  }

  GameLinkerApp.prototype.startCloudflareChallengeSession = function() {
    if (!this.activeCloudflareChallenge) return;
    const challenge = this.activeCloudflareChallenge;
    const isEn = this.currentLang === 'en-US';

    // 1. Abre a URL no navegador externo padrão para o utilizador resolver o desafio
    window.open(challenge.url, '_blank');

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
            statusEl.textContent = isEn ? '✓ Source detected and imported!' : '✓ Fonte detetada e importada!';
          }

          this.showToast(
            isEn
              ? `🎉 Cloudflare challenge passed! Source "${challenge.name}" added (${data.totalGames || ''} games).`
              : `🎉 Desafio superado! Fonte "${challenge.name}" adicionada (${data.totalGames || ''} jogos).`,
            'success'
          );

          // Fecha tudo automaticamente após 600ms
          setTimeout(async () => {
            this.closeCloudflareChallengeModal();
            await this.loadSourcesList();
            await this.loadData();
            this.renderSourcesListInModal();
            this.renderSourcesInSettings();
            this.loadAndRenderHydraSources();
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
    if (modal) modal.classList.add('hidden');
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
    window.open(url, '_blank');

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
          ? `✓ Detected "${data.detectedFile}"! Imported ${data.source ? data.source.gameCount : ''} games.`
          : `✓ Ficheiro "${data.detectedFile}" detetado! Importados ${data.source ? data.source.gameCount : ''} jogos.`;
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
      this.loadAndRenderHydraSources();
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

GameLinkerApp.prototype.loadAndRenderHydraSources = async function(forceRefresh = false) {
    const container = document.getElementById('hydra-sources-grid');
    const loading = document.getElementById('hydra-loading');
    if (!container) return;

    const isEn = this.currentLang === 'en-US';
    if (loading) loading.classList.remove('hidden');

    try {
      const url = `/api/hydra/sources${forceRefresh ? '?refresh=true' : ''}`;
      const res = await apiFetch(url);
      const data = await res.json();

      if (loading) loading.classList.add('hidden');

      if (!res.ok || !data.success || !Array.isArray(data.sources)) {
        throw new Error(data.error || 'Erro ao consultar Hydra Library');
      }

      const sources = data.sources;
      if (sources.length === 0) {
        container.innerHTML = `
          <p style="color: var(--text-muted); font-size: 0.9rem; padding: 2rem; text-align: center;">
            ${isEn ? 'No trusted sources found at library.hydra.wiki.' : 'Nenhuma fonte com selo Trusted encontrada no library.hydra.wiki.'}
          </p>
        `;
        return;
      }

      let html = '';
      sources.forEach(src => {
        const isAlreadyAdded = (this.sources || []).some(s => s.url && s.url.toLowerCase() === src.url.toLowerCase());
        const countFormatted = (src.gamesCount || 0).toLocaleString(isEn ? 'en-US' : 'pt-BR');

        html += `
          <div class="suggestion-card" data-hydra-id="${src.id}">
            <div class="sugg-header">
              <span class="sugg-title">${this.escapeHtml(src.title)}</span>
              <span class="tag-badge" style="background: rgba(16, 185, 129, 0.15); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.35);">
                🛡️ Trusted • ${countFormatted} ${isEn ? 'games' : 'jogos'}
              </span>
            </div>
            <p class="sugg-desc">${this.escapeHtml(src.description || (isEn ? 'Verified community repository from Hydra Library.' : 'Repositório verificado da comunidade Hydra.'))}</p>
            <div class="suggestion-actions">
              ${isAlreadyAdded ? `
                <span class="tag-badge format">✓ ${isEn ? 'Already Added' : 'Já Adicionada'}</span>
              ` : `
                <button class="btn btn-primary btn-sm btn-quick-add" 
                        data-url="${this.escapeHtml(src.url)}" 
                        data-name="${this.escapeHtml(src.title)}" 
                        data-suggested-file="${this.escapeHtml(src.suggestedFileName || 'source.json')}">
                  ➕ ${isEn ? 'Add Source' : 'Adicionar Fonte'}
                </button>
              `}
              <a href="${this.escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" title="${isEn ? 'Open JSON link directly in browser' : 'Abrir link direto do JSON no navegador'}">
                🌐 ${isEn ? 'Open Link' : 'Abrir Link'}
              </a>
              <button class="btn btn-secondary btn-sm" data-action="copy-hydra-url" data-url="${this.escapeHtml(src.url)}" title="${isEn ? 'Copy URL to clipboard' : 'Copiar URL para a área de transferência'}">
                📋
              </button>
            </div>
          </div>
        `;
      });

      container.innerHTML = html;
    } catch (err) {
      if (loading) loading.classList.add('hidden');
      console.error('[Hydra Sources Error]', err);
      container.innerHTML = `
        <div style="padding: 2rem; text-align: center; color: var(--text-muted); grid-column: 1 / -1;">
          <p style="color: #f87171; font-weight: 600; margin-bottom: 0.5rem;">
            ${isEn ? 'Failed to fetch sources from library.hydra.wiki' : 'Falha ao conectar à Hydra Library'}
          </p>
          <p style="font-size: 0.85rem; margin-bottom: 1rem;">${this.escapeHtml(err.message)}</p>
          <button class="btn btn-secondary btn-sm" onclick="app.loadAndRenderHydraSources(true)">
            🔄 ${isEn ? 'Try Again' : 'Tentar Novamente'}
          </button>
        </div>
      `;
    }
  }

GameLinkerApp.prototype.handleImportJsonText = async function(jsonText, name) {
    try {
      this.showToast('Importando dados...');
      const resp = await apiFetch('/api/sources/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonText, name })
      });

      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || 'Falha ao importar.');

      this.showToast(data.message || 'Fonte importada com sucesso!', 'success');
      await this.loadSourcesList();
      await this.loadData();
      this.renderSourcesListInModal();
    } catch (err) {
      console.error(err);
      this.showToast(err.message || 'Erro ao importar JSON.', 'error');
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
      this.showToast(data.message || 'Fonte sincronizada com sucesso!', 'success');
    } catch (err) {
      console.error(err);
      this.showToast(err.message || 'Erro ao sincronizar fonte.', 'error');
    }
  }

GameLinkerApp.prototype.handleDeleteSource = async function(sourceId) {
    const src = this.sources.find(s => s.id === sourceId);
    const name = src ? src.name : 'esta fonte';
    if (!confirm(`Tem certeza que deseja excluir a fonte "${name}"?`)) return;

    try {
      const resp = await apiFetch(`/api/sources/${sourceId}`, { method: 'DELETE' });
      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || 'Falha ao excluir fonte.');

      await this.loadSourcesList();
      await this.loadData();
      this.renderSourcesListInModal();
      this.renderSourcesInSettings();
      this.showToast(`Fonte "${name}" excluída.`);
    } catch (err) {
      console.error(err);
      this.showToast(err.message || 'Erro ao excluir fonte.', 'error');
    }
  }

GameLinkerApp.prototype.handleAddSourceFromSettings = async function() {
    if (!this.dom.cfgSourceUrlInput) return;
    const url = this.dom.cfgSourceUrlInput.value.trim();
    if (!url) {
      this.showToast(this.currentLang === 'en-US' ? 'Please enter a valid JSON URL.' : 'Por favor insira uma URL JSON válida.', 'warning');
      return;
    }
    await this.handleAddSourceByUrl(url, '');
    this.dom.cfgSourceUrlInput.value = '';
    this.renderSourcesInSettings();
  }

GameLinkerApp.prototype.handleSyncAllSources = async function() {
    const isEn = this.currentLang === 'en-US';
    this.showToast(isEn ? 'Syncing all sources...' : 'Sincronizando todas as fontes...', 'info');
    await this.syncRemoteData();
    this.renderSourcesInSettings();
  }

GameLinkerApp.prototype.renderRecommendedSources = function() {
    let html = '';
    RECOMMENDED_SOURCES.forEach(src => {
      const isAlreadyAdded = this.sources.some(s => s.url && s.url.toLowerCase() === src.url.toLowerCase());
      const isHydra = src.type === 'hydra';

      html += `
        <div class="suggestion-card">
          <div class="sugg-header">
            <span class="sugg-title">${this.escapeHtml(src.name)}</span>
            <span class="sugg-badge">${this.escapeHtml(src.badge)}</span>
          </div>
          <p class="sugg-desc">${this.escapeHtml(src.desc)}</p>
          <div class="suggestion-actions">
            ${isAlreadyAdded ? `
              <span class="tag-badge format">✓ Já Adicionada</span>
            ` : `
              <button class="btn btn-primary btn-sm btn-quick-add" data-url="${this.escapeHtml(src.url)}" data-name="${this.escapeHtml(src.name)}">
                ➕ Adicionar
              </button>
            `}
            ${isHydra ? `
              <a href="${this.escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" title="Abrir link no navegador para salvar com Ctrl+S">
                🌐 Abrir Fonte
              </a>
            ` : ''}
          </div>
        </div>
      `;
    });
    this.dom.recommendedSourcesGrid.innerHTML = html;
  }
