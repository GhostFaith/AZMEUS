/**
 * AZMEUS - API Client & SteamGridDB Metadata Proxy Services
 */

GameLinkerApp.prototype.testApiKey = async function(overrideKey = null, targetResultEl = null) {
    const customKey = (overrideKey !== null ? overrideKey : (this.dom.steamgridApiKey?.value || '')).trim();
    const isEn = this.currentLang === 'en-US';
    const resultBox = targetResultEl || this.dom.apiTestResult;
    if (resultBox) {
      resultBox.style.display = 'block';
      resultBox.innerHTML = `<span style="color: var(--accent-cyan);"><span class="spinner" style="width: 12px; height: 12px; border-width: 2px;"></span> ${
        customKey
          ? (isEn ? 'Testing custom key on SteamGridDB...' : 'Testando chave personalizada no SteamGridDB...')
          : (isEn ? 'Testing configured SteamGridDB key...' : 'Testando chave SteamGridDB configurada...')
      }</span>`;
    }

    try {
      const resp = await apiFetch('/api/config/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: customKey })
      });
      const data = await resp.json();
      if (resultBox) {
        if (resp.ok && data.success) {
          resultBox.innerHTML = `<span style="color: #10b981; font-weight: 600; display:inline-flex; align-items:center; gap:0.35rem;">${azIcon('check', 13)} ${this.escapeHtml(data.message)}</span>`;
          this.showToast(data.usedDefault
            ? (isEn ? 'SteamGridDB: Connected using AZMEUS default key!' : 'SteamGridDB: Ligação OK com a chave padrão do AZMEUS!')
            : (isEn ? 'SteamGridDB: Connection successful!' : 'SteamGridDB: Conexão bem-sucedida!'), 'success');
        } else {
          resultBox.innerHTML = `<span style="color: #ef4444; font-weight: 600; display:inline-flex; align-items:center; gap:0.35rem;">${azIcon('close', 13)} ${this.escapeHtml(data.message || 'Falha ao conectar.')}</span>`;
          this.showToast(isEn ? 'Error testing SteamGridDB connection.' : 'Erro ao testar chave no SteamGridDB.', 'error');
        }
      }
    } catch (e) {
      if (resultBox) {
        resultBox.innerHTML = `<span style="color: #ef4444;">Erro ao testar chave: ${this.escapeHtml(e.message)}</span>`;
      }
    }
  }

GameLinkerApp.prototype.syncRemoteData = async function() {
    const originalText = this.dom.btnSync.innerHTML;
    this.dom.btnSync.disabled = true;
    this.dom.btnSync.innerHTML = `<span class="spinner" style="width: 14px; height: 14px; border-width: 2px;"></span> Sincronizando...`;

    try {
      const resp = await apiFetch('/api/refresh', { method: 'POST' });
      if (resp.ok) {
        const result = await resp.json();
        this.showToast(result.message || 'Sincronização concluída!', 'success');
        await this.loadSourcesList();
        await this.loadData();
      } else {
        throw new Error('Falha no servidor ao sincronizar.');
      }
    } catch (err) {
      console.error(err);
      this.showToast('Falha na sincronização.', 'error');
    } finally {
      this.dom.btnSync.disabled = false;
      this.dom.btnSync.innerHTML = originalText;
    }
  }

GameLinkerApp.prototype.loadCoverForElement = async function(title, imgEl, wrapEl) {
    if (!title || !imgEl) return;
    const clean = title.toLowerCase().trim();
    const cleanGame = this.cleanGameTitle(title).toLowerCase().trim();
    const placeholder = wrapEl.querySelector('.card-cover-placeholder');

    const applyCover = (url) => {
      imgEl.src = url;
      imgEl.onload = () => {
        imgEl.dataset.loaded = 'true';
        imgEl.classList.add('loaded');
        wrapEl.classList.add('has-cover');
        if (placeholder) {
          placeholder.style.display = 'none';
          placeholder.classList.add('hidden');
        }
        // Se for um card da biblioteca sem capa salva, persiste no library.json
        const instId = wrapEl.dataset.instId;
        if (instId && this.library) {
          const item = this.library.find(i => i.id === instId);
          if (item && !item.cover_url) {
            item.cover_url = url;
            this.saveInstallation(item);
          }
        }
      };
      imgEl.onerror = () => {
        delete imgEl.dataset.loaded;
        imgEl.classList.remove('loaded');
        wrapEl.classList.remove('has-cover');
        if (placeholder) {
          placeholder.style.display = 'flex';
          placeholder.classList.remove('hidden');
        }
      };
    };

    if (this.clientCoverCache.has(clean)) {
      applyCover(this.clientCoverCache.get(clean));
      return;
    }
    if (this.clientCoverCache.has(cleanGame)) {
      applyCover(this.clientCoverCache.get(cleanGame));
      return;
    }

    try {
      const resp = await apiFetch(`/api/cover?title=${encodeURIComponent(title)}`);
      if (resp.ok) {
        const json = await resp.json();
        const coverUrl = json.url || json.coverUrl || (json.data && json.data.url);
        if (json.success && coverUrl) {
          this.clientCoverCache.set(clean, coverUrl);
          this.clientCoverCache.set(cleanGame, coverUrl);
          applyCover(coverUrl);
          return;
        }
      }
    } catch (e) {
      // Fallback nativo Rust se o servidor auxiliar estiver offline
    }

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        const rustCover = await window.__TAURI__.core.invoke('fetch_game_cover', {
          title,
          apiKey: this.settings?.steamgridApiKey || null
        });
        if (rustCover) {
          this.clientCoverCache.set(clean, rustCover);
          this.clientCoverCache.set(cleanGame, rustCover);
          applyCover(rustCover);
        }
      } catch {}
    }
  }

GameLinkerApp.prototype.preloadCoversCache = async function() {
    const populateMapFromCacheObj = (targetMap, cacheObj) => {
      if (!targetMap || !cacheObj) return;
      for (const [k, v] of Object.entries(cacheObj)) {
        const url = typeof v === 'string' ? v : (v && v.url ? v.url : '');
        if (!url) continue;
        const rawKey = k.toLowerCase().trim();
        const cleanKey = this.cleanGameTitle ? this.cleanGameTitle(k).toLowerCase().trim() : rawKey;
        const canonKey = this.canonicalGameTitle ? this.canonicalGameTitle(k).toLowerCase().trim() : cleanKey;
        if (rawKey) targetMap.set(rawKey, url);
        if (cleanKey) targetMap.set(cleanKey, url);
        if (canonKey) targetMap.set(canonKey, url);
      }
    };

    try {
      const [rC, rH, rL] = await Promise.allSettled([
        apiFetch('/api/covers/cache'),
        apiFetch('/api/heroes/cache'),
        apiFetch('/api/logos/cache')
      ]);
      if (rC.status === 'fulfilled' && rC.value.ok) {
        const j = await rC.value.json();
        if (j.success && j.cache) populateMapFromCacheObj(this.clientCoverCache, j.cache);
      }
      if (rH.status === 'fulfilled' && rH.value.ok) {
        const j = await rH.value.json();
        if (j.success && j.cache) populateMapFromCacheObj(this.clientHeroCache, j.cache);
      }
      if (rL.status === 'fulfilled' && rL.value.ok) {
        const j = await rL.value.json();
        if (j.success && j.cache) populateMapFromCacheObj(this.clientLogoCache, j.cache);
      }
      this.applyClientArtOverrides?.();
    } catch {}
  }

GameLinkerApp.prototype.setupCoverObserver = function() {
    if ('IntersectionObserver' in window) {
      this.coverObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const wrap = entry.target;
            const title = wrap.dataset.title;
            const img = wrap.querySelector('.card-cover-img');
            if (title && img && !img.dataset.loaded) {
              this.loadCoverForElement(title, img, wrap);
            }
            observer.unobserve(wrap);
          }
        });
      }, { rootMargin: '300px' });
    }
  }
