/**
 * AZMEUS - API Client & SteamGridDB Metadata Proxy Services
 */

GameLinkerApp.prototype.testApiKey = async function() {
    const customKey = (this.dom.steamgridApiKey.value || '').trim();
    const resultBox = this.dom.apiTestResult;
    if (resultBox) {
      resultBox.style.display = 'block';
      resultBox.innerHTML = '<span style="color: var(--accent-cyan);"><span class="spinner" style="width: 12px; height: 12px; border-width: 2px;"></span> Testando conexão com SteamGridDB...</span>';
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
          resultBox.innerHTML = `<span style="color: #10b981; font-weight: 600;">✓ ${data.message}</span>`;
          this.showToast('SteamGridDB: Conexão bem-sucedida!', 'success');
        } else {
          resultBox.innerHTML = `<span style="color: #ef4444; font-weight: 600;">✗ ${data.message || 'Falha ao conectar.'}</span>`;
          this.showToast('Erro ao testar chave no SteamGridDB.', 'error');
        }
      }
    } catch (e) {
      if (resultBox) {
        resultBox.innerHTML = `<span style="color: #ef4444;">Erro ao testar chave: ${e.message}</span>`;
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
        }
      }
    } catch (e) {
      // Ignora silenciosamente, mantém o placeholder elegante
    }
  }

GameLinkerApp.prototype.preloadCoversCache = async function() {
    try {
      const resp = await apiFetch('/api/covers/cache');
      if (resp.ok) {
        const json = await resp.json();
        if (json.success && json.cache) {
          for (const [k, v] of Object.entries(json.cache)) {
            const url = typeof v === 'string' ? v : (v && v.url ? v.url : '');
            if (url) {
              const rawKey = k.toLowerCase().trim();
              const cleanKey = this.cleanGameTitle(k).toLowerCase().trim();
              this.clientCoverCache.set(rawKey, url);
              if (cleanKey) this.clientCoverCache.set(cleanKey, url);
            }
          }
        }
      }
    } catch {}

    try {
      const respH = await apiFetch('/api/heroes/cache');
      if (respH.ok) {
        const jsonH = await respH.json();
        if (jsonH.success && jsonH.cache) {
          for (const [k, v] of Object.entries(jsonH.cache)) {
            const url = typeof v === 'string' ? v : (v && v.url ? v.url : '');
            if (url) {
              const rawKey = k.toLowerCase().trim();
              const cleanKey = this.cleanGameTitle(k).toLowerCase().trim();
              this.clientHeroCache.set(rawKey, url);
              if (cleanKey) this.clientHeroCache.set(cleanKey, url);
            }
          }
        }
      }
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
