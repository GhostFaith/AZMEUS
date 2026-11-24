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
          <div class="home-hero-banner" style="min-height: 380px;">
            <div class="home-hero-badge">🛡️ AZMEUS • LANÇADOR NEUTRO & PRIVADO</div>
            <h1 class="home-hero-title">${isEn ? 'Welcome to AZMEUS' : 'Bem-vindo ao AZMEUS'}</h1>
            <p class="home-hero-desc">
              ${isEn
                ? 'Your personal gaming vault and universal desktop launcher. AZMEUS ships 100% clean with zero pre-bundled copyrighted catalogs (DMCA Safe Harbor compliant). Add external community JSON sources in Settings or organize your locally installed games in the Library.'
                : 'A tua central de jogos e lançador desktop universal. O AZMEUS nasce 100% limpo sem catálogos externos protegidos embutidos (em conformidade estrita com o Safe Harbor). Adiciona repositórios comunitários em Definições ou organiza os teus jogos locais na Biblioteca.'}
            </p>
            <div class="home-hero-actions">
              <button class="btn btn-primary btn-glow" onclick="app.openSettings('sources')">
                <span>⚙️</span>
                <span>${isEn ? 'Add External Sources' : 'Adicionar Fontes Externas'}</span>
              </button>
              <button class="btn btn-secondary" onclick="app.switchView('library')">
                <span>📁</span>
                <span>${isEn ? 'Open Local Library' : 'Abrir Biblioteca Local'}</span>
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // 0. Escolher um grande jogo de destaque (Spotlight Game) para o Hero Banner
    let spotlightGame = null;
    if (this.allGames && this.allGames.length > 0) {
      spotlightGame = this.allGames.find(g => g.popularity >= 96000 && (g.bannerUrl || g.coverUrl)) ||
                      this.allGames.find(g => g.popularity >= 96000) ||
                      this.allGames.find(g => g.bannerUrl) ||
                      this.allGames[0];
    }

    // 1. Hot Now: Top popularidade com títulos únicos (Grandes Blockbusters AAA)
    const seenHot = new Set();
    const hotNowGames = [];
    const sortedByPop = this.allGames.slice().sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    for (const g of sortedByPop) {
      const key = this.canonicalGameKey(g.title || '') || (g.title || '').toLowerCase().trim();
      if (!key || seenHot.has(key)) continue;
      seenHot.add(key);
      hotNowGames.push(g);
      if (hotNowGames.length >= 8) break;
    }

    // 2. Top Games of the Week: Alta avaliação (>= 4.8)
    const seenTop = new Set();
    const topWeekGames = [];
    const sortedByRating = this.allGames.slice().sort((a, b) => (b.rating || 0) - (a.rating || 0));
    for (const g of sortedByRating) {
      if ((g.rating || 0) < 4.8) continue;
      const key = this.canonicalGameKey(g.title || '') || (g.title || '').toLowerCase().trim();
      if (!key || seenTop.has(key)) continue;
      seenTop.add(key);
      topWeekGames.push(g);
      if (topWeekGames.length >= 8) break;
    }

    // 3. Portes Nativos & Comunidade PC Recomp (Prateleira dedicada exclusivamente a projetos Recomp)
    const recompKeywords = ['longshot', 'zelda', 'jak and daxter', 'jak ii', 'spider-man 2', 'dino crisis', 'sonic cd', 'racer', 'perfect dark', 'mario 64', 'wipeout'];
    const seenRecomp = new Set();
    const recompGames = [];
    for (const g of this.allGames) {
      const lower = (g.title || '').toLowerCase();
      const isRecompMatch = g.is_recomp || g.platform === 'recomp' || recompKeywords.some(kw => lower.includes(kw));
      if (!isRecompMatch) continue;
      const key = this.canonicalGameKey(g.title || '') || (g.title || '').toLowerCase().trim();
      if (!key || seenRecomp.has(key)) continue;
      seenRecomp.add(key);
      recompGames.push(g);
      if (recompGames.length >= 8) break;
    }

    // 4. Recém-Adicionados & Lançamentos Recentes
    const seenRecent = new Set();
    const recentGames = [];
    const sortedByDate = this.allGames.slice().sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    for (const g of sortedByDate) {
      const key = this.canonicalGameKey(g.title || '') || (g.title || '').toLowerCase().trim();
      if (!key || seenRecent.has(key)) continue;
      seenRecent.add(key);
      recentGames.push(g);
      if (recentGames.length >= 8) break;
    }

    const spotlightHeroBg = spotlightGame && (spotlightGame.bannerUrl || spotlightGame.coverUrl)
      ? `background: linear-gradient(90deg, rgba(3, 4, 8, 0.96) 0%, rgba(3, 4, 8, 0.88) 45%, rgba(3, 4, 8, 0.35) 100%), url('${this.escapeHtml(spotlightGame.bannerUrl || spotlightGame.coverUrl)}') right center / cover no-repeat;`
      : '';

    let html = `
      <div class="home-view">
        <!-- Hero Spotlight Banner com Surprise Me & Destaque (Inspirado no Hydra Launcher) -->
        <div class="home-hero-banner" style="${spotlightHeroBg}">
          <div class="home-hero-badge">✨ AZMEUS SPOTLIGHT • ${spotlightGame ? this.escapeHtml(spotlightGame.genre || 'DESTAQUE') : 'DESTAQUE'}</div>
          <h1 class="home-hero-title">${spotlightGame ? this.escapeHtml(spotlightGame.title) : (isEn ? 'Find Your Next Great Adventure' : 'Descubra Sua Próxima Aventura')}</h1>
          <p class="home-hero-desc">
            ${spotlightGame 
              ? `${spotlightGame.year || 2024} • ${this.escapeHtml(spotlightGame.genre || 'Action')} • ★ ${spotlightGame.rating || '4.9'} • ${spotlightGame.fileSize || 'PC Game'}. ${isEn ? 'Explore multi-source downloads, community patches and instant setup.' : 'Disponível em múltiplas fontes com alta velocidade e instalação simplificada.'}`
              : (isEn ? 'Explore handpicked masterworks, trending community recompilations, and top-rated classics across all platforms.' : 'Explore obras-primas selecionadas, recompilações nativas da comunidade e clássicos lendários.')}
          </p>
          <div class="home-hero-actions">
            ${spotlightGame ? `
              <button class="btn btn-primary btn-glow" onclick="app.openModal('${this.escapeHtml(String(spotlightGame.id))}')">
                <span>🎮</span>
                <span>${isEn ? 'View Game Details' : 'Ver Detalhes do Jogo'}</span>
              </button>
            ` : ''}
            <button class="btn btn-surprise-me" onclick="app.surpriseMe()">
              <span>🎲</span>
              <span>${isEn ? 'Surprise Me!' : 'Me Surpreenda!'}</span>
            </button>
            <button class="btn btn-secondary" onclick="app.switchView('catalog')">
              <span>🔍</span>
              <span>${isEn ? 'Browse Catalogue' : 'Explorar Catálogo'}</span>
            </button>
          </div>
        </div>

        <!-- Prateleira 1: Em Alta no AZMEUS / Hot Now -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">🔥 ${isEn ? 'Hot Now • Trending Blockbusters' : 'Em Alta Agora • Grandes Sucessos'}</h2>
              <p class="home-shelf-subtitle">${isEn ? 'The most played and sought-after blockbusters worldwide' : 'Os maiores sucessos AAA e títulos mais procurados do momento'}</p>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('catalog')">
              <span>${isEn ? 'View all' : 'Ver tudo'}</span> <span>→</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${hotNowGames.map(g => this.renderHomeCard(g)).join('')}
          </div>
        </section>

        <!-- Prateleira 2: Aclamados pela Crítica / Top Games of the Week -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">🏆 ${isEn ? 'Critically Acclaimed • Top Rated' : 'Aclamados pela Crítica • Maiores Notas'}</h2>
              <p class="home-shelf-subtitle">${isEn ? 'Critically acclaimed masterworks & highest community ratings (★ 4.8 - 5.0)' : 'Obras-primas lendárias com notas máximas da comunidade (★ 4.8 - 5.0)'}</p>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('catalog')">
              <span>${isEn ? 'View all' : 'Ver tudo'}</span> <span>→</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${topWeekGames.map(g => this.renderHomeCard(g)).join('')}
          </div>
        </section>

        <!-- Prateleira 3: Portes Nativos & Recompilações de PC -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">⚡ ${isEn ? 'Native PC Ports & Recompilations' : 'Portes Nativos & Recompilações de PC'}</h2>
              <p class="home-shelf-subtitle">${isEn ? 'Native 60+ FPS PC decompilations & community rebuilds (no emulator needed)' : 'Projetos nativos de recompilação para PC a 60+ FPS sem necessidade de emulador'}</p>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('catalog')">
              <span>${isEn ? 'View all' : 'Ver tudo'}</span> <span>→</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${recompGames.map(g => this.renderHomeCard(g)).join('')}
          </div>
        </section>

        <!-- Prateleira 4: Recém-Adicionados & Novos Repacks -->
        <section class="home-shelf">
          <div class="home-shelf-header">
            <div class="home-shelf-title-wrap">
              <h2 class="home-shelf-title">🆕 ${isEn ? 'Recently Added & Fresh Repacks' : 'Recém-Adicionados & Novos Repacks'}</h2>
              <p class="home-shelf-subtitle">${isEn ? 'Latest game uploads, releases and repack additions' : 'Últimos lançamentos e atualizações disponibilizados no catálogo'}</p>
            </div>
            <button class="home-shelf-more" onclick="app.switchView('catalog')">
              <span>${isEn ? 'View all' : 'Ver tudo'}</span> <span>→</span>
            </button>
          </div>
          <div class="home-shelf-grid">
            ${recentGames.map(g => this.renderHomeCard(g)).join('')}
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
          if (item) this.launchInstalledGame(item);
        }
      });
    });

    // Conectar cliques nos cards e botões 'Ver Detalhes' da Home
    this.dom.container.querySelectorAll('.game-card, [data-action="view-details"]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('.btn-recomp-setup-trigger, [data-action="play-game"]')) return;
        e.preventDefault();
        e.stopPropagation();
        const gid = el.dataset.id || el.closest('[data-id]')?.dataset.id;
        if (gid) this.openModal(gid);
      });
    });
  }

GameLinkerApp.prototype.renderHomeCard = function(game) {
    if (!game) return '';
    const isEn = this.currentLang === 'en-US';
    const cfg = PLATFORM_CONFIG[game.platform] || {
      name: game.platform,
      badge: (game.platform || 'PC').toUpperCase(),
      color: '#00f0ff',
      bg: 'rgba(0, 240, 255, 0.15)',
      icon: '🎮'
    };

    const inLibrary = this.getGameInLibrary(game);
    const isInstalled = this.isGameInstalled(game);
    const isRecomp = game.platform === 'recomp' || game.is_recomp;
    const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
    const rawTitle = (game.title || '').toLowerCase().trim();
    const heroCached = game.bannerUrl || this.clientHeroCache.get(cleanTitle) || this.clientHeroCache.get(rawTitle);
    const cachedCover = (this.viewMode === 'list' && heroCached) ? heroCached : (game.coverUrl || this.clientCoverCache.get(cleanTitle) || this.clientCoverCache.get(rawTitle) || heroCached);
    const hasPreloadedCover = !!cachedCover;

    const ratingVal = game.rating ? game.rating.toFixed(1) : '4.8';

    const libraryBadgeHtml = isInstalled
      ? `<div class="card-installed-badge">✔ ${isEn ? 'Installed' : 'Instalado'}</div>`
      : (inLibrary ? `<div class="card-installed-badge in-library" style="background: rgba(192, 132, 252, 0.9); box-shadow: 0 0 10px rgba(192, 132, 252, 0.4);">📥 ${isEn ? 'In Library' : 'Na Biblioteca'}</div>` : '');

    const isFav = this.favorites.has(game.id);
    const sourcesCount = (game.sources && game.sources.length > 1) ? game.sources.length : 0;

    let actionBtnHtml = '';
    if (isRecomp) {
      actionBtnHtml = `<button class="btn btn-primary btn-sm btn-recomp-setup-trigger" data-id="${this.escapeHtml(String(game.id))}">⚡ ${isEn ? 'Setup Recomp' : 'Instalar Recomp'}</button>`;
    } else if (isInstalled) {
      actionBtnHtml = `<button class="btn btn-primary btn-sm" data-action="play-game" data-id="${this.escapeHtml(String(game.id))}">▶ ${isEn ? 'Play Game' : 'Jogar'}</button>`;
    } else {
      actionBtnHtml = `<button class="btn btn-secondary btn-sm" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">🔍 ${isEn ? 'View Details' : 'Ver Detalhes'}</button>`;
    }

    const favBtnHtml = this.viewMode === 'list'
      ? `<button class="btn btn-secondary btn-sm btn-icon ${isFav ? 'active' : ''}" data-action="toggle-fav" data-id="${this.escapeHtml(String(game.id))}" title="Favorito"><span>${isFav ? '⭐' : '☆'}</span></button>`
      : '';

    return `
      <article class="game-card" style="--card-platform-color: ${cfg.color}; cursor: pointer;" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
        ${libraryBadgeHtml}
        <div class="card-cover-wrap ${hasPreloadedCover ? 'has-cover' : ''}" data-title="${this.escapeHtml(game.title)}" data-action="view-details" data-id="${this.escapeHtml(String(game.id))}">
          <div class="card-cover-placeholder">
            <div class="placeholder-icon">${cfg.icon || '🎮'}</div>
          </div>
          <img ${hasPreloadedCover ? `src="${this.escapeHtml(cachedCover)}" data-loaded="true"` : ''} alt="${this.escapeHtml(game.title)}" class="card-cover-img ${hasPreloadedCover ? 'loaded' : ''}" loading="lazy" onload="this.classList.add('loaded'); this.dataset.loaded='true';" onerror="this.classList.remove('loaded'); delete this.dataset.loaded;">
          <div class="card-badges-overlay">
            <span class="card-platform-badge ${game.platform}">
              <span>${cfg.icon || '🎮'}</span>
              <span>${this.escapeHtml(cfg.badge)}</span>
            </span>
            <span class="card-rating-badge">★ ${ratingVal}</span>
          </div>
        </div>
        <div class="card-content">
          <div class="card-info-main">
            <h3 class="card-title" title="${this.escapeHtml(game.title)}">
              ${this.escapeHtml(game.title)}
            </h3>
            <div class="card-meta">
              <span class="platform-badge" style="background: ${cfg.bg}; color: ${cfg.color};">${cfg.badge}</span>
              <span class="rating-badge">★ ${ratingVal}</span>
              <span>•</span>
              <span class="meta-year">${game.year || 2024}</span>
              <span>•</span>
              <span class="meta-genre">${this.escapeHtml(game.genre || 'Action')}</span>
              ${game.fileSize && game.fileSize !== '0 B' ? `<span>•</span><span class="meta-size">${game.fileSize}</span>` : ''}
              ${sourcesCount > 1 ? `<span class="sources-count-badge">📦 ${sourcesCount} ${isEn ? 'sources' : 'fontes'}</span>` : ''}
            </div>
          </div>
          <div class="card-actions">
            ${actionBtnHtml}
            ${favBtnHtml}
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
    this.showToast(`🎲 ${isEn ? 'AZMEUS picked' : 'AZMEUS escolheu'}: "${picked.title}"! 🎮`, 'info');
    this.openModal(picked.id);
  }
