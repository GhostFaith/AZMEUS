/**
 * AZMEUS - Downloads & Queue Management View
 */

GameLinkerApp.prototype.getNetworkBandwidthStats = function(pushSample = false) {
    const activeDirect = (this.downloads || []).filter(t => t.status === 'downloading' || t.status === 'connecting' || t.status === 'queued').length;
    const activeTorrents = (this.torrentTasks || []).filter(t => t.status === 'downloading' || t.status === 'connecting' || t.status === 'queued').length;
    const completedDirect = (this.downloads || []).filter(t => t.status === 'completed').length;
    const completedTorrents = (this.torrentTasks || []).filter(t => t.status === 'completed').length;
    const totalActive = activeDirect + activeTorrents;
    const totalCompleted = completedDirect + completedTorrents;

    let totalBytesPerSec = 0;
    (this.downloads || []).forEach(t => {
      if (t.status === 'downloading') {
        totalBytesPerSec += (Number(t.speed_bytes_per_sec || t.speed_bps || t.downloadSpeed || 0) || 0);
      }
    });
    (this.torrentTasks || []).forEach(t => {
      if (t.status === 'downloading') {
        totalBytesPerSec += (Number(t.downloadSpeed || t.speed_bps || t.speed_bytes_per_sec || 0) || 0);
      }
    });
    const speedMBs = totalBytesPerSec / (1024 * 1024);

    if (!Array.isArray(this._speedHistory)) this._speedHistory = new Array(60).fill(0);
    if (pushSample) {
      this._speedHistory.push(speedMBs);
      while (this._speedHistory.length > 60) this._speedHistory.shift();
    }
    const peakMBs = Math.max(0.1, ...this._speedHistory);
    const pts = this._speedHistory.map((v, idx) => {
      const x = (idx / Math.max(1, this._speedHistory.length - 1)) * 400;
      const y = 40 - Math.min(1, v / peakMBs) * 34;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

    return { totalActive, totalCompleted, speedMBs, peakMBs, pts };
  };

GameLinkerApp.prototype.updateLiveNetworkMetrics = function(pushSample = false) {
    const isEn = this.currentLang === 'en-US';
    const { totalActive, totalCompleted, speedMBs, peakMBs, pts } = this.getNetworkBandwidthStats(pushSample);

    // Always update global Topbar live net pill on every page
    const netSpeedEl = document.getElementById('topbar-net-speed');
    const netPillEl = document.getElementById('topbar-net-pill');
    if (netSpeedEl) netSpeedEl.textContent = `${speedMBs.toFixed(1)} MB/s`;
    if (netPillEl) netPillEl.classList.toggle('is-idle', totalActive === 0 && speedMBs < 0.05);

    // Update Downloads KPIs & 60s Sparkline via direct DOM when Downloads view/modal is open
    const activeEl = document.getElementById('dl-kpi-active');
    const speedEl = document.getElementById('dl-kpi-speed');
    const completedEl = document.getElementById('dl-kpi-completed');
    const peakEl = document.getElementById('dl-sparkline-peak');
    const polyEl = document.getElementById('dl-sparkline-polyline');
    const subEl = document.getElementById('dl-subtitle');

    if (activeEl) activeEl.textContent = String(totalActive);
    if (speedEl) speedEl.textContent = `${speedMBs.toFixed(1)} MB/s`;
    if (completedEl) completedEl.textContent = String(totalCompleted);
    if (peakEl) peakEl.textContent = `PEAK ${peakMBs.toFixed(1)} MB/s`;
    if (polyEl) polyEl.setAttribute('points', pts);
    if (subEl) subEl.textContent = `${totalActive} ${isEn ? 'in progress' : 'em andamento'} • ${totalCompleted} ${isEn ? 'completed' : 'concluídos'}`;
  };

GameLinkerApp.prototype.startGlobalLiveSpeedLoop = function() {
    if (this._liveSpeedTimer) clearTimeout(this._liveSpeedTimer);
    const tick = () => {
      const hasActive = (this.downloads || []).some(d => d.status === 'downloading' || d.status === 'queued' || d.status === 'connecting') ||
                        (this.torrentTasks || []).some(t => t.status === 'downloading' || t.status === 'queued' || t.status === 'connecting');
      const isViewVisible = this.currentView === 'downloads' || !document.getElementById('downloads-modal')?.classList.contains('hidden');
      const hasNonZeroHistory = Array.isArray(this._speedHistory) && this._speedHistory[this._speedHistory.length - 1] > 0;
      if (hasActive || isViewVisible || hasNonZeroHistory) {
        this.updateLiveNetworkMetrics(true);
        this._liveSpeedTimer = setTimeout(tick, 1000);
      } else {
        this._liveSpeedTimer = setTimeout(tick, 8000);
      }
    };
    this._liveSpeedTimer = setTimeout(tick, 1000);
  };

GameLinkerApp.prototype.renderDownloadsView = function(targetContainer) {
    const isEn = this.currentLang === 'en-US';
    const target = targetContainer || (this.bigPictureActive && document.getElementById('downloads-modal-body')) || this.dom.container;
    if (!target) return;

    const { totalActive, totalCompleted, speedMBs, peakMBs, pts } = this.getNetworkBandwidthStats(false);

    // Update topbar live net pill immediately
    const netSpeedEl = document.getElementById('topbar-net-speed');
    const netPillEl = document.getElementById('topbar-net-pill');
    if (netSpeedEl) netSpeedEl.textContent = `${speedMBs.toFixed(1)} MB/s`;
    if (netPillEl) netPillEl.classList.toggle('is-idle', totalActive === 0 && speedMBs < 0.05);

    let html = `
      <div class="downloads-section-header">
        <div class="downloads-header-info">
          <div class="downloads-icon-badge">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          </div>
          <div class="downloads-header-titles">
            <h2 class="downloads-title">${isEn ? 'Downloads & Queue Manager' : 'Gerenciador de Downloads & Fila'}</h2>
            <p id="dl-subtitle" class="downloads-subtitle">${totalActive} ${isEn ? 'in progress' : 'em andamento'} • ${totalCompleted} ${isEn ? 'completed' : 'concluídos'}</p>
          </div>
        </div>
        <div class="downloads-header-actions">
          <button id="btn-open-catalog-from-dl" class="btn btn-secondary btn-sm" data-action="goto-catalog">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
            <span>${isEn ? 'Explore Catalog' : 'Explorar Catálogo'}</span>
          </button>
        </div>
      </div>

      <div class="dl-kpi-grid">
        <div class="dl-kpi-card">
          <span class="dl-kpi-lbl">${isEn ? 'ACTIVE TRANSFERS' : 'TRANSFERÊNCIAS ATIVAS'}</span>
          <span id="dl-kpi-active" class="dl-kpi-val is-cyan">${totalActive}</span>
        </div>
        <div class="dl-kpi-card">
          <span class="dl-kpi-lbl">${isEn ? 'CURRENT SPEED' : 'VELOCIDADE ATUAL'}</span>
          <span id="dl-kpi-speed" class="dl-kpi-val is-green">${speedMBs.toFixed(1)} MB/s</span>
        </div>
        <div class="dl-kpi-card">
          <span class="dl-kpi-lbl">${isEn ? 'COMPLETED' : 'CONCLUÍDOS'}</span>
          <span id="dl-kpi-completed" class="dl-kpi-val">${totalCompleted}</span>
        </div>
        <div class="dl-kpi-card dl-sparkline-card">
          <div class="dl-sparkline-head">
            <span class="dl-kpi-lbl">${isEn ? 'NETWORK BANDWIDTH (60S)' : 'LARGURA DE BANDA (60S)'}</span>
            <span id="dl-sparkline-peak" class="dl-sparkline-peak">PEAK ${peakMBs.toFixed(1)} MB/s</span>
          </div>
          <svg class="dl-sparkline-svg" viewBox="0 0 400 44" preserveAspectRatio="none">
            <polyline id="dl-sparkline-polyline" fill="none" stroke="var(--accent-cyan)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
          </svg>
        </div>
      </div>
    `;

    const hasAnyDownloads = (this.downloads && this.downloads.length > 0) || (this.torrentTasks && this.torrentTasks.length > 0);

    if (!hasAnyDownloads) {
      html += `
        <div class="empty-state">
          <div class="empty-glow"></div>
          <div class="empty-icon-wrap">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          </div>
          <h2 class="empty-title">${isEn ? 'No Active Downloads' : 'Nenhum Download em Andamento'}</h2>
          <p class="empty-desc">
            ${isEn 
              ? 'You have not started any downloads yet. In the catalog, select any game and click "Download Torrent in Launcher" or "Download in Launcher" to start direct downloading.'
              : 'Você ainda não iniciou downloads. No catálogo, clique em qualquer jogo e selecione "Baixar Torrent no Launcher" para realizar o download nativo com fila e progresso em tempo real.'}
          </p>
          <button id="btn-empty-goto-catalog" class="btn btn-primary btn-lg" data-action="goto-catalog" style="margin-top: 1.5rem;">
            <span>${isEn ? 'Explore Game Catalog' : 'Explorar Catálogo de Jogos'}</span>
          </button>
        </div>
      `;
      target.innerHTML = html;
      const b1 = target.querySelector('#btn-empty-goto-catalog');
      if (b1) {
        b1.onclick = () => {
          if (this.bigPictureActive) {
            this.closeDownloadsModal();
            this.filterBigPictureCategory('all');
          } else {
            this.switchView('catalog');
          }
        };
      }
      const b2 = target.querySelector('#btn-open-catalog-from-dl');
      if (b2) {
        b2.onclick = () => {
          if (this.bigPictureActive) {
            this.closeDownloadsModal();
            this.filterBigPictureCategory('all');
          } else {
            this.switchView('catalog');
          }
        };
      }
      if (this.dom.paginationContainer) this.dom.paginationContainer.innerHTML = '';
      return;
    }

    let torrentList = this.torrentTasks || [];
    let directList = this.downloads || [];

    if (this.downloadsSearchQuery) {
      const q = this.downloadsSearchQuery.trim().toLowerCase();
      torrentList = torrentList.filter(t => (t.title && t.title.toLowerCase().includes(q)) || (t.infoHash && t.infoHash.toLowerCase().includes(q)));
      directList = directList.filter(t => (t.title && t.title.toLowerCase().includes(q)) || (t.file_name && t.file_name.toLowerCase().includes(q)));
    }

    if (this.downloadsSearchQuery && torrentList.length === 0 && directList.length === 0) {
      html += `
        <div class="empty-state">
          <div class="empty-icon-wrap">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </div>
          <h2 class="empty-title">${isEn ? 'No downloads match your search' : 'Nenhum download encontrado'}</h2>
          <p class="empty-desc">${isEn ? 'No tasks matching' : 'Nenhum item corresponde à busca'}: "${this.escapeHtml(this.downloadsSearchQuery)}"</p>
          <button class="btn btn-secondary btn-sm" onclick="app.clearDownloadsSearch()" style="margin-top: 1rem;">${isEn ? 'Clear Search' : 'Limpar Busca'}</button>
        </div>
      `;
      target.innerHTML = html;
      return;
    }

    html += `<div class="downloads-list">`;

    // 1. Torrents ativos / concluídos
    torrentList.forEach(task => {
      const isConnecting = task.status === 'connecting';
      const isDownloading = task.status === 'downloading' || isConnecting;
      const isPaused = task.status === 'paused';
      const isSeeding = task.status === 'seeding';
      const isCompleted = task.status === 'completed' || isSeeding;
      const isError = task.status === 'error';

      const downloadedStr = this.formatBytes(task.downloaded);
      const totalStr = task.total > 0 ? this.formatBytes(task.total) : (isEn ? 'Calculating...' : 'Calculando...');
      const speedMB = ((task.downloadSpeed || 0) / (1024 * 1024)).toFixed(2);
      const upSpeedMB = ((task.uploadSpeed || 0) / (1024 * 1024)).toFixed(2);
      const uploadedStr = this.formatBytes(task.uploaded || 0);
      const progress = isCompleted ? 100 : Math.min(100, Math.round((task.progress || 0) * 100));
      const peers = task.numPeers || 0;
      const eta = this.formatEta(task.timeRemaining);

      let statusPillClass = 'downloading';
      let statusLabel = isConnecting
        ? (isEn ? 'Searching torrent...' : 'A procurar torrent...')
        : (isEn ? `Downloading (${progress}%)` : `Baixando (${progress}%)`);
      if (isPaused) { statusPillClass = 'paused'; statusLabel = isEn ? 'Paused' : 'Pausado'; }
      else if (isSeeding) { statusPillClass = 'completed'; statusLabel = isEn ? `Seeding (UP ${upSpeedMB} MB/s)` : `Semeando (UP ${upSpeedMB} MB/s)`; }
      else if (isCompleted) { statusPillClass = 'completed'; statusLabel = isEn ? 'Completed' : 'Concluído'; }
      else if (isError) { statusPillClass = 'error'; statusLabel = isEn ? 'Error' : 'Erro'; }

      let speedPeersText = `${speedMB} MB/s • ${peers} peers • ${eta}`;
      if (isConnecting) {
        speedPeersText = isEn ? 'Searching peers and torrent metadata (DHT / Trackers)...' : 'A procurar peers e metadados do torrent (DHT / Trackers)...';
      } else if (isDownloading && speedMB === '0.00' && peers === 0) {
        speedPeersText = isEn ? 'Connecting to peers / Initializing...' : 'Conectando aos pares / Iniciando...';
      }

      const hashKey = task.infoHash || task.id;
      const cleanTitle = this.cleanGameTitle(task.title || '').toLowerCase().trim();
      const rawTitle = (task.title || '').toLowerCase().trim();
      const resolvedCover = task.cover_url || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle) || (this.library.find(i => this.cleanGameTitle(i.title || '').toLowerCase().trim() === cleanTitle)?.cover_url) || '';

      if (!resolvedCover && cleanTitle) {
        apiFetch(`/api/cover?title=${encodeURIComponent(cleanTitle)}`)
          .then(r => r.json())
          .then(data => {
            if (data && data.success && data.coverUrl) {
              this.clientCoverCache.set(cleanTitle, data.coverUrl);
              const img = document.querySelector(`#torrent-card-${hashKey} .download-task-thumb`);
              if (img) {
                img.src = data.coverUrl;
                img.style.display = 'block';
                const ph = img.parentElement?.querySelector('.download-task-thumb-placeholder');
                if (ph) ph.style.display = 'none';
              }
            }
          }).catch(() => {});
      }

      html += `
        <div class="download-task-card" id="torrent-card-${hashKey}">
          <div class="download-task-main-layout">
            <div class="download-task-thumb-wrap">
              ${resolvedCover 
                ? `<img class="download-task-thumb" src="${resolvedCover}" alt="${this.escapeHtml(task.title)}" onerror="this.style.display='none'; if (this.nextElementSibling) this.nextElementSibling.style.display='flex';">
                   <div class="download-task-thumb-placeholder" style="display:none;">${azIcon('gamepad', 22)}</div>`
                : `<img class="download-task-thumb" alt="${this.escapeHtml(task.title)}" style="display:none;" onerror="this.style.display='none';">
                   <div class="download-task-thumb-placeholder">${azIcon('gamepad', 22)}</div>`
              }
            </div>
            <div class="download-task-content">
              <div class="download-task-header">
                <div class="download-task-title-group">
                  <span class="status-indicator-dot ${statusPillClass}"></span>
                  <div style="min-width: 0;">
                    <h3 class="download-task-title" title="${this.escapeHtml(task.title)}">${this.escapeHtml(task.title)}</h3>
                    <span style="font-size: 0.75rem; color: var(--text-muted);">
                      Torrent P2P • ${task.platform ? task.platform.toUpperCase() : 'PC'} ${task.infoHash ? `• BTIH: ${task.infoHash.slice(0, 10)}...` : ''}
                    </span>
                  </div>
                </div>
                <span class="download-task-status-pill ${statusPillClass}">${statusLabel}</span>
              </div>

              <div class="download-progress-track">
                <div class="download-progress-fill ${isCompleted ? 'completed' : ''} ${(isConnecting || (isDownloading && task.total <= 0)) ? 'indeterminate' : ''}" style="width: ${(isConnecting || (isDownloading && task.total <= 0)) ? 100 : progress}%;"></div>
              </div>

              <div class="download-task-meta-row">
                <div>
                  ${isSeeding
                    ? `${isEn ? 'Seeding' : 'A semear'} • UP ${upSpeedMB} MB/s (${uploadedStr} ${isEn ? 'uploaded' : 'enviados'}) • ${peers} peers`
                    : (isCompleted 
                        ? `${isEn ? 'Finished size' : 'Tamanho final'}: ${downloadedStr} • ${this.escapeHtml(task.path || 'Downloads')}` 
                        : (isError
                            ? `<span style="color: var(--accent-danger);">${this.escapeHtml(task.error || (isEn ? 'Download failed' : 'Falha no download'))}</span>`
                            : (isConnecting ? speedPeersText : `${downloadedStr} ${isEn ? 'of' : 'de'} ${totalStr} • ${speedPeersText}`)))}
                </div>
                <div class="download-task-actions">
                  ${isDownloading ? `
                    <button class="btn btn-secondary btn-sm" onclick="app.pauseTorrent('${hashKey}')">${azIcon('pause', 12)} ${isEn ? 'Pause' : 'Pausar'}</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelTorrent('${hashKey}')">${azIcon('close', 12)} ${isEn ? 'Cancel' : 'Cancelar'}</button>
                  ` : ''}
                  ${isPaused ? `
                    <button class="btn btn-primary btn-sm" onclick="app.resumeTorrent('${hashKey}')">${azIcon('play', 12)} ${isEn ? 'Resume' : 'Continuar'}</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelTorrent('${hashKey}')">${azIcon('close', 12)} ${isEn ? 'Cancel' : 'Cancelar'}</button>
                  ` : ''}
                  ${isSeeding ? `
                    <button class="btn btn-secondary btn-sm" onclick="app.stopTorrentSeeding('${hashKey}')">${azIcon('pause', 12)} ${isEn ? 'Stop Seeding' : 'Parar Seeding'}</button>
                  ` : ''}
                  ${isCompleted ? `
                    ${/\.iso$/i.test(task.name || task.title || '') ? `<button class="btn btn-secondary btn-sm" onclick="app.mountDownloadIso('${hashKey}')">${azIcon('hardDrive', 12)} ${isEn ? 'Mount ISO' : 'Montar ISO'}</button>` : ''}
                    <button class="btn btn-secondary btn-sm" data-action="inspect-dl-link" data-task-id="${this.escapeHtml(hashKey)}" data-path="${this.escapeHtml(task.path || '')}">${azIcon('link', 12)} ${isEn ? 'Link Game' : 'Vincular'}</button>
                    <button class="btn btn-secondary btn-sm" data-action="open-folder" data-path="${this.escapeHtml(task.path || '')}">${isEn ? 'Open Folder' : 'Abrir Pasta'}</button>
                    <button class="btn btn-primary btn-sm" onclick="app.switchView('library')">${isEn ? 'View in Library' : 'Ver na Biblioteca'}</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelTorrent('${hashKey}', true)">${isEn ? 'Remove' : 'Remover'}</button>
                  ` : ''}
                  ${isError ? `
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelTorrent('${hashKey}', true)">${isEn ? 'Remove' : 'Remover'}</button>
                  ` : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    });

    // 2. Downloads diretos (DDL)
    directList.forEach(task => {
      const isDownloading = task.status === 'downloading';
      const isPaused = task.status === 'paused';
      const isCompleted = task.status === 'completed';
      const isError = task.status === 'error';

      const totalKnown = task.total_bytes > 0;
      const downloadedStr = this.formatBytes(task.downloaded_bytes);
      const totalStr = totalKnown ? this.formatBytes(task.total_bytes) : (isEn ? 'unknown size' : 'tamanho desconhecido');
      const speedMB = ((task.speed_bytes_per_sec || 0) / (1024 * 1024)).toFixed(2);
      const progress = totalKnown ? Math.min(100, Math.round(task.progress_percent || 0)) : 0;

      let statusPillClass = 'downloading';
      let statusLabel = totalKnown
        ? (isEn ? `Downloading (${progress}%)` : `Baixando (${progress}%)`)
        : (isEn ? `Downloading ${downloadedStr}` : `Baixando ${downloadedStr}`);
      if (isPaused) { statusPillClass = 'paused'; statusLabel = isEn ? 'Paused' : 'Pausado'; }
      else if (isCompleted) { statusPillClass = 'completed'; statusLabel = isEn ? 'Completed' : 'Concluído'; }
      else if (isError) { statusPillClass = 'error'; statusLabel = isEn ? 'Error' : 'Erro'; }

      const cleanTitle = this.cleanGameTitle(task.title || '').toLowerCase().trim();
      const rawTitle = (task.title || '').toLowerCase().trim();
      const resolvedCover = task.cover_url || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle) || (this.library.find(i => this.cleanGameTitle(i.title || '').toLowerCase().trim() === cleanTitle)?.cover_url) || '';

      if (!resolvedCover && cleanTitle) {
        apiFetch(`/api/cover?title=${encodeURIComponent(cleanTitle)}`)
          .then(r => r.json())
          .then(data => {
            if (data && data.success && data.coverUrl) {
              this.clientCoverCache.set(cleanTitle, data.coverUrl);
              const img = document.querySelector(`#task-card-${task.id} .download-task-thumb`);
              if (img) {
                img.src = data.coverUrl;
                img.style.display = 'block';
                const ph = img.parentElement?.querySelector('.download-task-thumb-placeholder');
                if (ph) ph.style.display = 'none';
              }
            }
          }).catch(() => {});
      }

      html += `
        <div class="download-task-card" id="task-card-${task.id}">
          <div class="download-task-main-layout">
            <div class="download-task-thumb-wrap">
              ${resolvedCover 
                ? `<img class="download-task-thumb" src="${resolvedCover}" alt="${this.escapeHtml(task.title)}" onerror="this.style.display='none'; if (this.nextElementSibling) this.nextElementSibling.style.display='flex';">
                   <div class="download-task-thumb-placeholder" style="display:none;">${azIcon('gamepad', 22)}</div>`
                : `<img class="download-task-thumb" alt="${this.escapeHtml(task.title)}" style="display:none;" onerror="this.style.display='none';">
                   <div class="download-task-thumb-placeholder">${azIcon('gamepad', 22)}</div>`
              }
            </div>
            <div class="download-task-content">
              <div class="download-task-header">
                <div class="download-task-title-group">
                  <span class="status-indicator-dot ${statusPillClass}"></span>
                  <div style="min-width: 0;">
                    <h3 class="download-task-title" title="${this.escapeHtml(task.title)}">${this.escapeHtml(task.title)}</h3>
                    <span style="font-size: 0.75rem; color: var(--text-muted);">${this.escapeHtml(task.file_name)}</span>
                  </div>
                </div>
                <span class="download-task-status-pill ${statusPillClass}">${statusLabel}</span>
              </div>

              <div class="download-progress-track">
                <div class="download-progress-fill ${isCompleted ? 'completed' : ''} ${(!totalKnown && isDownloading) ? 'indeterminate' : ''}" style="width: ${isCompleted ? 100 : (totalKnown ? progress : 0)}%;"></div>
              </div>

              <div class="download-task-meta-row">
                <div>
                  ${isCompleted
                    ? `${isEn ? 'Finished size' : 'Tamanho final'}: ${downloadedStr}`
                    : (isError
                        ? `<span style="color: var(--accent-danger);">${task.error_message || (isEn ? 'Download failed' : 'Falha no download')}</span>`
                        : (totalKnown
                            ? `${downloadedStr} ${isEn ? 'of' : 'de'} ${totalStr}${isDownloading ? ` • ${speedMB} MB/s` : ''}`
                            : `${downloadedStr}${isDownloading ? ` • ${speedMB} MB/s` : ''} • ${isEn ? 'unknown size' : 'tamanho desconhecido'}`))}
                </div>
                <div class="download-task-actions">
                  ${isDownloading ? `
                    <button class="btn btn-secondary btn-sm" onclick="app.pauseDownload('${task.id}')">${isEn ? 'Pause' : 'Pausar'}</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelDownload('${task.id}')">${isEn ? 'Cancel' : 'Cancelar'}</button>
                  ` : ''}
                  ${isPaused ? `
                    <button class="btn btn-primary btn-sm" onclick="app.resumeDownload('${task.id}')">${isEn ? 'Resume' : 'Continuar'}</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelDownload('${task.id}')">${isEn ? 'Cancel' : 'Cancelar'}</button>
                  ` : ''}
                  ${isCompleted ? `
                    ${/\.(zip|rar|7z|tar|gz|tgz)$/i.test(task.file_name || '') ? `<button class="btn btn-secondary btn-sm" onclick="app.extractDownloadTask('${task.id}')">${azIcon('package', 12)} ${isEn ? 'Extract' : 'Extrair'}</button>` : ''}
                    ${/\.iso$/i.test(task.file_name || '') ? `<button class="btn btn-secondary btn-sm" onclick="app.mountDownloadIso('${task.id}')">${azIcon('hardDrive', 12)} ${isEn ? 'Mount ISO' : 'Montar ISO'}</button>` : ''}
                    <button class="btn btn-secondary btn-sm" data-action="inspect-dl-link" data-task-id="${this.escapeHtml(task.id)}" data-path="${this.escapeHtml(task.extracted_dir || task.destination_path || '')}">${azIcon('link', 12)} ${isEn ? 'Link Game' : 'Vincular'}</button>
                    <button class="btn btn-secondary btn-sm" data-action="open-folder" data-path="${this.escapeHtml(task.destination_path || '')}">${isEn ? 'Open Folder' : 'Abrir Pasta'}</button>
                    <button class="btn btn-primary btn-sm" onclick="app.switchView('library')">${isEn ? 'View in Library' : 'Ver na Biblioteca'}</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelDownload('${task.id}', true)">${isEn ? 'Remove' : 'Remover'}</button>
                  ` : ''}
                  ${isError ? `
                    <button class="btn btn-ghost btn-sm" onclick="app.cancelDownload('${task.id}', true)">${isEn ? 'Remove' : 'Remover'}</button>
                  ` : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    });

    html += `</div>`;
    target.innerHTML = html;
    const btnCat = target.querySelector('#btn-open-catalog-from-dl');
    if (btnCat) {
      btnCat.onclick = () => {
        if (this.bigPictureActive) {
          this.closeDownloadsModal();
          this.filterBigPictureCategory('all');
        } else {
          this.switchView('catalog');
        }
      };
    }
    target.querySelectorAll('[data-action="open-folder"]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (btn.dataset.path) this.openFolder(btn.dataset.path);
      };
    });
    target.querySelectorAll('[data-action="inspect-dl-link"]').forEach(btn => {
      btn.onclick = async (e) => {
        e.stopPropagation();
        const tid = btn.dataset.taskId;
        const task = (this.downloads || []).find(t => t.id === tid) || (this.torrentTasks || []).find(t => (t.infoHash || t.id) === tid);
        if (task) {
          await this.inspectAndLinkDownload(task, btn.dataset.path || task.destination_path || task.path);
        }
      };
    });
    if (this.dom.paginationContainer) this.dom.paginationContainer.innerHTML = '';
  }

GameLinkerApp.prototype.openDownloadsModal = function() {
    const modal = document.getElementById('downloads-modal');
    const body = document.getElementById('downloads-modal-body');
    if (!modal || !body) return;
    if (this.bigPictureActive) {
      modal.classList.add('in-bigpicture');
      const crumbParent = modal.querySelector('.crumb-parent');
      if (crumbParent) crumbParent.textContent = 'Big Picture';
      const backText = document.querySelector('#downloads-modal-back-btn span');
      if (backText) backText.textContent = this.currentLang === 'en-US' ? 'Back to Big Picture' : 'Voltar ao Big Picture';
    } else {
      modal.classList.remove('in-bigpicture');
      const backText = document.querySelector('#downloads-modal-back-btn span');
      if (backText) backText.textContent = this.currentLang === 'en-US' ? 'Back' : 'Voltar';
    }
    this.renderDownloadsView(body);
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

GameLinkerApp.prototype.closeDownloadsModal = function() {
    const modal = document.getElementById('downloads-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('in-bigpicture');
    document.body.style.overflow = '';
  }

GameLinkerApp.prototype.clearDownloadsSearch = function() {
    this.downloadsSearchQuery = '';
    if (this.dom.searchInput) this.dom.searchInput.value = '';
    if (this.dom.btnClearSearch) this.dom.btnClearSearch.classList.add('hidden');
    const group = this.dom.searchInput ? this.dom.searchInput.closest('.search-input-group') : null;
    if (group) group.classList.remove('has-text');
    this.renderDownloadsView();
  }

GameLinkerApp.prototype.updateDownloadsViewLive = function() {
    const isModalOpen = !document.getElementById('downloads-modal')?.classList.contains('hidden');
    if (this.currentView !== 'downloads' && !isModalOpen) return;
    const isEn = this.currentLang === 'en-US';

    (this.torrentTasks || []).forEach(task => {
      const hashKey = task.infoHash || task.id;
      let card = document.getElementById(`torrent-card-${hashKey}`);
      if (!card) {
        this.renderDownloadsView();
        return;
      }
      const progress = Math.min(100, Math.round((task.progress || 0) * 100));
      const fill = card.querySelector('.download-progress-fill');
      if (fill) fill.style.width = `${progress}%`;

      const pill = card.querySelector('.download-task-status-pill');
      if (pill) {
        if (task.status === 'paused') {
          pill.className = 'download-task-status-pill paused';
          pill.textContent = isEn ? 'Paused' : 'Pausado';
        } else if (task.status === 'seeding') {
          const upMB = ((task.uploadSpeed || 0) / (1024 * 1024)).toFixed(2);
          pill.className = 'download-task-status-pill completed';
          pill.textContent = isEn ? `Seeding (UP ${upMB} MB/s)` : `Semeando (UP ${upMB} MB/s)`;
        } else if (task.status === 'completed') {
          pill.className = 'download-task-status-pill completed';
          pill.textContent = isEn ? 'Completed' : 'Concluído';
        } else if (task.status === 'error') {
          pill.className = 'download-task-status-pill error';
          pill.textContent = isEn ? 'Error' : 'Erro';
        } else {
          pill.className = 'download-task-status-pill downloading';
          pill.textContent = `${isEn ? 'Downloading' : 'Baixando'} (${progress}%)`;
        }
      }

      const meta = card.querySelector('.download-task-meta-row > div:first-child');
      if (meta && task.status === 'seeding') {
        const upMB = ((task.uploadSpeed || 0) / (1024 * 1024)).toFixed(2);
        const upStr = this.formatBytes(task.uploaded || 0);
        const peers = task.numPeers || 0;
        meta.textContent = `${isEn ? 'Seeding' : 'A semear'} • UP ${upMB} MB/s (${upStr} ${isEn ? 'uploaded' : 'enviados'}) • ${peers} peers`;
      } else if (meta && task.status !== 'completed') {
        const downloadedStr = this.formatBytes(task.downloaded);
        const totalStr = task.total > 0 ? this.formatBytes(task.total) : (isEn ? 'Calculating...' : 'Calculando...');
        const speedMB = ((task.downloadSpeed || 0) / (1024 * 1024)).toFixed(2);
        const peers = task.numPeers || 0;
        const eta = this.formatEta(task.timeRemaining);
        meta.textContent = `${downloadedStr} ${isEn ? 'of' : 'de'} ${totalStr} • ${speedMB} MB/s • ${peers} peers • ${eta}`;
      }
    });
    this.updateLiveNetworkMetrics?.(false);
  }

GameLinkerApp.prototype.updateDownloadCardDOM = function(task) {
    const card = document.getElementById(`task-card-${task.id}`);
    if (!card) return;
    const isEn = this.currentLang === 'en-US';
    const totalKnown = task.total_bytes > 0;
    const progress = totalKnown ? Math.min(100, Math.round(task.progress_percent || 0)) : 0;

    const fill = card.querySelector('.download-progress-fill');
    if (fill) {
      fill.style.width = `${totalKnown ? progress : 100}%`;
      fill.classList.toggle('indeterminate', !totalKnown && task.status === 'downloading');
    }

    const pill = card.querySelector('.download-task-status-pill');
    if (pill) {
      if (task.status === 'paused') {
        pill.className = 'download-task-status-pill paused';
        pill.textContent = isEn ? 'Paused' : 'Pausado';
      } else if (task.status === 'completed') {
        pill.className = 'download-task-status-pill completed';
        pill.textContent = isEn ? 'Completed' : 'Concluído';
      } else if (task.status === 'error') {
        pill.className = 'download-task-status-pill error';
        pill.textContent = isEn ? 'Error' : 'Erro';
      } else {
        pill.className = 'download-task-status-pill downloading';
        pill.textContent = totalKnown
          ? `${isEn ? 'Downloading' : 'Baixando'} (${progress}%)`
          : `${isEn ? 'Downloading' : 'Baixando'} ${this.formatBytes(task.downloaded_bytes)}`;
      }
    }

    const meta = card.querySelector('.download-task-meta-row > div:first-child');
    if (meta) {
      const speedMB = ((task.speed_bytes_per_sec || 0) / (1024 * 1024)).toFixed(2);
      if (task.status === 'completed') {
        meta.textContent = `${isEn ? 'Finished size' : 'Tamanho final'}: ${this.formatBytes(task.downloaded_bytes)}`;
      } else if (totalKnown) {
        const eta = this.formatEta(task.time_remaining);
        meta.textContent = `${this.formatBytes(task.downloaded_bytes)} ${isEn ? 'of' : 'de'} ${this.formatBytes(task.total_bytes)} • ${speedMB} MB/s • ${eta}`;
      } else {
        meta.textContent = `${this.formatBytes(task.downloaded_bytes)} • ${speedMB} MB/s • ${isEn ? 'unknown size' : 'tamanho desconhecido'}`;
      }
    }
    this.updateLiveNetworkMetrics?.(false);
  }
