/**
 * AZMEUS - Home View & Curated Recommendation Shelves
 */

GameLinkerApp.prototype.renderHomeView = function() {
    const isEn = this.currentLang === 'en-US';
    if (this.dom.paginationContainer) {
      this.dom.paginationContainer.innerHTML = '';
    }

    // Se o catálogo estiver limpo (zero fontes ativas por padrão no Modelo Legal Neutro)
    if (!this.allGames || this.allGames.length === 0) {
      this.dom.container.innerHTML = `
        <div class="home-view">
          <div class="home-hero-banner" style="min-height: 320px;">
            <div class="home-hero-badge">AZMEUS • LANÇADOR NEUTRO & PRIVADO</div>
            <h1 class="home-hero-title">${isEn ? 'Welcome to AZMEUS' : 'Bem-vindo ao AZMEUS'}</h1>
            <p class="home-hero-desc">
              ${isEn
                ? 'Your personal gaming vault and universal desktop launcher. AZMEUS ships 100% clean with zero pre-bundled copyrighted catalogs (DMCA Safe Harbor compliant). Add external community JSON sources in Settings or organize your locally installed games in the Library.'
                : 'A tua central de jogos e lançador desktop universal. O AZMEUS nasce 100% limpo sem catálogos externos protegidos embutidos (em conformidade estrita com o Safe Harbor). Adiciona repositórios comunitários em Definições ou organiza os teus jogos locais na Biblioteca.'}
            </p>
            <div class="home-hero-actions">
              <button class="btn btn-primary btn-glow" onclick="app.openSourcesModal('tab-upload')">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <span>${isEn ? 'Import JSON / Sources' : 'Importar JSON / Fontes'}</span>
              </button>
              <button class="btn btn-secondary" onclick="app.switchView('library')">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                <span>${isEn ? 'Open Local Library' : 'Abrir Biblioteca Local'}</span>
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // Cache em O(N) único das prateleiras para evitar ordenar 34k jogos 3x a cada troca de view
    const cacheLen = this.allGames.length;
    if (!this._homeShelvesCache || this._homeShelvesCache.len !== cacheLen) {
      let spotlightGame = null;
      const seenHot = new Set(), hotNowGames = [];
      const seenRecomp = new Set(), recompGames = [];
      const topCandidates = [];
      const recentCandidates = [];
      const recompKeywords = ['longshot', 'zelda', 'jak and daxter', 'jak ii', 'spider-man 2', 'dino crisis', 'sonic cd', 'racer', 'perfect dark', 'mario 64', 'wipeout'];

      for (let i = 0; i < this.allGames.length; i++) {
        const g = this.allGames[i];
        const key = g.canonicalKey || g._cleanLower || (g.title || '').toLowerCase().trim();
        if (!key) continue;

        if (!spotlightGame && (g.popularity || 0) >= 96000 && (g.bannerUrl || g.coverUrl)) spotlightGame = g;

        // allGames já está pré-ordenado por popularity desc no processData()
        if (hotNowGames.length < 8 && !seenHot.has(key)) {
          seenHot.add(key);
          hotNowGames.push(g);
        }

        if ((g.rating || 0) >= 4.8) {
          topCandidates.push(g);
        }

        if (recompGames.length < 8 && !seenRecomp.has(key)) {
          const lower = g._cleanLower || (g.title || '').toLowerCase();
          if (g.is_recomp || g.platform === 'recomp' || recompKeywords.some(kw => lower.includes(kw))) {
            seenRecomp.add(key);
            recompGames.push(g);
          }
        }

        const ts = g.timestamp || 0;
        if (ts > 0) {
          if (recentCandidates.length < 64) {
            recentCandidates.push(g);
          } else if (ts > (recentCandidates[recentCandidates.length - 1].timestamp || 0)) {
            recentCandidates.push(g);
            recentCandidates.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
            recentCandidates.length = 64;
          }
        }
      }

      if (!spotlightGame) {
        spotlightGame = hotNowGames[0] || this.allGames[0] || null;
      }

      topCandidates.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      const seenTop = new Set(), topWeekGames = [];
      for (const g of topCandidates) {
        const key = g.canonicalKey || g._cleanLower;
        if (!key || seenTop.has(key)) continue;
        seenTop.add(key);
        topWeekGames.push(g);
        if (topWeekGames.length >= 8) break;
      }

      recentCandidates.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      const seenRecent = new Set(), recentGames = [];
      for (const g of recentCandidates) {
        const key = g.canonicalKey || g._cleanLower;
        if (!key || seenRecent.has(key)) continue;
        seenRecent.add(key);
        recentGames.push(g);
        if (recentGames.length >= 8) break;
      }

      this._homeShelvesCache = { len: cacheLen, spotlightGame, hotNowGames, topWeekGames, recompGames, recentGames };
    }

    const { spotlightGame, hotNowGames, topWeekGames, recompGames, recentGames } = this._homeShelvesCache;

    const spotlightHeroBg = spotlightGame && (spotlightGame.bannerUrl || spotlightGame.coverUrl)
      ? `background: linear-gradient(90deg, rgba(11, 17, 26, 0.96) 0%, rgba(11, 17, 26, 0.86) 48%, rgba(11, 17, 26, 0.4) 100%), url('${this.escapeHtml(spotlightGame.bannerUrl || spotlightGame.coverUrl)}') right center / cover no-repeat;`
      : '';

    const continueGames = Array.isArray(this.library)
      ? this.library
          .filter(i => i.executable_path && i.executable_path.trim() !== '' && i.status !== 'not_installed')
          .slice()
          .sort((a, b) => (b.last_played_at ? new Date(b.last_played_at).getTime() : 0) - (a.last_played_at ? new Date(a.last_played_at).getTime() : 0))
          .slice(0, 4)
      : [];

    const isSpotlightRecomp = spotlightGame && (spotlightGame.platform === 'recomp' || spotlightGame.is_recomp);
    const spotlightInstalled = spotlightGame ? this.isGameInstalled(spotlightGame) : null;

    let html = `
      <div class="home-view">
        <!-- Hero Spotlight Banner (Penpot v2) -->
        <div class="home-hero-banner" style="${spotlightHeroBg}">
          <div class="home-hero-tags-row">
            <div class="home-hero-badge">${isSpotlightRecomp ? 'FEATURED • RECOMPLAUNCHER HUB' : `FEATURED • ${spotlightGame ? this.escapeHtml((spotlightGame.genre || 'SPOTLIGHT').toUpperCase()) : 'AZMEUS'}`}</div>
            <div class="home-hero-compat-badge">CONTROLLER READY</div>
          </div>
          <h1 class="home-hero-title">${spotlightGame ? this.escapeHtml(spotlightGame.title) : (isEn ? 'Find Your Next Great Adventure' : 'Descubra Sua Próxima Aventura')}</h1>
          <p class="home-hero-desc">
            ${spotlightGame
              ? `${spotlightGame.year || 2024} • ${this.escapeHtml(spotlightGame.genre || 'Action')} • ${spotlightGame.rating || '4.9'}/5 • ${spotlightGame.fileSize || 'PC Game'}. ${isEn ? 'Explore multi-source downloads, community patches and instant setup.' : 'Disponível em múltiplas fontes com alta velocidade e instalação simplificada.'}`
              : (isEn ? 'Explore handpicked masterworks, trending community recompilations, and top-rated classics across all platforms.' : 'Explore obras-primas selecionadas, recompilações nativas da comunidade e clássicos lendários.')}
          </p>
          <div class="home-hero-actions">
            ${spotlightGame ? (
              isSpotlightRecomp
                ? `<button class="btn btn-primary" onclick="app.openRecompSetupModal(app.getGameById('${this.escapeHtml(String(spotlightGame.id))}'))">
                     <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>
                     <span>${isEn ? 'Setup Recomp' : 'Configurar Recomp'}</span>
                   </button>`
                : (spotlightInstalled
                    ? `<button class="btn btn-primary" onclick="app.launchGame('${this.escapeHtml(String(spotlightInstalled.id))}')">
                         <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"/></svg>
                         <span>${isEn ? 'Play Now' : 'Jogar Agora'}</span>
                       </button>`
                    : `<button class="btn btn-primary" onclick="app.openModal('${this.escapeHtml(String(spotlightGame.id))}')">
                         <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                         <span>${isEn ? 'View Details' : 'Ver Detalhes'}</span>
                       </button>`)
            ) : ''}
            ${spotlightGame && (isSpotlightRecomp || spotlightInstalled) ? `
              <button class="btn btn-secondary" onclick="app.openModal('${this.escapeHtml(String(spotlightGame.id))}')">
                <span>${isEn ? 'View Details' : 'Ver Detalhes'}</span>
              </button>
            ` : ''}
            <button class="btn btn-secondary" onclick="app.surpriseMe()">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>
              <span>${isEn ? 'Surprise Me' : 'Surpreenda-me'}</span>
            </button>
            <button class="btn btn-secondary" onclick="app.switchView('catalog')">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
              <span>${isEn ? 'Browse Catalogue' : 'Explorar Catálogo'}</span>
            </button>
          </div>
        </div>

        ${continueGames.length > 0 ? `
        <!-- Prateleira Continue Playing (Jogos Instalados na Biblioteca) -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">${isEn ? 'Continue Playing' : 'Continuar a Jogar'}</h2>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('library')">
              <span>${isEn ? 'View Library' : 'Ver Biblioteca'}</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${continueGames.map(inst => this.renderHomeInstalledCard(inst)).join('')}
          </div>
        </section>
        ` : ''}

        <!-- Prateleira 1: Destaques do Catálogo -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">${isEn ? 'Catalog Highlights' : 'Destaques do Catálogo'}</h2>
              <p class="home-shelf-subtitle">${isEn ? 'Most sought-after titles across active sources' : 'Os títulos mais procurados nas fontes ativas'}</p>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('catalog')">
              <span>${isEn ? 'Explore All' : 'Ver tudo'}</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${hotNowGames.slice(0, 4).map(g => this.renderHomeCard(g)).join('')}
          </div>
        </section>

        <!-- Prateleira 2: Aclamados pela Crítica -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">${isEn ? 'Critically Acclaimed' : 'Aclamados pela Crítica'}</h2>
              <p class="home-shelf-subtitle">${isEn ? 'Highest community ratings (4.8 - 5.0)' : 'Maiores notas da comunidade (4.8 - 5.0)'}</p>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('catalog')">
              <span>${isEn ? 'Explore All' : 'Ver tudo'}</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${topWeekGames.slice(0, 4).map(g => this.renderHomeCard(g)).join('')}
          </div>
        </section>

        <!-- Prateleira 3: Portes Nativos & Recompilações de PC -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">${isEn ? 'Native PC Ports & Recompilations' : 'Portes Nativos & Recompilações'}</h2>
              <p class="home-shelf-subtitle">${isEn ? 'Native 60+ FPS PC decompilations (no emulator needed)' : 'Projetos nativos de recompilação para PC a 60+ FPS'}</p>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('catalog')">
              <span>${isEn ? 'Explore All' : 'Ver tudo'}</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${recompGames.slice(0, 4).map(g => this.renderHomeCard(g)).join('')}
          </div>
        </section>

        <!-- Prateleira 4: Recém-Adicionados -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">${isEn ? 'Recently Added' : 'Recém-Adicionados'}</h2>
              <p class="home-shelf-subtitle">${isEn ? 'Latest additions across configured repositories' : 'Últimos lançamentos e atualizações no catálogo'}</p>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('catalog')">
              <span>${isEn ? 'Explore All' : 'Ver tudo'}</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${recentGames.slice(0, 4).map(g => this.renderHomeCard(g)).join('')}
          </div>
        </section>
      </div>
    `;

    this.dom.container.innerHTML = html;

    // Observar capas carregadas dinamicamente
    if (this.coverObserver) {
      this.dom.container.querySelectorAll('.card-cover-wrap:not(.has-cover)').forEach(el => {
        this.coverObserver.observe(el);
      });
    }

    // Conectar botões de setup recomp dentro dos cards da Home
    this.dom.container.querySelectorAll('.btn-recomp-setup-trigger').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const gid = btn.dataset.id;
        const g = this.allGames.find(x => String(x.id) === String(gid));
        if (g) this.openRecompSetupModal(g);
      });
    });

    // Conectar botões de play dentro dos cards da Home
    this.dom.container.querySelectorAll('[data-action="play-game"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const gid = btn.dataset.id;
        const g = this.allGames.find(x => String(x.id) === String(gid));
        if (g) {
          const item = this.isGameInstalled(g);
          if (item) this.launchGame(item.id);
        }
      });
    });

    // Conectar cliques nos cards e botões 'Ver Detalhes' da Home
    this.dom.container.querySelectorAll('.game-card, [data-action="view-details"]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('.btn-recomp-setup-trigger, [data-action="play-game"], [data-action="toggle-fav"]')) return;
        e.preventDefault();
        e.stopPropagation();
        const gid = el.dataset.id || el.closest('[data-id]')?.dataset.id;
        if (gid) this.openModal(gid);
      });
    });
  }

GameLinkerApp.prototype.renderHomeInstalledCard = function(inst) {
    if (!inst) return '';
    const isEn = this.currentLang === 'en-US';
    const plat = (inst.platform || 'PC').toUpperCase();
    const cleanTitle = this.cleanGameTitle ? this.cleanGameTitle(inst.title || '').toLowerCase().trim() : (inst.title || '').toLowerCase().trim();
    const portraitCached = inst.cover_url || this.clientCoverCache?.get(cleanTitle) || '';
    const heroCached = inst.banner_url || inst.hero_url || this.clientHeroCache?.get(cleanTitle) || '';
    const cachedCover = this.viewMode === 'list' ? (heroCached || portraitCached) : (portraitCached || heroCached);
    const hasPreloadedCover = !!cachedCover;
    const playStr = inst.total_play_time_seconds ? this.formatPlaytime(inst.total_play_time_seconds) : (isEn ? 'Ready' : 'Pronto');
    const targetId = inst.game_id || inst.id;
    const isRunning = this.runningSessions && this.runningSessions.has(inst.id);
    const achRatio = typeof this.getGameAchProgressPct === 'function' ? this.getGameAchProgressPct(inst.title) : null;
    const achWidth = achRatio !== null ? achRatio : 0;

    const isFav = this.favorites.has(String(targetId));
    const favSvg = azIcon('heart', 14);

    if (this.viewMode === 'list') {
      const sizeStr = inst.file_size ? ` • ${this.escapeHtml(inst.file_size)}` : '';
      return `
        <article class="game-card home-installed-card" data-action="view-details" data-id="${this.escapeHtml(String(targetId))}" style="cursor: pointer;">
          <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(inst.title || '')}" data-action="view-details" data-id="${this.escapeHtml(String(targetId))}">
            <div class="card-cover-placeholder">
              <span class="placeholder-mono-label">92:43 HERO</span>
            </div>
            <img ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(inst.title || '')}" class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" loading="lazy" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
          </div>
          <div class="card-content">
            <div class="card-info-main">
              <h3 class="card-title" title="${this.escapeHtml(inst.title || '')}">${this.escapeHtml(inst.title || '')}</h3>
              <div class="card-meta">
                <span class="platform-badge">${this.escapeHtml(plat)}</span>
                <span class="meta-dot">•</span>
                <span class="meta-year">${inst.year || 2024}${sizeStr}</span>
                <span class="meta-dot">•</span>
                <span style="color: var(--accent-green); font-family: var(--font-mono); font-weight: 600;">${this.escapeHtml(playStr)}</span>
              </div>
            </div>
            <div class="card-actions">
              <button type="button" class="btn btn-primary btn-sm" onclick="event.stopPropagation(); app.launchGame('${this.escapeHtml(String(inst.id))}')">
                ${azIcon('play', 14)}
                <span>${isEn ? 'Play Now' : 'Jogar Agora'}</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(targetId))}">
                <span>${isEn ? 'Details' : 'Detalhes'}</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm btn-icon ${isFav ? 'active' : ''}" data-action="toggle-fav" data-id="${this.escapeHtml(String(targetId))}" title="${isEn ? 'Favorite' : 'Favorito'}">${favSvg}</button>
            </div>
          </div>
        </article>
      `;
    }

    return `
      <article class="game-card home-installed-card" data-action="view-details" data-id="${this.escapeHtml(String(targetId))}" style="cursor: pointer;">
        <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(inst.title || '')}" data-action="view-details" data-id="${this.escapeHtml(String(targetId))}">
          <div class="card-cover-placeholder">
            <span class="placeholder-mono-label">${this.escapeHtml((inst.title || '').toUpperCase().slice(0, 22))}</span>
          </div>
          <img ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(inst.title || '')}" class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" loading="lazy" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
          <div class="card-badges-overlay">
            <span class="card-platform-badge ${this.escapeHtml(inst.platform || 'pc')}">${this.escapeHtml(plat)}</span>
            <span class="card-installed-pill">${isRunning ? (isEn ? 'RUNNING' : 'ATIVO') : (isEn ? 'INSTALLED' : 'INSTALADO')}</span>
          </div>
        </div>
        <div class="card-content">
          <div class="card-v2-row">
            <div class="card-info-main">
              <h3 class="card-title" title="${this.escapeHtml(inst.title || '')}">${this.escapeHtml(inst.title || '')}</h3>
              <div class="card-meta">${this.escapeHtml(playStr)} • ${this.escapeHtml(plat)}${achRatio !== null ? ` • ${achWidth}% ACH` : ''}</div>
            </div>
            <button type="button" class="card-v2-action-btn" onclick="event.stopPropagation(); app.launchGame('${this.escapeHtml(String(inst.id))}')" title="${isEn ? 'Play Now' : 'Jogar'}">
              ${azIcon('play', 13)}
            </button>
          </div>
          <div class="card-v2-ach-track" title="${achRatio !== null ? `${achWidth}%` : 'Ready'}">
            <div class="card-v2-ach-fill" style="width: ${achRatio !== null ? Math.max(achWidth, 4) : 100}%; opacity: ${achRatio !== null ? 1 : 0.35};"></div>
          </div>
        </div>
      </article>
    `;
  }

GameLinkerApp.prototype.renderHomeCard = function(game) {
    if (!game) return '';
    const isEn = this.currentLang === 'en-US';
    const cfg = PLATFORM_CONFIG[game.platform] || {
      name: game.platform,
      badge: (game.platform || 'PC').toUpperCase(),
      color: '#00f0ff',
      bg: 'rgba(0, 240, 255, 0.15)',
      icon: (game.platform || 'PC').toUpperCase()
    };

    const inLibrary = this.getGameInLibrary(game);
    const isInstalled = this.isGameInstalled(game);
    const isRecomp = game.platform === 'recomp' || game.is_recomp;
    const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
    const rawTitle = (game.title || '').toLowerCase().trim();
    const heroCached = game.bannerUrl || this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(rawTitle);
    const portraitCached = game.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle);
    const isV2 = !document.body.getAttribute('data-theme') || document.body.getAttribute('data-theme') === 'azmeus-v2';
    // Penpot spec: Grid = 2:3 portrait cover, Compact List = 92:43 horizontal hero cover
    const cachedCover = this.viewMode === 'list'
      ? (heroCached || portraitCached)
      : (portraitCached || heroCached);
    const hasPreloadedCover = !!cachedCover;

    const ratingVal = game.rating ? game.rating.toFixed(1) : '4.8';
    const shortPlatform = (game.platform || 'PC').toUpperCase();
    const sizeText = game.fileSize ? ` • ${game.fileSize}` : '';
    const metaText = `${game.year || 2024}${sizeText} • ${ratingVal}`;

    if (isV2 && this.viewMode !== 'list') {
      const actionIcon = isInstalled
        ? azIcon('play', 13)
        : (isRecomp ? azIcon('cpu', 13) : azIcon('download', 13));
      const actionBtn = isInstalled
        ? `<button type="button" class="card-v2-action-btn" data-action="play-game" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Play' : 'Jogar'}">${actionIcon}</button>`
        : (isRecomp
            ? `<button type="button" class="card-v2-action-btn btn-recomp-setup-trigger" data-id="${this.escapeHtml(String(game.id))}" title="Setup Recomp">${actionIcon}</button>`
            : `<button type="button" class="card-v2-action-btn" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Details & Download' : 'Detalhes'}">${actionIcon}</button>`);

      return `
        <article class="game-card" style="--card-platform-color: ${cfg.color}; cursor: pointer;" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
          <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(game.title)}" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
            <div class="card-cover-placeholder">
              <span class="placeholder-mono-label">${this.escapeHtml((game.title || '').toUpperCase().slice(0, 22))}</span>
            </div>
            <img ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(game.title)}" class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" loading="lazy" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
            <div class="card-badges-overlay">
              <span class="card-platform-badge ${this.escapeHtml(game.platform || 'pc')}">${this.escapeHtml(shortPlatform)}</span>
              ${isInstalled ? `<span class="card-installed-pill">${isEn ? 'READY' : 'PRONTO'}</span>` : ''}
            </div>
          </div>
          <div class="card-content">
            <div class="card-v2-row">
              <div class="card-info-main">
                <h3 class="card-title" title="${this.escapeHtml(game.title)}">${this.escapeHtml(game.title)}</h3>
                <div class="card-meta">${this.escapeHtml(metaText)}</div>
              </div>
              ${actionBtn}
            </div>
            ${isInstalled ? `<div class="card-v2-ach-track"><div class="card-v2-ach-fill" style="width: 100%;"></div></div>` : ''}
          </div>
        </article>
      `;
    }

    const libraryBadgeHtml = isInstalled
      ? `<div class="card-installed-badge">${azIcon('check', 11)} ${isEn ? 'Installed' : 'Instalado'}</div>`
      : (inLibrary ? `<div class="card-installed-badge in-library" style="background: rgba(192, 132, 252, 0.9); box-shadow: 0 0 10px rgba(192, 132, 252, 0.4);">${azIcon('library', 11)} ${isEn ? 'In Library' : 'Na Biblioteca'}</div>` : '');

    const isFav = this.favorites.has(game.id);
    const sourcesCount = (game.sources && game.sources.length > 1) ? game.sources.length : 0;

    let actionBtnHtml = '';
    if (isRecomp) {
      actionBtnHtml = `<button class="btn btn-primary btn-sm btn-recomp-setup-trigger" data-id="${this.escapeHtml(String(game.id))}">${azIcon('zap', 13)} ${isEn ? 'Setup Recomp' : 'Instalar Recomp'}</button>`;
    } else if (isInstalled) {
      actionBtnHtml = this.viewMode === 'list'
        ? `<button class="btn btn-primary btn-sm" data-action="play-game" data-id="${this.escapeHtml(String(game.id))}">${azIcon('play', 13)} ${isEn ? 'Play Now' : 'Jogar'}</button>
           <button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">${isEn ? 'Details' : 'Detalhes'}</button>`
        : `<button class="btn btn-primary btn-sm" data-action="play-game" data-id="${this.escapeHtml(String(game.id))}">${azIcon('play', 13)} ${isEn ? 'Play Game' : 'Jogar'}</button>`;
    } else {
      actionBtnHtml = this.viewMode === 'list'
        ? `<button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">${azIcon('download', 13)} ${isEn ? 'Download' : 'Baixar'}</button>
           <button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">${isEn ? 'Details' : 'Detalhes'}</button>`
        : `<button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">${azIcon('search', 13)} ${isEn ? 'View Details' : 'Ver Detalhes'}</button>`;
    }

    const favSvg = azIcon('heart', 14);
    const listFavBtnHtml = this.viewMode === 'list'
      ? `<button class="btn btn-secondary btn-sm btn-icon ${isFav ? 'active' : ''}" data-action="toggle-fav" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Favorite' : 'Favorito'}">${favSvg}</button>`
      : '';
    const gridFavBtnHtml = this.viewMode !== 'list'
      ? `<button class="btn btn-secondary btn-sm btn-icon btn-fav-card ${isFav ? 'active' : ''}" data-action="toggle-fav" data-id="${this.escapeHtml(String(game.id))}" title="${isEn ? 'Favorite' : 'Favorito'}">${favSvg}</button>`
      : '';

    return `
      <article class="game-card" style="--card-platform-color: ${cfg.color}; cursor: pointer;" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
        ${libraryBadgeHtml}
        <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(game.title)}" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
          <div class="card-cover-placeholder">
            <div class="placeholder-icon">${azIcon('gamepad', 26)}</div>
          </div>
          <img ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(game.title)}" class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" loading="lazy" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
          <div class="card-badges-overlay">
            <span class="card-platform-badge ${game.platform}">
              <span>${this.escapeHtml(shortPlatform)}</span>
            </span>
            <span class="card-rating-badge">${azIcon('star', 11)} ${ratingVal}</span>
          </div>
        </div>
        <div class="card-content">
          <div class="card-info-main">
            <h3 class="card-title" title="${this.escapeHtml(game.title)}">
              ${this.escapeHtml(game.title)}
            </h3>
            <div class="card-meta">
              <span class="platform-badge" style="background: ${cfg.bg}; color: ${cfg.color};" title="${this.escapeHtml(cfg.badge)}">${this.escapeHtml(shortPlatform)}</span>
              <span class="rating-badge">${azIcon('star', 11)} ${ratingVal}</span>
              <span class="meta-dot">•</span>
              <span class="meta-year">${game.year || 2024}</span>
              <span class="meta-dot">•</span>
              <span class="meta-genre" title="${this.escapeHtml(game.genre || 'Action')}">${this.escapeHtml(game.genre || 'Action')}</span>
              ${sourcesCount > 1 ? `<span class="sources-count-badge">${azIcon('package', 11)} ${sourcesCount}</span>` : ''}
            </div>
          </div>
          <div class="card-actions">
            ${actionBtnHtml}
            ${listFavBtnHtml || gridFavBtnHtml}
          </div>
        </div>
      </article>
    `;
  }

GameLinkerApp.prototype.surpriseMe = function() {
    if (!this.allGames || this.allGames.length === 0) {
      const isEn = this.currentLang === 'en-US';
      this.showToast(isEn ? 'No games loaded yet!' : 'Nenhum jogo carregado ainda!', 'warning');
      return;
    }
    const candidates = this.allGames.filter(g => (g.rating && g.rating >= 4.7) || g.is_recomp || (g.popularity && g.popularity > 1500));
    const pool = candidates.length > 0 ? candidates : this.allGames;
    const picked = pool[Math.floor(Math.random() * pool.length)];

    const isEn = this.currentLang === 'en-US';
    this.showToast(`${isEn ? 'AZMEUS picked' : 'AZMEUS escolheu'}: "${picked.title}"`, 'info');
    this.openModal(picked.id);
  }
