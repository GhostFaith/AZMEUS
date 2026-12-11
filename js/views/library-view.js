/**
 * AZMEUS - Library View & Installed Games Management
 */

GameLinkerApp.prototype.renderLibraryView = function() {
    const isEn = this.currentLang === 'en-US';
    if (this.dom.paginationContainer) {
      this.dom.paginationContainer.innerHTML = '';
    }
    if (!this.libraryFilter) this.libraryFilter = 'all';
    if (this.librarySearch === undefined) this.librarySearch = '';

    const totalCount = this.library.length;
    const installedCount = this.library.filter(i => i.executable_path && i.executable_path.trim() !== '' && i.status !== 'not_installed').length;
    const notInstalledCount = totalCount - installedCount;

    // Helper para verificar se um item é favorito
    const isItemFav = (i) => {
      if (!i) return false;
      if (this.favorites.has(i.id)) return true;
      if (i.game_id && this.favorites.has(i.game_id)) return true;
      const t = (i.title || '').trim().toLowerCase();
      const ct = this.cleanGameTitle(i.title || '').trim().toLowerCase();
      if (this.favorites.has(t) || this.favorites.has(ct)) return true;
      return false;
    };

    const libraryFavs = this.library.filter(i => isItemFav(i));

    // Incluir jogos favoritados no catálogo via lookup O(1) em gamesById (evita varrer 34k jogos)
    const catalogFavs = [];
    if (this.favorites.size > 0 && this.gamesById) {
      const existingIds = new Set(this.library.map(i => String(i.game_id || i.id)));
      const existingTitles = new Set(this.library.map(i => this.cleanGameTitle(i.title || '').toLowerCase().trim()));
      const seenFavGames = new Set();

      for (const favKey of this.favorites) {
        const g = this.gamesById.get(String(favKey));
        if (!g || seenFavGames.has(g.id)) continue;
        seenFavGames.add(g.id);
        const cTitle = g._cleanLower || this.cleanGameTitle(g.title || '').toLowerCase().trim();
        if (!existingIds.has(String(g.id)) && !existingTitles.has(cTitle)) {
          catalogFavs.push({
            id: 'fav_' + g.id,
            game_id: String(g.id),
            title: g.title,
            platform: g.platform || 'pc',
            executable_path: '',
            working_dir: '',
            launch_arguments: '',
            cover_url: g.coverUrl || this.clientCoverCache.get(cTitle) || '',
            banner_url: g.bannerUrl || '',
            added_at: new Date().toISOString(),
            total_play_time_seconds: 0,
            last_played_at: null,
            status: 'not_installed',
            uris: g.uris || [],
            file_size: g.fileSize || '',
            is_recomp: g.is_recomp || g.platform === 'recomp'
          });
        }
      }
    }

    const allFavItems = [...libraryFavs, ...catalogFavs];
    const favoritesCount = allFavItems.length;

    let filteredItems = this.library.slice();
    if (this.libraryFilter === 'installed') {
      filteredItems = filteredItems.filter(i => i.executable_path && i.executable_path.trim() !== '' && i.status !== 'not_installed');
    } else if (this.libraryFilter === 'not_installed') {
      filteredItems = filteredItems.filter(i => !i.executable_path || i.executable_path.trim() === '' || i.status === 'not_installed');
    } else if (this.libraryFilter === 'favorites') {
      filteredItems = allFavItems;
    }

    if (this.librarySearch && this.librarySearch.trim() !== '') {
      const q = this.librarySearch.toLowerCase().trim();
      filteredItems = filteredItems.filter(i => (i.title || '').toLowerCase().includes(q));
    }

    let html = `
      <div class="library-section-header">
        <div class="library-header-info">
          <div class="library-icon-badge">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          </div>
          <div class="library-header-titles">
            <h2 class="library-title">${isEn ? 'My Game Library' : 'Minha Biblioteca de Jogos'}</h2>
            <p class="library-subtitle">${totalCount} ${isEn ? 'titles in collection' : 'títulos na coleção'} (${installedCount} ${isEn ? 'installed' : 'instalados'}, ${notInstalledCount} ${isEn ? 'uninstalled' : 'não instalados'}, ${favoritesCount} ${isEn ? 'favorites' : 'favoritos'})</p>
          </div>
        </div>
        <div class="library-header-actions" style="display:flex; align-items:center; gap:0.6rem;">
          <button id="btn-scan-pc-games" class="btn btn-secondary" style="display:inline-flex; align-items:center; gap:0.45rem;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <span>${isEn ? 'Scan PC Games' : 'Escanear Jogos no PC'}</span>
          </button>
          <button id="btn-open-add-game-modal" class="btn btn-primary">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>${isEn ? 'Add Local Game' : 'Adicionar Jogo Local'}</span>
          </button>
        </div>
      </div>

      <!-- Library Filter Bar -->
      <div class="library-filter-bar">
        <div class="library-filter-pills">
          <button class="library-pill-btn ${this.libraryFilter === 'all' ? 'active' : ''}" data-filter="all">
            <span>${isEn ? 'All Games' : 'Todos'}</span> (${totalCount})
          </button>
          <button class="library-pill-btn ${this.libraryFilter === 'installed' ? 'active' : ''}" data-filter="installed">
            <span>${isEn ? 'Installed' : 'Instalados'}</span> (${installedCount})
          </button>
          <button class="library-pill-btn ${this.libraryFilter === 'not_installed' ? 'active' : ''}" data-filter="not_installed">
            <span>${isEn ? 'Not Installed' : 'Não Instalados'}</span> (${notInstalledCount})
          </button>
          <button class="library-pill-btn ${this.libraryFilter === 'favorites' ? 'active' : ''}" data-filter="favorites">
            <span>${isEn ? 'Favorites' : 'Favoritos'}</span> (${favoritesCount})
          </button>
        </div>
      </div>
    `;

    if (totalCount === 0 && this.libraryFilter !== 'favorites' && favoritesCount === 0) {
      html += `
        <div class="empty-state">
          <div class="empty-glow"></div>
          <div class="empty-icon-wrap">${azIcon('gamepad', 42)}</div>
          <h2 class="empty-title">${isEn ? 'Your Library is Empty' : 'Sua Biblioteca Está Vazia'}</h2>
          <p class="empty-desc">
            ${isEn
              ? 'Scan your PC to automatically detect installed games, add custom executables, or add games from the Catalog directly to your library.'
              : 'Escaneie seu PC para detectar jogos instalados automaticamente, adicione executáveis manuais ou adicione jogos do Catálogo diretamente à sua biblioteca.'}
          </p>
          <div style="display:flex; gap:0.75rem; justify-content:center; margin-top:1.25rem;">
            <button id="btn-empty-scan-games" class="btn btn-primary btn-glow" style="display:inline-flex; align-items:center; gap:0.4rem;">
              ${azIcon('search', 14)} <span>${isEn ? 'Scan Games on PC' : 'Escanear Jogos no PC'}</span>
            </button>
            <button id="btn-empty-add-game" class="btn btn-secondary">
              ${azIcon('plus', 14)} ${isEn ? 'Add Manually' : 'Cadastrar Manualmente'}
            </button>
          </div>
        </div>
      `;
      this.dom.container.innerHTML = html;
      this.attachLibraryHeaderEvents();
      return;
    }

    if (this.libraryFilter === 'favorites' && filteredItems.length === 0) {
      html += `
        <div class="empty-state" style="padding: 3rem 1rem;">
          <div class="empty-icon-wrap">${azIcon('star', 36)}</div>
          <h2 class="empty-title" style="font-size: 1.15rem;">${isEn ? 'No Favorite Games' : 'Nenhum Jogo Favorito'}</h2>
          <p class="empty-desc" style="font-size: 0.88rem;">${isEn ? 'Click the star icon on any game in the Catalog or Library to save it here.' : 'Clique no ícone de estrela em qualquer jogo do Catálogo ou Biblioteca para salvá-lo aqui.'}</p>
        </div>
      `;
      this.dom.container.innerHTML = html;
      this.attachLibraryHeaderEvents();
      return;
    }

    if (filteredItems.length === 0) {
      html += `
        <div class="empty-state" style="padding: 3rem 1rem;">
          <div class="empty-icon-wrap">${azIcon('search', 36)}</div>
          <h2 class="empty-title" style="font-size: 1.15rem;">${isEn ? 'No games matched the filter' : 'Nenhum jogo encontrado com esse filtro'}</h2>
          <p class="empty-desc" style="font-size: 0.88rem;">${isEn ? 'Try selecting "All Games" or clearing the search box.' : 'Tente selecionar "Todos os Jogos" ou limpar a busca.'}</p>
        </div>
      `;
      this.dom.container.innerHTML = html;
      this.attachLibraryHeaderEvents();
      return;
    }

    if (this.viewMode === 'list') {
      html += `
        <div class="games-table-wrapper library-table-wrapper">
          <table class="games-table library-table">
            <thead>
              <tr>
                <th class="col-cover">${isEn ? 'Cover' : 'Capa'}</th>
                <th class="col-title">${isEn ? 'Game Title' : 'Título do Jogo'}</th>
                <th class="col-platform">${isEn ? 'Platform' : 'Plataforma'}</th>
                <th class="col-playtime">${isEn ? 'Playtime' : 'Tempo de Jogo'}</th>
                <th class="col-status">${isEn ? 'Status' : 'Estado'}</th>
                <th class="col-actions">${isEn ? 'Actions' : 'Ações'}</th>
              </tr>
            </thead>
            <tbody>
      `;

      filteredItems.forEach(item => {
        const isCloudOnly = item.status === 'cloud_only';
        const isUninstalled = !isCloudOnly && (!item.executable_path || item.executable_path.trim() === '' || item.status === 'not_installed');
        const isRunning = !isCloudOnly && !isUninstalled && this.runningSessions.has(item.id);
        const isMissing = !isCloudOnly && !isUninstalled && item.status === 'missing_executable';

        let statusClass = 'ready';
        let statusLabel = isEn ? 'Ready' : 'Pronto';
        if (isCloudOnly) {
          statusClass = 'not_installed';
          statusLabel = isEn ? 'Cloud Library' : 'Na Nuvem';
        } else if (isUninstalled) {
          statusClass = 'not_installed';
          statusLabel = isEn ? 'In Library' : 'Na Biblioteca';
        } else if (isRunning) {
          statusClass = 'running';
          statusLabel = isEn ? 'Running' : 'Em Execução';
        } else if (isMissing) {
          statusClass = 'missing';
          statusLabel = isEn ? 'Missing Executable' : 'Executável Ausente';
        }

        const cleanTitle = this.cleanGameTitle(item.title || '').toLowerCase().trim();
        const rawTitle = (item.title || '').toLowerCase().trim();
        const heroCached = item.bannerUrl || item.banner_url || item.hero_url || this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(rawTitle);
        const resolvedCover = heroCached || item.cover_url || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle) || '';
        const playtimeStr = this.formatPlaytime(item.total_play_time_seconds || 0);

        const uris = item.uris || [];
        const magnetUri = uris.find(u => u.startsWith('magnet:'));
        const directUri = uris.find(u => !u.startsWith('magnet:'));
        const cardGameId = String(item.game_id || item.id);

        html += `
          <tr data-inst-id="${item.id}" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}">
            <td class="col-cover" style="vertical-align: middle;">
              <div class="library-table-cover-wrap">
                ${resolvedCover
                  ? `<img src="${this.escapeHtml(resolvedCover)}" alt="${this.escapeHtml(item.title)}" onerror="this.style.display='none'; if (this.nextElementSibling) this.nextElementSibling.style.display='flex';">
                     <span style="display:none; color:var(--text-muted);">${azIcon('gamepad', 22)}</span>`
                  : `<span style="color:var(--text-muted);">${azIcon('gamepad', 22)}</span>`
                }
              </div>
            </td>
            <td class="col-title" style="vertical-align: middle;">
              <div class="table-title" style="font-size: 1.05rem; font-weight: 700; color: var(--text-white); cursor: pointer; line-height: 1.3;" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}">
                ${this.escapeHtml(item.title)}
              </div>
              <div class="table-title-meta library-title-meta">
                <span class="platform-badge" style="background: rgba(0, 240, 255, 0.15); color: #00f0ff;">
                  ${(item.platform || 'PC').toUpperCase()}
                </span>
                <span class="library-card-status-pill ${statusClass}" style="position: static; display: inline-flex;">
                  <span class="status-dot-sm ${statusClass}"></span>
                  <span>${statusLabel}</span>
                </span>
                <span class="meta-playtime-badge">
                  ${isUninstalled ? (item.file_size || (isEn ? 'Not downloaded' : 'Não baixado')) : playtimeStr}
                </span>
              </div>
            </td>
            <td class="col-platform" style="vertical-align: middle;">
              <span class="platform-badge" style="background: rgba(0, 240, 255, 0.15); color: #00f0ff; font-size: 0.76rem; font-weight: 700; padding: 3px 8px;">
                ${(item.platform || 'PC').toUpperCase()}
              </span>
            </td>
            <td class="col-playtime" style="vertical-align: middle; color: var(--text-secondary); font-size: 0.92rem; font-weight: 600;">
              ${isUninstalled ? (item.file_size || (isEn ? 'Not downloaded' : 'Não baixado')) : playtimeStr}
            </td>
            <td class="col-status" style="vertical-align: middle;">
              <span class="library-card-status-pill ${statusClass}" style="position: static; display: inline-flex; padding: 0.35rem 0.75rem; font-size: 0.78rem;">
                <span class="status-dot-sm ${statusClass}"></span>
                <span>${statusLabel}</span>
              </span>
            </td>
            <td class="col-actions" style="vertical-align: middle; text-align: right;">
              <div style="display: inline-flex; align-items: center; gap: 0.45rem; justify-content: flex-end;">
                ${!isUninstalled ? `
                  <button class="btn btn-primary btn-sm ${isRunning ? 'btn-kill' : ''}" data-action="launch-installed" data-inst-id="${item.id}" ${isMissing && !isRunning ? 'disabled' : ''}>
                    <span>${isRunning ? (isEn ? 'End' : 'Encerrar') : (isEn ? 'Play' : 'Jogar')}</span>
                  </button>
                  <button class="btn btn-secondary btn-sm" data-action="edit-installed" data-inst-id="${item.id}" title="${isEn ? 'Configure' : 'Configurar'}">
                    <span>${azIcon('settings', 13)}</span>
                  </button>
                  <button class="btn btn-secondary btn-sm" data-action="open-folder" data-path="${this.escapeHtml(item.working_dir || item.executable_path)}" title="${isEn ? 'Folder' : 'Pasta'}">
                    <span>${azIcon('folder', 13)}</span>
                  </button>
                ` : (magnetUri ? `
                  <button class="btn btn-magnet btn-sm" data-action="download-lib-torrent" data-inst-id="${item.id}">
                    <span>${azIcon('zap', 13)} Magnet</span>
                  </button>
                ` : (directUri ? `
                  <button class="btn btn-direct btn-sm" data-action="download-lib-direct" data-inst-id="${item.id}">
                    <span>${azIcon('download', 13)} DDL</span>
                  </button>
                ` : `
                  <button class="btn btn-secondary btn-sm" data-action="edit-installed" data-inst-id="${item.id}">
                    <span>${azIcon('link', 13)} Exe</span>
                  </button>
                `))}
                <button class="btn btn-ghost btn-sm btn-fav-card ${isItemFav(item) ? 'is-fav' : ''}" data-action="toggle-fav-installed" data-inst-id="${item.id}" data-game-id="${item.game_id || ''}" title="${isItemFav(item) ? (isEn ? 'Remove from favorites' : 'Remover dos favoritos') : (isEn ? 'Add to favorites' : 'Adicionar aos favoritos')}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="${isItemFav(item) ? '#eab308' : 'none'}" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                </button>
                <button class="btn btn-ghost btn-sm" data-action="delete-installed" data-inst-id="${item.id}" title="${isEn ? 'Remove from library' : 'Remover da biblioteca'}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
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
    } else {
      html += '<div class="games-grid" style="padding: 1.5rem 2rem;">';
      filteredItems.forEach(item => {
        const isCloudOnly = item.status === 'cloud_only';
        const isUninstalled = !isCloudOnly && (!item.executable_path || item.executable_path.trim() === '' || item.status === 'not_installed');
        const isRunning = !isCloudOnly && !isUninstalled && this.runningSessions.has(item.id);
        const isMissing = !isCloudOnly && !isUninstalled && item.status === 'missing_executable';

        let statusClass = 'ready';
        let statusLabel = isEn ? 'Ready' : 'Pronto';
        if (isCloudOnly) {
          statusClass = 'not_installed';
          statusLabel = isEn ? 'Cloud Library' : 'Na Nuvem';
        } else if (isUninstalled) {
          statusClass = 'not_installed';
          statusLabel = isEn ? 'In Library' : 'Na Biblioteca';
        } else if (isRunning) {
          statusClass = 'running';
          statusLabel = isEn ? 'Running' : 'Em Execução';
        } else if (isMissing) {
          statusClass = 'missing';
          statusLabel = isEn ? 'Missing Executable' : 'Executável Ausente';
        }

        const cleanTitle = this.cleanGameTitle(item.title || '').toLowerCase().trim();
        const rawTitle = (item.title || '').toLowerCase().trim();
        const heroCached = item.banner_url || item.hero_url || this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(rawTitle);
        const portraitCached = item.cover_url || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle);
        // Penpot 03 · Library (Grid 2:3) prefers SteamGridDB 2:3 portrait cover
        const resolvedCover = portraitCached || heroCached || '';
        const hasCover = !!resolvedCover;

        const playtimeStr = this.formatPlaytime(item.total_play_time_seconds || 0);

        // Links de download
        const uris = item.uris || [];
        const magnetUri = uris.find(u => u.startsWith('magnet:'));
        const directUri = uris.find(u => !u.startsWith('magnet:'));

        const cardGameId = String(item.game_id || item.id);

        html += `
          <article class="library-card ${statusClass}" data-inst-id="${item.id}" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}" style="cursor: pointer;">
            <div class="library-card-status-pill ${statusClass}">
              <span class="status-dot-sm ${statusClass}"></span>
              <span>${statusLabel}</span>
            </div>

            <div class="card-cover-wrap ${hasCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(item.title)}" data-inst-id="${item.id}" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}" style="cursor: pointer;">
              <div class="card-cover-placeholder">
                <span>${azIcon('gamepad', 26)}</span>
              </div>
              <img class="card-cover-img ${hasCover ? 'loaded' : ''}" ${hasCover ? `src="${this.escapeHtml(resolvedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(item.title)}" loading="lazy" decoding="async" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
            </div>

            <div class="card-content-body">
              <div class="card-top">
                <div class="card-badges">
                  <span class="platform-badge" style="background: rgba(0, 240, 255, 0.15); color: #00f0ff;">
                    ${(item.platform || 'PC').toUpperCase()}
                  </span>
                  ${isUninstalled ? `<span class="tag-badge" style="background: rgba(192, 132, 252, 0.15); color: #c084fc;">${isEn ? 'Not Installed' : 'Não Instalado'}</span>` : ''}
                </div>
              </div>

              <div class="card-title-wrap">
                <h3 class="game-title" title="${this.escapeHtml(item.title)}" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}" style="cursor: pointer;">
                  ${this.escapeHtml(item.title)}
                </h3>
              </div>

              <div class="library-playtime-row">
                ${isUninstalled ? `
                  <span>${isEn ? 'Size:' : 'Tamanho:'}</span>
                  <strong>${item.file_size || (isEn ? 'Not downloaded' : 'Não baixado')}</strong>
                ` : `
                  <span>${isEn ? 'Playtime:' : 'Tempo:'}</span>
                  <strong>${playtimeStr}</strong>
                `}
              </div>

              <!-- Ação Principal -->
              <div class="card-actions" style="margin-top: 0.75rem;">
                ${!isUninstalled ? `
                  <button class="btn-play-game ${isRunning ? 'btn-kill' : ''}" data-action="launch-installed" data-inst-id="${item.id}" ${isMissing && !isRunning ? 'disabled' : ''}>
                    <span>${isRunning ? (isEn ? 'End Process' : 'Encerrar') : (isEn ? 'Play' : 'Jogar')}</span>
                  </button>
                ` : (magnetUri ? `
                  <button class="btn btn-magnet" data-action="download-lib-torrent" data-inst-id="${item.id}" style="width:100%; justify-content:center;">
                    <span>${isEn ? 'Download Torrent' : 'Baixar Torrent'}</span>
                  </button>
                ` : (directUri ? `
                  <button class="btn btn-direct" data-action="download-lib-direct" data-inst-id="${item.id}" style="width:100%; justify-content:center;">
                    <span>${isEn ? 'Download Game' : 'Baixar Jogo'}</span>
                  </button>
                ` : `
                  <button class="btn btn-secondary" data-action="edit-installed" data-inst-id="${item.id}" style="width:100%; justify-content:center;">
                    <span>${isEn ? 'Link Executable (.exe)' : 'Vincular Executável (.exe)'}</span>
                  </button>
                `))}
              </div>

              <!-- Ações Secundárias -->
              <div class="card-actions" style="margin-top: 0.5rem; justify-content: space-between;">
                ${!isUninstalled ? `
                  <button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}" title="${isEn ? 'View Game Profile' : 'Ver Perfil do Jogo'}">
                    <span>${isEn ? 'Details' : 'Detalhes'}</span>
                  </button>
                  <button class="btn btn-secondary btn-sm" data-action="edit-installed" data-inst-id="${item.id}" title="${isEn ? 'Configure game' : 'Configurar jogo'}">
                    <span>${isEn ? 'Configure' : 'Configurar'}</span>
                  </button>
                  <button class="btn btn-secondary btn-sm" data-action="open-folder" data-path="${this.escapeHtml(item.working_dir || item.executable_path)}" title="${isEn ? 'Open folder in Explorer' : 'Abrir pasta no Explorer'}">
                    <span>${isEn ? 'Folder' : 'Pasta'}</span>
                  </button>
                ` : `
                  <button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(cardGameId)}" title="${isEn ? 'View Game Profile' : 'Ver Perfil do Jogo'}">
                    <span>${isEn ? 'Details' : 'Detalhes'}</span>
                  </button>
                `}
                <button class="btn btn-ghost btn-sm btn-fav-card ${isItemFav(item) ? 'is-fav' : ''}" data-action="toggle-fav-installed" data-inst-id="${item.id}" data-game-id="${item.game_id || ''}" title="${isItemFav(item) ? (isEn ? 'Remove from favorites' : 'Remover dos favoritos') : (isEn ? 'Add to favorites' : 'Adicionar aos favoritos')}">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="${isItemFav(item) ? '#eab308' : 'none'}" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                </button>
                <button class="btn btn-ghost btn-sm" data-action="delete-installed" data-inst-id="${item.id}" title="${isEn ? 'Remove from library' : 'Remover da biblioteca'}">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
              </div>
            </div>
          </article>
        `;
      });
      html += '</div>';
    }
    this.dom.container.innerHTML = html;
    this.attachLibraryHeaderEvents();

    // Lazy load de capas faltantes
    if (this.coverObserver) {
      this.dom.container.querySelectorAll('.card-cover-wrap').forEach(wrap => {
        const img = wrap.querySelector('.card-cover-img');
        if (img && !img.dataset.loaded) {
          this.coverObserver.observe(wrap);
        }
      });
    }
  }

GameLinkerApp.prototype.attachLibraryHeaderEvents = function() {
    const addBtn = document.getElementById('btn-open-add-game-modal');
    if (addBtn) addBtn.onclick = () => this.openAddGameModal();
    const emptyAddBtn = document.getElementById('btn-empty-add-game');
    if (emptyAddBtn) emptyAddBtn.onclick = () => this.openAddGameModal();
    const scanBtn = document.getElementById('btn-scan-pc-games');
    if (scanBtn) scanBtn.onclick = () => this.openScanModal();
    const emptyScanBtn = document.getElementById('btn-empty-scan-games');
    if (emptyScanBtn) emptyScanBtn.onclick = () => this.openScanModal();

    // Filtros de tabs da biblioteca
    const filterPills = this.dom.container.querySelectorAll('.library-pill-btn');
    filterPills.forEach(btn => {
      btn.onclick = () => {
        this.libraryFilter = btn.dataset.filter || 'all';
        this.renderLibraryView();
      };
    });
  }

GameLinkerApp.prototype.updateLibraryBadge = function() {
    if (this.dom.libraryBadge) {
      this.dom.libraryBadge.textContent = this.library.length;
    }
    this.renderSidebarLibraryList?.();
  }

GameLinkerApp.prototype.renderSidebarLibraryList = function() {
    const listEl = document.getElementById('sidebar-library-list');
    const countEl = document.getElementById('sidebar-lib-count');
    const searchEl = document.getElementById('sidebar-library-search');
    if (!listEl) return;

    if (searchEl && !searchEl.dataset.bound) {
      searchEl.dataset.bound = 'true';
      searchEl.addEventListener('input', () => {
        this._sidebarLibraryQuery = (searchEl.value || '').toLowerCase().trim();
        this.renderSidebarLibraryList();
      });
    }

    const items = Array.isArray(this.library) ? this.library : [];
    if (countEl) countEl.textContent = items.length;
    const q = (this._sidebarLibraryQuery || '').trim();
    const filtered = q ? items.filter(i => (i.title || '').toLowerCase().includes(q)) : items;

    const isEn = this.currentLang === 'en-US';
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="sidebar-lib-empty">${q ? (isEn ? 'No matches.' : 'Sem correspondências.') : (isEn ? 'Add or download games to see them here.' : 'Adicione ou baixe jogos para aparecerem aqui.')}</div>`;
      return;
    }

    const sorted = filtered.slice().sort((a, b) => {
      const ta = a.last_played_at ? new Date(a.last_played_at).getTime() : 0;
      const tb = b.last_played_at ? new Date(b.last_played_at).getTime() : 0;
      return tb - ta;
    }).slice(0, 60);

    this.clientIconCache = this.clientIconCache || new Map();
    this._iconFetchingSet = this._iconFetchingSet || new Set();

    const activeId = this.activeModalGame?.id ? String(this.activeModalGame.id) : null;
    let html = '';
    const missingIconItems = [];
    sorted.forEach(item => {
      const targetId = item.game_id || item.id;
      const clean = this.cleanGameTitle ? this.cleanGameTitle(item.title || '').toLowerCase().trim() : (item.title || '').toLowerCase().trim();
      const cachedIcon = this.clientIconCache.get(clean);
      const thumb = item.icon_url || cachedIcon || item.cover_url || this.clientCoverCache?.get(clean) || 'icons/icon.png';
      if (!item.icon_url && !cachedIcon && item.title && !this._iconFetchingSet.has(clean)) {
        missingIconItems.push({ clean, title: item.title, targetId: String(targetId) });
      }
      const plat = (item.platform || 'PC').toUpperCase();
      const isInstReady = !!(item.executable_path && item.executable_path.trim() !== '' && item.status !== 'not_installed');
      const isRecompItem = item.is_recomp || item.platform === 'recomp';
      const dotClass = isInstReady ? (isRecompItem ? 'is-recomp' : 'is-ready') : 'is-idle';
      const playStr = item.total_play_time_seconds ? this.formatPlaytime(item.total_play_time_seconds) : (isInstReady ? (isEn ? 'Ready' : 'Pronto') : (isEn ? 'Queued' : 'Na fila'));
      const isActive = activeId && (String(targetId) === activeId || String(item.id) === activeId);

      html += `
        <button type="button" class="sidebar-lib-item ${isActive ? 'is-active' : ''}" data-sidebar-game-id="${this.escapeHtml(String(targetId))}" data-sidebar-inst-id="${this.escapeHtml(String(item.id))}" data-sidebar-clean="${this.escapeHtml(clean)}" title="${this.escapeHtml(item.title)}">
          <img class="sidebar-lib-thumb" src="${this.escapeHtml(thumb)}" alt="" loading="lazy" onerror="this.src='icons/icon.png'">
          <div class="sidebar-lib-meta">
            <span class="sidebar-lib-name">${this.escapeHtml(item.title || 'Jogo')}</span>
            <span class="sidebar-lib-sub">${this.escapeHtml(plat)} • ${this.escapeHtml(playStr)}</span>
          </div>
          <span class="sidebar-lib-status-dot ${dotClass}"></span>
        </button>
      `;
    });
    listEl.innerHTML = html;

    if (missingIconItems.length > 0) {
      const batch = missingIconItems.slice(0, 12);
      const workers = Array.from({ length: Math.min(4, batch.length) }, async () => {
        while (batch.length > 0) {
          const entry = batch.shift();
          if (!entry) break;
          const { clean, title } = entry;
          this._iconFetchingSet.add(clean);
          try {
            const res = await apiFetch(`/api/game-icon?title=${encodeURIComponent(title)}`);
            if (!res.ok) continue;
            const data = await res.json();
            if (data?.success && data.iconUrl) {
              if (this.clientIconCache.size >= 500 && !this.clientIconCache.has(clean)) {
                const oldest = this.clientIconCache.keys().next().value;
                if (oldest !== undefined) this.clientIconCache.delete(oldest);
              }
              this.clientIconCache.set(clean, data.iconUrl);
              listEl.querySelectorAll('.sidebar-lib-item').forEach(btn => {
                if (btn.dataset.sidebarClean === clean) {
                  const img = btn.querySelector('.sidebar-lib-thumb');
                  if (img) img.src = data.iconUrl;
                }
              });
            }
          } catch {}
        }
      });
      Promise.allSettled(workers);
    }

    listEl.querySelectorAll('.sidebar-lib-item').forEach(btn => {
      btn.onclick = () => {
        const gId = btn.dataset.sidebarGameId;
        const iId = btn.dataset.sidebarInstId;
        this.closeProfilesModal?.();
        this.closeSettingsModal?.();
        document.getElementById('downloads-modal')?.classList.add('hidden');
        const inst = this.library.find(x => String(x.id) === String(iId));
        let found = this.getGameById?.(gId) || this.getGameById?.(iId);
        const keyOf = (t) => (this.canonicalGameKey ? this.canonicalGameKey(t || '') : (t || '').toLowerCase().trim());
        if (inst && found && inst.title && found.title && keyOf(found.title) !== keyOf(inst.title)) {
          const instKey = keyOf(inst.title);
          const exactByTitle = this.allGames?.find(g => keyOf(g.title) === instKey);
          if (exactByTitle) {
            return this.openModal(exactByTitle.id, exactByTitle);
          }
        }
        if (found) {
          this.openModal(found.id);
        } else if (inst) {
          this.openModal(inst.game_id || inst.id);
        }
      };
    });
  }
