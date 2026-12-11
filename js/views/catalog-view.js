/**
 * AZMEUS - Catalog View (Grid & List Table Rendering)
 */

GameLinkerApp.prototype.render = function() {
    this.updateResultsSummary();
    this.renderGamesList();
    this.renderPagination();
    this.updateBatchBar();
  }

GameLinkerApp.prototype.renderGamesList = function() {
    const total = this.filteredGames.length;
    const quickCountEl = document.getElementById('catalog-quick-count');
    if (quickCountEl) {
      const isEn = this.currentLang === 'en-US';
      quickCountEl.textContent = isEn
        ? `${total.toLocaleString('en-US')} titles • Deduplicated`
        : `${total.toLocaleString('pt-BR')} títulos • Deduplicados`;
    }

    // Se o catálogo estiver completamente vazio
    if (this.allGames.length === 0) {
      const isEn = this.currentLang === 'en-US';
      this.dom.container.innerHTML = `
        <div class="empty-state empty-catalog">
          <div class="empty-glow"></div>
          <div class="empty-icon-wrap">${azIcon('gamepad', 42)}</div>
          <h2 class="empty-title">${isEn ? 'Your Catalog is Clean' : 'O Teu Catálogo Está Limpo'}</h2>
          <p class="empty-desc">
            ${isEn
              ? 'AZMEUS operates as a neutral, open-source media reader and launcher with no pre-bundled or recommended external sources. Import your own JSON files or add a custom URL in Settings.'
              : 'O AZMEUS opera como um cliente neutro e privado, sem fontes externas pré-embutidas nem recomendações. Importa os teus próprios ficheiros JSON ou adiciona uma URL personalizada nas Definições.'}
          </p>
          
          <div class="empty-quick-add-grid">
            <div class="empty-quick-card">
              <div class="quick-card-badge">JSON LOCAL</div>
              <h4 class="quick-card-title">${azIcon('folder', 15)} ${isEn ? 'Import .JSON Files' : 'Importar Ficheiros .JSON'}</h4>
              <p class="quick-card-desc">${isEn ? 'Import one or multiple JSON catalog files directly from your computer.' : 'Importa um ou vários ficheiros JSON de catálogo diretamente do teu computador.'}</p>
              <button class="btn btn-primary btn-sm" onclick="app.openSourcesModal('tab-upload')">
                ${azIcon('folder', 13)} ${isEn ? 'Import JSON' : 'Importar JSON'}
              </button>
            </div>

            <div class="empty-quick-card">
              <div class="quick-card-badge">CUSTOM URL</div>
              <h4 class="quick-card-title">${azIcon('globe', 15)} ${isEn ? 'Add Source by URL' : 'Adicionar por URL'}</h4>
              <p class="quick-card-desc">${isEn ? 'Connect custom JSON repository URLs or paste raw JSON in Sources.' : 'Associa os teus próprios links JSON ou cola JSON diretamente nas Fontes.'}</p>
              <button class="btn btn-secondary btn-sm" onclick="app.openSourcesModal('tab-url')">
                ${azIcon('link', 13)} ${isEn ? 'Add URL' : 'Adicionar URL'}
              </button>
            </div>
          </div>

          <button id="btn-empty-open-sources" class="btn btn-secondary btn-lg" style="margin-top: 1.5rem;" onclick="app.openSourcesModal('tab-upload')">
            <span>${azIcon('settings', 15)} ${isEn ? 'Manage Sources & Settings' : 'Gerir Fontes & Definições'}</span>
          </button>
        </div>
      `;
      return;
    }

    const isEn = this.currentLang === 'en-US';
    if (total === 0) {
      this.dom.container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${azIcon('search', 36)}</div>
          <div class="empty-title">${isEn ? 'No games found with current filters' : 'Nenhum jogo encontrado com os filtros atuais'}</div>
          <p>${isEn ? 'Try changing your search term or resetting platform and download type filters.' : 'Tente alterar o termo de busca ou redefinir os filtros de plataforma e tipo de download.'}</p>
          <button id="btn-empty-reset-filters" class="btn btn-secondary">${isEn ? 'Reset Filters & Search' : 'Limpar Filtros e Busca'}</button>
        </div>
      `;
      const btnReset = document.getElementById('btn-empty-reset-filters');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          this.searchQuery = '';
          this.dom.searchInput.value = '';
          this.dom.btnClearSearch.classList.add('hidden');
          this.currentPlatform = 'all';
          this.currentSource = 'all';
          this.currentType = 'all';
          this.dom.typeSelect.value = 'all';
          this.showOnlyFavorites = false;
          if (this.dom.btnFavorites) this.dom.btnFavorites.classList.remove('active');
          this.renderPlatformSelectors();
          this.updateSourcesUI();
          this.applyFiltersAndSort();
        });
      }
      return;
    }

    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const pageItems = this.filteredGames.slice(startIndex, startIndex + this.itemsPerPage);

    if (this.dom.container) {
      this.dom.container.classList.toggle('list-view', this.viewMode === 'list');
      this.dom.container.classList.toggle('grid-view', this.viewMode !== 'list');
    }

    if (this.viewMode === 'grid') {
      this.renderGridView(pageItems);
    } else {
      this.renderListView(pageItems);
    }
  }

GameLinkerApp.prototype.renderGridView = function(items) {
    let html = '<div class="games-grid">';
    const showSourceBadge = this.sources.filter(s => s.enabled).length > 1;
    const isEn = this.currentLang === 'en-US';

    items.forEach(game => {
      const cfg = PLATFORM_CONFIG[game.platform] || {
        name: game.platform,
        badge: (game.platform || 'OUTROS').toUpperCase(),
        color: '#64748b',
        bg: 'rgba(100, 116, 139, 0.15)',
        icon: (game.platform || 'PC').toUpperCase()
      };

      const allPlatforms = (game.platforms && game.platforms.length > 0) ? game.platforms : [game.platform || 'pc'];
      const platformBadgesHtml = allPlatforms.map(p => {
        const pCfg = PLATFORM_CONFIG[p] || {
          name: p,
          badge: (p || 'OUTROS').toUpperCase(),
          color: '#64748b',
          bg: 'rgba(100, 116, 139, 0.15)'
        };
        return `<span class="platform-badge" style="background: ${pCfg.bg}; color: ${pCfg.color}; border: 1px solid ${pCfg.color}33;">${pCfg.badge}</span>`;
      }).join('');

      const inLibrary = this.getGameInLibrary(game);
      const isInstalled = this.isGameInstalled(game);
      const isRecomp = game.platform === 'recomp' || game.is_recomp;
      const isFav = this.favorites.has(game.id);
      const isSelected = this.selectedGames.has(game.id);
      const dateFormatted = this.formatDate(game.uploadDate);
      const highlightedTitle = this.highlightText(game.title, this.searchQuery);

      const libraryBadgeHtml = isInstalled
        ? `<div class="card-installed-badge">${azIcon('check', 11)} ${isEn ? 'Installed' : 'Instalado'}</div>`
        : (inLibrary ? `<div class="card-installed-badge in-library" style="background: rgba(192, 132, 252, 0.9); box-shadow: 0 0 10px rgba(192, 132, 252, 0.4);">${azIcon('library', 11)} ${isEn ? 'In Library' : 'Na Biblioteca'}</div>` : '');

      const tagsHtml = game.tags.map(t => {
        let tagClass = 'format';
        const upper = t.toUpperCase();
        if (upper.includes('DLC') || upper.includes('MOD') || upper.includes('UPDATE')) tagClass = 'dlc';
        else if (upper.includes('RUS') || upper.includes('ENG') || upper.includes('EUR') || upper.includes('USA') || upper.includes('MULTI')) tagClass = 'lang';
        return `<span class="tag-badge ${tagClass}">${this.escapeHtml(t)}</span>`;
      }).join('');

      const isDirect = game.isDirect;
      const downloadBtnClass = isDirect ? 'btn-direct' : 'btn-magnet';
      const downloadBtnText = isDirect ? `${azIcon('download', 13)} ${isEn ? 'Download' : 'Baixar'}` : `${azIcon('zap', 13)} Magnet`;
      const targetAttr = isDirect ? 'target="_blank" rel="noopener noreferrer"' : '';
      const mirrorsCount = game.uris.length;

      const cleanTitle = game._cleanLower || this.cleanGameTitle(game.title || '').toLowerCase().trim();
      const rawTitle = (game.title || '').toLowerCase().trim();
      const heroCached = game.bannerUrl || this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(rawTitle);
      const portraitCached = game.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle);
      const tAttr = document.body.getAttribute('data-theme');
      const isV2 = !tAttr || tAttr === 'azmeus-v2' || tAttr === 'azmeus-default';
      // Penpot 02 · Catalogue (Grid 2:3) prefers portrait SteamGridDB 2:3 poster
      const cachedCover = portraitCached || heroCached;
      const hasPreloadedCover = !!cachedCover;

      const hltbEntry = this.hltbCache ? this.hltbCache.get(cleanTitle) : null;
      const hltbHours = game.hltbMain || (hltbEntry && hltbEntry.main) || null;
      const hltbBadge = hltbHours ? `<span class="card-hltb-pill">${azIcon('clock', 10)} ${this.escapeHtml(String(hltbHours))}</span>` : '';

      if (isV2) {
        const platLabel = (game.platform || 'PC').toUpperCase();
        const sizeLabel = game.fileSize ? ` • ${game.fileSize}` : '';
        const metaLine = `${platLabel}${sizeLabel} • ${game.year || 2024}`;
        const v2ActionBtn = isInstalled
          ? `<button type="button" class="card-v2-action-btn" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Play / Details' : 'Jogar / Detalhes'}">${azIcon('play', 13)}</button>`
          : (isRecomp
              ? `<button type="button" class="card-v2-action-btn btn-recomp-setup" data-action="setup-recomp" data-id="${this.escapeHtml(String(game.id))}" title="Setup Recomp">${azIcon('cpu', 13)}</button>`
              : (game.hasMagnet
                  ? `<button type="button" class="card-v2-action-btn" data-action="download-torrent" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Download Torrent' : 'Baixar Torrent'}">${azIcon('download', 13)}</button>`
                  : `<button type="button" class="card-v2-action-btn" data-action="download-direct" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Download DDL' : 'Baixar Direto'}">${azIcon('download', 13)}</button>`));

        html += `
          <article class="game-card card-v2-catalog ${isSelected ? 'selected' : ''}" style="--card-platform-color: ${cfg.color}; cursor: pointer;" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
            <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(game.title)}" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
              <div class="card-cover-placeholder">
                <span class="placeholder-mono-label">${this.escapeHtml((game.title || '').toUpperCase().slice(0, 22))}</span>
              </div>
              <img class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(game.title)}" loading="lazy" decoding="async" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
              <div class="card-badges-overlay">
                <span class="card-platform-badge ${this.escapeHtml(game.platform || 'pc')}">${this.escapeHtml(platLabel)}</span>
                ${isInstalled ? `<span class="card-installed-pill">${isEn ? 'READY' : 'PRONTO'}</span>` : (hltbBadge || (inLibrary ? `<span class="card-installed-pill" style="background: var(--bg-purple-tint); color: var(--accent-purple);">${isEn ? 'IN LIBRARY' : 'NA BIBLIOTECA'}</span>` : ''))}
              </div>
            </div>
            <div class="card-content-body">
              <div class="card-v2-row">
                <div class="card-info-main">
                  <h3 class="game-title" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}" title="${this.escapeHtml(game.title)}">${highlightedTitle}</h3>
                  <div class="card-meta card-v2-meta">${this.escapeHtml(metaLine)}</div>
                </div>
                ${v2ActionBtn}
              </div>
              ${isInstalled ? `<div class="card-v2-ach-track"><div class="card-v2-ach-fill" style="width: 100%;"></div></div>` : ''}
            </div>
          </article>
        `;
        return;
      }

      const favSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;

      html += `
        <article class="game-card ${isSelected ? 'selected' : ''}" style="--card-platform-color: ${cfg.color}">
          ${libraryBadgeHtml}
          <!-- Capa do Jogo (Cover) -->
          <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(game.title)}" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
            <div class="card-cover-placeholder">
              <span>${azIcon('gamepad', 24)}</span>
            </div>
            <img class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(game.title)}" loading="lazy" decoding="async" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
          </div>

          <div class="card-content-body">
            <div class="card-top">
              <div class="card-badges">
                ${platformBadgesHtml}
                <span class="rating-badge" title="Avaliação">${azIcon('star', 11)} ${(game.rating || 4.5).toFixed(1)}</span>
                <span class="genre-badge">${this.escapeHtml(game.genre || 'Ação')}</span>
                <span class="tag-badge" title="Ano">${game.year || 2020}</span>
                ${showSourceBadge ? `<span class="source-badge" title="Fonte: ${this.escapeHtml(game.sourceName)}">${this.escapeHtml(game.sourceName)}</span>` : ''}
                <span class="link-type-badge ${isDirect ? 'direct' : 'magnet'}">
                  ${isDirect ? 'DDL' : 'MAGNET'}
                </span>
                ${game.sources && game.sources.length > 1 ? `<span class="tag-badge sources-count-badge" title="${game.sources.length} ${isEn ? 'sources & versions available' : 'fontes e versões disponíveis'}">${azIcon('package', 11)} ${game.sources.length} ${isEn ? 'sources' : 'fontes'}</span>` : ''}
                ${mirrorsCount > 1 ? `<span class="tag-badge" title="${mirrorsCount} opções de download">${azIcon('link', 11)} ${mirrorsCount}</span>` : ''}
              </div>
            </div>

            <div class="card-title-wrap">
              <h3 class="game-title" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}" title="${this.escapeHtml(game.title)}">
                ${highlightedTitle}
              </h3>
              ${tagsHtml ? `<div class="tags-list">${tagsHtml}</div>` : ''}
            </div>

            <div class="card-meta">
              <div class="meta-item">
                <span>${azIcon('hardDrive', 12)}</span>
                <span class="meta-size">${game.fileSize}</span>
              </div>
              <div class="meta-item" title="Data de Upload">
                <span>${azIcon('clock', 12)}</span>
                <span>${dateFormatted}</span>
              </div>
            </div>

            <div class="card-actions">
              ${isRecomp && !isInstalled ? `
                <button class="btn btn-primary btn-sm btn-recomp-setup" data-action="setup-recomp" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Install Recomp with original game ROM' : 'Instalar Recomp com ROM original'}">
                  <span>${azIcon('cpu', 13)} ${isEn ? 'Setup Recomp' : 'Instalar Recomp'}</span>
                </button>
              ` : (game.hasMagnet ? `
                <button class="btn btn-magnet btn-sm" data-action="download-torrent" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Download torrent in launcher' : 'Baixar torrent direto na aplicação'}">
                  <span>${azIcon('zap', 13)} ${isEn ? 'Download' : 'Baixar'}</span>
                </button>
              ` : `
                <button class="btn btn-direct btn-sm" data-action="download-direct" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Download in launcher' : 'Baixar no launcher'}">
                  <span>${azIcon('download', 13)} ${isEn ? 'Download' : 'Baixar'}</span>
                </button>
              `)}
              <button class="btn btn-secondary btn-sm" data-action="copy-link" data-link="${this.escapeHtml(game.primaryUri)}" title="Copiar link principal">
                <span>${azIcon('copy', 13)}</span>
              </button>
              <button class="btn btn-secondary btn-sm ${isFav ? 'active' : ''}" data-action="toggle-fav" data-id="${this.escapeHtml(String(game.id))}" title="${isFav ? 'Remover dos favoritos' : 'Salvar nos favoritos'}">
                <span>${favSvg}</span>
              </button>
              <button class="btn btn-ghost btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}" title="Mais detalhes e links">
                <span>${azIcon('sliders', 13)}</span>
              </button>
            </div>
          </div>
        </article>
      `;
    });

    html += '</div>';
    this.dom.container.innerHTML = html;

    // Conectar observador de capas para carregar conforme aparecem na tela
    if (this.coverObserver) {
      this.coverObserver.disconnect();
      this.dom.container.querySelectorAll('.card-cover-wrap').forEach(wrap => {
        this.coverObserver.observe(wrap);
      });
    }
  }

GameLinkerApp.prototype.renderListView = function(items) {
    const showSourceBadge = this.sources.filter(s => s.enabled).length > 1;
    const isEn = this.currentLang === 'en-US';

    let html = `
      <div class="games-table-wrapper">
      <table class="games-table">
        <thead>
          <tr>
            <th class="col-cover">${isEn ? 'Cover' : 'Capa'}</th>
            <th class="col-title">${isEn ? 'Game Title' : 'Título do Jogo'}</th>
            <th class="col-platforms">${isEn ? 'Platforms' : 'Plataformas'}</th>
            <th class="col-size">${isEn ? 'Size' : 'Tamanho'}</th>
            <th class="col-rating">${isEn ? 'Rating' : 'Nota'}</th>
            ${showSourceBadge ? `<th class="col-source">${isEn ? 'Source' : 'Fonte'}</th>` : ''}
            <th class="col-type">${isEn ? 'Type' : 'Tipo'}</th>
            <th class="col-year">${isEn ? 'Year' : 'Ano'}</th>
            <th class="col-actions">${isEn ? 'Actions' : 'Ações'}</th>
          </tr>
        </thead>
        <tbody>
    `;

    items.forEach(game => {
      const allPlatforms = (game.platforms && game.platforms.length > 0) ? game.platforms : [game.platform || 'pc'];
      const visiblePlatforms = allPlatforms.slice(0, 3);
      let platformBadgesHtml = visiblePlatforms.map(p => {
        const pCfg = PLATFORM_CONFIG[p] || {
          name: p,
          badge: (p || 'OUTROS').toUpperCase(),
          color: '#64748b',
          bg: 'rgba(100, 116, 139, 0.15)'
        };
        const shortBadge = (pCfg.badge && pCfg.badge.includes('('))
          ? (pCfg.badge.match(/\(([^)]+)\)/)?.[1] || p.toUpperCase())
          : (p || 'PC').toUpperCase();
        return `<span class="platform-badge platform-badge-compact" style="background: ${pCfg.bg}; color: ${pCfg.color};" title="${this.escapeHtml(pCfg.name || p)}">${shortBadge}</span>`;
      }).join(' ');

      if (allPlatforms.length > 3) {
        platformBadgesHtml += ` <span class="platform-badge platform-badge-compact" style="background: rgba(100, 116, 139, 0.2); color: #cbd5e1;" title="${allPlatforms.join(', ')}">+${allPlatforms.length - 3}</span>`;
      }

      const isRecomp = game.platform === 'recomp' || game.is_recomp;
      const isFav = this.favorites.has(game.id);
      const isSelected = this.selectedGames.has(game.id);
      const isInstalled = this.isGameInstalled(game);
      const dateFormatted = this.formatDate(game.uploadDate);
      const highlightedTitle = this.highlightText(game.title, this.searchQuery);
      const isDirect = game.isDirect;
      const downloadBtnClass = isDirect ? 'btn-direct' : 'btn-magnet';
      const downloadBtnText = isDirect ? `${azIcon('download', 13)} ${isEn ? 'Download' : 'Baixar'}` : `${azIcon('zap', 13)} Magnet`;
      const targetAttr = isDirect ? 'target="_blank" rel="noopener noreferrer"' : '';

      const cleanTitle = game._cleanLower || this.cleanGameTitle(game.title || '').toLowerCase().trim();
      const rawTitle = (game.title || '').toLowerCase().trim();
      const heroCached = game.bannerUrl || this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(rawTitle);
      const cachedCover = heroCached || game.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle);
      const hasPreloadedCover = !!cachedCover;
      const cfg = PLATFORM_CONFIG[game.platform] || { color: '#00f0ff', icon: (game.platform || 'PC').toUpperCase() };
      const favSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;

      html += `
        <tr class="${isSelected ? 'selected' : ''}">
          <td class="col-cover" style="vertical-align: middle;">
            <div class="card-cover-wrap table-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(game.title)}" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
              <div class="card-cover-placeholder">
                <span>${azIcon('gamepad', 20)}</span>
              </div>
              <img class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(game.title)}" loading="lazy" decoding="async" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
            </div>
          </td>
          <td class="col-title" style="vertical-align: middle;">
            <div class="table-title-main">
              <span class="table-title" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
                ${highlightedTitle}
              </span>
              ${game.sources && game.sources.length > 1 ? `<span class="tag-badge sources-count-badge" style="margin-left: 0.4rem;">${azIcon('package', 11)} ${game.sources.length}</span>` : ''}
              ${isInstalled ? `<span class="card-installed-badge" style="position: static; margin-left: 0.5rem; padding: 2px 7px; font-size: 0.65rem;">${azIcon('check', 10)} ${isEn ? 'Installed' : 'Instalado'}</span>` : ''}
            </div>
            <div class="table-title-meta catalog-title-meta">
              <span class="table-meta-platforms">${platformBadgesHtml}</span>
              <span class="rating-badge">${azIcon('star', 10)} ${(game.rating || 4.5).toFixed(1)}</span>
              <span class="link-type-badge ${isDirect ? 'direct' : 'magnet'}">${isDirect ? 'DDL' : 'MAGNET'}</span>
              <span class="meta-size-badge">${game.fileSize}</span>
              ${game.year ? `<span class="meta-year-badge">• ${game.year}</span>` : ''}
            </div>
          </td>
          <td class="col-platforms" style="vertical-align: middle;">
            <div style="display: flex; gap: 2px; flex-wrap: wrap; align-items: center;">
              ${platformBadgesHtml}
            </div>
          </td>
          <td class="col-size" style="vertical-align: middle;"><strong>${game.fileSize}</strong></td>
          <td class="col-rating" style="vertical-align: middle;">
            <span class="rating-badge">${azIcon('star', 11)} ${(game.rating || 4.5).toFixed(1)}</span>
          </td>
          ${showSourceBadge ? `<td class="col-source" style="vertical-align: middle;"><span class="source-badge">${this.escapeHtml(game.sourceName)}</span></td>` : ''}
          <td class="col-type" style="vertical-align: middle;">
            <span class="link-type-badge ${isDirect ? 'direct' : 'magnet'}">
              ${isDirect ? 'DDL' : 'MAGNET'}
            </span>
          </td>
          <td class="col-year" style="vertical-align: middle;">${game.year || 2020}</td>
          <td class="col-actions" style="vertical-align: middle;">
            <div class="table-actions" style="justify-content: flex-end;">
              ${isRecomp && !isInstalled ? `
                <button class="btn btn-primary btn-sm btn-recomp-setup" data-action="setup-recomp" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Install Recomp with original game ROM' : 'Instalar Recomp com ROM original'}">
                  <span>${azIcon('cpu', 13)} ${isEn ? 'Setup Recomp' : 'Instalar Recomp'}</span>
                </button>
              ` : (game.hasMagnet ? `
                <button class="btn btn-magnet btn-sm" data-action="download-torrent" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Download torrent in launcher' : 'Baixar torrent direto no GameLinker'}">
                  <span>${azIcon('zap', 13)} Torrent</span>
                </button>
              ` : `
                <button class="btn ${downloadBtnClass} btn-sm" data-action="download-direct" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Download in launcher' : 'Baixar no launcher'}">
                  <span>${downloadBtnText}</span>
                </button>
              `)}
              <button class="btn btn-secondary btn-sm" data-action="copy-link" data-link="${this.escapeHtml(game.primaryUri)}" title="Copiar Link">
                <span>${azIcon('copy', 13)}</span>
              </button>
              <button class="btn btn-secondary btn-sm ${isFav ? 'active' : ''}" data-action="toggle-fav" data-id="${this.escapeHtml(String(game.id))}">
                <span>${favSvg}</span>
              </button>
            </div>
          </td>
        </tr>
      `;
    });

    html += `
        </tbody>
      </table>
      </div>
    `;

    this.dom.container.innerHTML = html;

    // Observar capas da tabela para lazy-loading
    if (this.coverObserver) {
      this.dom.container.querySelectorAll('.card-cover-wrap').forEach(wrap => {
        this.coverObserver.observe(wrap);
      });
    }

    const selectAllCheckbox = document.getElementById('select-all-page');
    if (selectAllCheckbox) {
      selectAllCheckbox.addEventListener('change', e => {
        const checked = e.target.checked;
        items.forEach(item => {
          if (checked) this.selectedGames.add(item.id);
          else this.selectedGames.delete(item.id);
        });
        this.render();
      });
    }
  }

GameLinkerApp.prototype.renderPlatformSelectors = function() {
    const totalAll = this.allGames.length;
    const isEn = this.currentLang === 'en-US';
    const allLabel = isEn ? 'All Platforms' : 'Todas as Plataformas';

    // Obter todas as plataformas disponíveis e ordenar alfabeticamente pelo nome/badge
    const platformKeys = Object.keys(this.platformCounts).filter(k => k && k !== 'all' && (this.platformCounts[k] || 0) > 0);
    platformKeys.sort((a, b) => {
      const cfgA = PLATFORM_CONFIG[a];
      const cfgB = PLATFORM_CONFIG[b];
      const nameA = cfgA ? (cfgA.badge || cfgA.name) : a.toUpperCase();
      const nameB = cfgB ? (cfgB.badge || cfgB.name) : b.toUpperCase();
      return nameA.localeCompare(nameB, undefined, { sensitivity: 'base' });
    });

    if (this.dom.platformPills) {
      this.dom.platformPills.innerHTML = '';
    }

    // Renderizar select dropdown ordenado alfabeticamente
    let selectHtml = `<option value="all">${allLabel} (${totalAll.toLocaleString(isEn ? 'en-US' : 'pt-BR')})</option>`;

    platformKeys.forEach(key => {
      const cfg = PLATFORM_CONFIG[key];
      const name = cfg ? cfg.badge : key.toUpperCase();
      const cnt = this.platformCounts[key] || 0;
      selectHtml += `<option value="${key}">${name} — ${cnt.toLocaleString(isEn ? 'en-US' : 'pt-BR')} ${isEn ? 'games' : 'jogos'}</option>`;
    });

    this.dom.platformSelect.innerHTML = selectHtml;
    this.dom.platformSelect.value = this.currentPlatform;
  }

GameLinkerApp.prototype.updateResultsSummary = function() {
    const total = this.filteredGames.length;
    const start = total === 0 ? 0 : (this.currentPage - 1) * this.itemsPerPage + 1;
    const end = Math.min(this.currentPage * this.itemsPerPage, total);
    const isEn = this.currentLang === 'en-US';

    if (total === 0) {
      this.dom.resultsSummary.textContent = isEn ? '0 games found' : '0 jogos encontrados';
    } else {
      if (isEn) {
        this.dom.resultsSummary.textContent = `Showing ${start.toLocaleString('en-US')}–${end.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} games`;
      } else {
        this.dom.resultsSummary.textContent = `Mostrando ${start.toLocaleString('pt-BR')}–${end.toLocaleString('pt-BR')} de ${total.toLocaleString('pt-BR')} jogos`;
      }
    }
  }

GameLinkerApp.prototype.renderPagination = function() {
    const totalItems = this.filteredGames.length;
    const totalPages = Math.ceil(totalItems / this.itemsPerPage);

    if (totalPages <= 1) {
      this.dom.paginationContainer.innerHTML = '';
      return;
    }

    const isEn = this.currentLang === 'en-US';
    let html = `<span class="pagination-info">${isEn ? `Page ${this.currentPage} of ${totalPages}` : `Página ${this.currentPage} de ${totalPages}`}</span>`;

    html += `
      <div class="pagination-buttons">
      <button class="page-btn" data-page="${this.currentPage - 1}" ${this.currentPage === 1 ? 'disabled' : ''} title="Página Anterior">
        ${isEn ? 'Prev' : 'Ant'}
      </button>
    `;

    const maxVisible = 7;
    let startPage = Math.max(1, this.currentPage - 3);
    let endPage = Math.min(totalPages, this.currentPage + 3);

    if (this.currentPage <= 4) {
      endPage = Math.min(totalPages, maxVisible);
    } else if (this.currentPage >= totalPages - 3) {
      startPage = Math.max(1, totalPages - maxVisible + 1);
    }

    if (startPage > 1) {
      html += `<button class="page-btn" data-page="1">1</button>`;
      if (startPage > 2) html += `<span class="page-ellipsis">…</span>`;
    }

    for (let p = startPage; p <= endPage; p++) {
      html += `
        <button class="page-btn ${p === this.currentPage ? 'active' : ''}" data-page="${p}">
          ${p}
        </button>
      `;
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) html += `<span class="page-ellipsis">…</span>`;
      html += `<button class="page-btn" data-page="${totalPages}">${totalPages}</button>`;
    }

    html += `
      <button class="page-btn" data-page="${this.currentPage + 1}" ${this.currentPage === totalPages ? 'disabled' : ''} title="Próxima Página">
        ${isEn ? 'Next' : 'Próx'}
      </button>
      </div>
    `;

    this.dom.paginationContainer.innerHTML = html;
  }

GameLinkerApp.prototype.setPlatform = function(platform) {
    this.currentPlatform = platform;
    this.dom.platformSelect.value = platform;

    if (this.dom.platformPills) {
      const pills = this.dom.platformPills.querySelectorAll('.pill-btn');
      pills.forEach(p => {
        if (p.dataset.platform === platform) p.classList.add('active');
        else p.classList.remove('active');
      });
    }

    const quickPlatBtns = document.querySelectorAll('.quick-plat-btn');
    quickPlatBtns.forEach(b => {
      if (b.dataset.platform === platform) b.classList.add('active');
      else b.classList.remove('active');
    });

    this.applyFiltersAndSort();
  }

GameLinkerApp.prototype.resetAllFilters = function() {
    this.currentPlatform = 'all';
    this.currentSource = 'all';
    this.currentType = 'all';
    this.currentGenre = 'all';
    this.currentSort = 'popularity-desc';
    this.searchQuery = '';
    this.minYear = 1980;
    this.maxYear = 2026;
    this.yearMin = 1980;
    this.yearMax = 2026;
    this.currentPage = 1;

    if (this.dom.platformSelect) this.dom.platformSelect.value = 'all';
    if (this.dom.sourceSelect) this.dom.sourceSelect.value = 'all';
    if (this.dom.typeSelect) this.dom.typeSelect.value = 'all';
    if (this.dom.genreSelect) this.dom.genreSelect.value = 'all';
    if (this.dom.sortSelect) this.dom.sortSelect.value = 'popularity-desc';
    if (this.dom.searchInput) this.dom.searchInput.value = '';
    if (this.dom.btnClearSearch) this.dom.btnClearSearch.classList.add('hidden');

    if (this.dom.yearMinRange) this.dom.yearMinRange.value = 1980;
    if (this.dom.yearMaxRange) this.dom.yearMaxRange.value = 2026;
    const yearDisp = document.getElementById('year-range-display');
    if (yearDisp) yearDisp.textContent = this.currentLang === 'en-US' ? '1980 to 2026' : '1980 a 2026';
    const sliderActive = document.getElementById('year-slider-active');
    if (sliderActive) {
      sliderActive.style.left = '0%';
      sliderActive.style.width = '100%';
    }

    if (this.dom.btnResetFilters) this.dom.btnResetFilters.classList.add('hidden');
    this.applyFiltersAndSort();
  }

GameLinkerApp.prototype.applyFiltersAndSort = function(resetPage = true) {
    if (resetPage) this.currentPage = 1;

    // Referência zero-copy inicial; clona apenas se precisar ordenar fora de popularity-desc
    let list = this.allGames;

    if (this.showOnlyFavorites) {
      list = list.filter(g => this.favorites.has(g.id));
    }

    if (this.catalogQuickChip === 'installed') {
      list = list.filter(g => this.getGameInLibrary && this.getGameInLibrary(g));
    } else if (this.catalogQuickChip === 'controller') {
      list = list.filter(g => {
        if (g.controllerSupport || ['recomp', 'ps4', 'ps3', 'ps2', 'ps1', 'ns', 'x360', 'xbox', 'pc'].includes(g.platform)) return true;
        const txt = `${g.title || ''} ${g.tags ? g.tags.join(' ') : ''} ${g.genre || ''}`.toLowerCase();
        return txt.includes('controller') || txt.includes('gamepad');
      });
    }

    if (this.currentSource !== 'all') {
      list = list.filter(g => g.sourceId === this.currentSource || (g.sources && g.sources.some(s => s.sourceId === this.currentSource)));
    }

    if (this.currentType === 'magnet') {
      list = list.filter(g => g.hasMagnet || (g.sources && g.sources.some(s => s.hasMagnet)));
    } else if (this.currentType === 'direct') {
      list = list.filter(g => g.hasDirect || (g.sources && g.sources.some(s => s.hasDirect)));
    }

    if (this.currentPlatform !== 'all') {
      if (this.currentPlatform === 'other') {
        const topSet = new Set(TOP_PILL_PLATFORMS.filter(p => p !== 'all' && p !== 'other'));
        list = list.filter(g => {
          const plats = g.platforms || [g.platform];
          return plats.some(p => !topSet.has(p));
        });
      } else {
        list = list.filter(g => {
          const plats = g.platforms || [g.platform];
          return plats.includes(this.currentPlatform);
        });
      }
    }

    if (this.searchQuery) {
      const terms = this.normalizeText(this.searchQuery).split(/\s+/).filter(Boolean);
      list = list.filter(game => {
        if (!game._searchBlob) {
          let sourcesText = '';
          if (game.sources && game.sources.length > 1) {
            sourcesText = game.sources.map(s => `${s.rawTitle !== game.title ? s.rawTitle : ''} ${s.sourceName !== game.sourceName ? s.sourceName : ''} ${s.version || ''}`).join(' ');
          }
          game._searchBlob = `${game.normalizedTitle || ''} ${game.title || ''} ${(game.platforms || [game.platform || '']).join(' ')} ${(game.tags || []).join(' ')} ${this.normalizeText(game.sourceName || '')} ${sourcesText}`.toLowerCase();
        }
        return terms.every(term => game._searchBlob.includes(term));
      });
    }

    if (this.currentGenre && this.currentGenre !== 'all') {
      const gLower = this.currentGenre.toLowerCase();
      list = list.filter(g => (g.genre && g.genre.toLowerCase() === gLower) || (g.tags && g.tags.some(t => t.toLowerCase().includes(gLower))));
    }

    if (this.minYear !== undefined && this.maxYear !== undefined) {
      list = list.filter(g => {
        const y = g.year || 2020;
        return y >= this.minYear && y <= this.maxYear;
      });
    }

    if (this.currentSort && this.currentSort !== 'popularity-desc' && list === this.allGames) {
      list = list.slice();
    }

    switch (this.currentSort) {
      case 'popularity-desc':
        // this.allGames já é mantido pré-ordenado por popularity desc no processData()
        break;
      case 'popularity-asc':
        list.sort((a, b) => (a.popularity || 0) - (b.popularity || 0));
        break;
      case 'rating-desc':
        list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'rating-asc':
        list.sort((a, b) => (a.rating || 0) - (b.rating || 0));
        break;
      case 'date-desc':
        list.sort((a, b) => b.timestamp - a.timestamp);
        break;
      case 'date-asc':
        list.sort((a, b) => a.timestamp - b.timestamp);
        break;
      case 'name-asc':
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'name-desc':
        list.sort((a, b) => b.title.localeCompare(a.title));
        break;
      case 'size-desc':
        list.sort((a, b) => b.sizeBytes - a.sizeBytes);
        break;
      case 'size-asc':
        list.sort((a, b) => a.sizeBytes - b.sizeBytes);
        break;
    }

    this.filteredGames = list;

    const isFiltered = (
      (this.currentPlatform && this.currentPlatform !== 'all') ||
      (this.currentSource && this.currentSource !== 'all') ||
      (this.currentType && this.currentType !== 'all') ||
      (this.currentGenre && this.currentGenre !== 'all') ||
      (this.currentSort && this.currentSort !== 'popularity-desc') ||
      (this.searchQuery && this.searchQuery.trim() !== '') ||
      ((this.minYear || this.yearMin || 1980) > 1980) ||
      ((this.maxYear || this.yearMax || 2026) < 2026)
    );
    if (this.dom.btnResetFilters) {
      if (isFiltered) this.dom.btnResetFilters.classList.remove('hidden');
      else this.dom.btnResetFilters.classList.add('hidden');
    }

    this.render();
  }
