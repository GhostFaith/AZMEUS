/**
 * AZMEUS - Direct & Torrent Download Managers
 */

GameLinkerApp.prototype.startDownload = async function(game, downloadUrl, customDir = null) {
    if (!downloadUrl) return;
    await this.autoAddToLibrary(game, downloadUrl);
    const fileName = this.extractFileName(downloadUrl, game.title);
    const destDir = customDir || this.settings.downloadDir || '';
    const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
    const coverUrl = game.coverUrl || this.clientCoverCache.get(cleanTitle) || (this.library.find(i => this.cleanGameTitle(i.title || '').toLowerCase().trim() === cleanTitle)?.cover_url) || '';
    const bannerUrl = game.bannerUrl || (this.clientHeroCache && this.clientHeroCache.get(cleanTitle)) || '';
    const taskId = `dl_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const task = {
      id: taskId,
      game_id: String(game.id || ''),
      title: game.title,
      cover_url: coverUrl,
      banner_url: bannerUrl,
      url: downloadUrl,
      destination_path: destDir,
      file_name: fileName,
      target_extract_dir: '',
      auto_extract: true,
      auto_add_to_library: true,
      downloaded_bytes: 0,
      total_bytes: 0,
      progress_percent: 0,
      speed_bytes_per_sec: 0,
      time_remaining: 0,
      status: 'downloading'
    };

    this.downloads.unshift(task);
    this.updateDownloadsBadge();
    this.showToast(`Download de "${game.title}" iniciado! 📥`, 'info');

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('start_download', { task });
      } catch (err) {
        task.status = 'error';
        task.error_message = String(err);
        this.showToast(`Falha no download nativo: ${err}`, 'error');
      }
    } else {
      try {
        const resp = await apiFetch('/api/download/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: downloadUrl,
            fileName: fileName,
            destDir: destDir,
            taskId: taskId,
            title: game.title,
            platform: game.platform || 'pc',
            cover_url: coverUrl,
            banner_url: bannerUrl,
            game_id: String(game.id || '')
          })
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || data.success === false) {
          throw new Error(data.error || `HTTP ${resp.status}`);
        }
      } catch (e) {
        task.status = 'error';
        task.error_message = String(e && e.message ? e.message : e);
        this.showToast(`Falha ao iniciar download: ${task.error_message}`, 'error');
        console.warn('[Direct Download Request Failed]', e);
      }
      this.startDirectDownloadPolling();
    }

    this.closeModal();
    this.switchView('downloads');
    this.renderDownloadsView();
  }

GameLinkerApp.prototype.startDirectDownloadPolling = function() {
    if (this.directDownloadPollTimer) return;
    this.directDownloadPollTimer = setInterval(() => {
      this.pollDirectDownloads();
    }, 1200);
  }

GameLinkerApp.prototype.pollDirectDownloads = async function() {
    try {
      const resp = await apiFetch('/api/download/list');
      if (resp.ok) {
        const data = await resp.json();
        const serverList = data.downloads || [];
        let needsFullRender = false;

        serverList.forEach(st => {
          const local = this.downloads.find(d => d.id === st.id);
          if (local) {
            const statusChanged = local.status !== st.status;
            local.downloaded_bytes = Number(st.downloaded_bytes) || 0;
            local.total_bytes = Number(st.total_bytes) || 0;
            local.progress_percent = Number(st.progress_percent) || 0;
            local.speed_bytes_per_sec = Number(st.speed_bytes_per_sec) || 0;
            local.time_remaining = Number(st.time_remaining) || 0;
            local.status = st.status || local.status;
            local.error_message = st.error_message || null;
            local.file_name = st.file_name || local.file_name;
            local.file_path = st.file_path || local.file_path;
            if (statusChanged) needsFullRender = true;
          } else {
            this.downloads.unshift(st);
            needsFullRender = true;
          }
        });

        this.updateDownloadsBadge();
        if (this.currentView === 'downloads') {
          if (needsFullRender) this.renderDownloadsView();
          else this.updateDirectDownloadsViewLive();
        }
      }
    } catch {
      // Ignora erro de polling
    }
  }

GameLinkerApp.prototype.updateDirectDownloadsViewLive = function() {
    const isModalOpen = !document.getElementById('downloads-modal')?.classList.contains('hidden');
    if (this.currentView !== 'downloads' && !isModalOpen) return;
    const isEn = this.currentLang === 'en-US';

    (this.downloads || []).forEach(task => {
      const card = document.getElementById(`task-card-${task.id}`);
      if (!card) return;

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
      if (meta && task.status !== 'completed') {
        const downloadedStr = this.formatBytes(task.downloaded_bytes);
        const speedMB = ((task.speed_bytes_per_sec || 0) / (1024 * 1024)).toFixed(2);
        if (totalKnown) {
          const totalStr = this.formatBytes(task.total_bytes);
          const eta = this.formatEta(task.time_remaining);
          meta.textContent = `${downloadedStr} ${isEn ? 'of' : 'de'} ${totalStr} • ${speedMB} MB/s • ⏱️ ${eta}`;
        } else {
          meta.textContent = `${downloadedStr} • ${speedMB} MB/s • ${isEn ? 'unknown size' : 'tamanho desconhecido'}`;
        }
      }
    });
  }

GameLinkerApp.prototype.pauseDownload = async function(id) {
    const task = this.downloads.find(t => t.id === id);
    if (!task) return;
    task.status = 'paused';
    task.speed_bytes_per_sec = 0;
    if (this.currentView === 'downloads') this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/download/pause', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
    } catch {}

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('pause_download', { id });
      } catch (e) {
        console.warn('Tauri pause_download error:', e);
      }
    }
  }

GameLinkerApp.prototype.resumeDownload = async function(id) {
    const task = this.downloads.find(t => t.id === id);
    if (!task) return;
    task.status = 'downloading';
    if (this.currentView === 'downloads') this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/download/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
    } catch {}

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('resume_download', { id });
      } catch (e) {
        console.warn('Tauri resume_download error:', e);
      }
    }
  }

GameLinkerApp.prototype.cancelDownload = async function(id, skipConfirm = true) {
    const isEn = this.currentLang === 'en-US';
    const task = this.downloads.find(t => t.id === id);
    if (!task) {
      try {
        await apiFetch('/api/download/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id })
        });
      } catch {}
      return;
    }

    task.status = 'cancelled';
    this.downloads = this.downloads.filter(t => t.id !== id);
    if (this.currentView === 'downloads') this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/download/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
    } catch {}

    if (window.__TAURI__ && window.__TAURI__.core) {
      try {
        await window.__TAURI__.core.invoke('cancel_download', { id });
      } catch (e) {
        console.warn('Tauri cancel_download error:', e);
      }
    }
    this.showToast(isEn ? `Download of "${task.title}" removed.` : `Download de "${task.title}" removido.`, 'info');
  }

GameLinkerApp.prototype.startTorrentPolling = function() {
    if (this.torrentPollTimer) clearInterval(this.torrentPollTimer);
    this.torrentPollTimer = setInterval(() => {
      this.pollTorrents();
    }, 1500);
  }

GameLinkerApp.prototype.pollTorrents = async function() {
    try {
      const resp = await apiFetch('/api/torrent/list');
      if (resp.ok) {
        const data = await resp.json();
        this.torrentTasks = data.torrents || [];
        this.updateDownloadsBadge();
        if (this.currentView === 'downloads') {
          this.updateDownloadsViewLive();
        }
      }
    } catch {
      // Ignora erro de rede periódico
    }
  }

GameLinkerApp.prototype.startTorrentDownload = async function(game, magnetUri, customDir = null) {
    if (!magnetUri) return;
    try {
      await this.autoAddToLibrary(game, magnetUri);
      this.showToast(this.t('toastTorrentStarted'), 'info');
      const destDir = customDir || this.settings.downloadDir || '';
      const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
      const coverUrl = game.coverUrl || this.clientCoverCache.get(cleanTitle) || (this.library.find(i => this.cleanGameTitle(i.title || '').toLowerCase().trim() === cleanTitle)?.cover_url) || '';
      const bannerUrl = game.bannerUrl || (this.clientHeroCache && this.clientHeroCache.get(cleanTitle)) || '';
      const resp = await apiFetch('/api/torrent/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uri: magnetUri,
          title: game.title,
          platform: game.platform,
          destination_path: destDir,
          downloadDir: destDir,
          cover_url: coverUrl,
          banner_url: bannerUrl,
          id: `tor_${game.id}_${Date.now()}`
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        throw new Error(data.error || 'Falha ao iniciar torrent');
      }
      this.closeModal();
      this.switchView('downloads');
      await this.pollTorrents();
    } catch (e) {
      this.showToast(`Erro ao iniciar download torrent: ${e.message}`, 'error');
    }
  }

GameLinkerApp.prototype.pauseTorrent = async function(hash) {
    const task = (this.torrentTasks || []).find(t => (t.infoHash && t.infoHash === hash) || (t.id && t.id === hash));
    if (task) {
      task.status = 'paused';
      task.downloadSpeed = 0;
    }
    if (this.currentView === 'downloads') this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/torrent/pause', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hash, id: hash })
      });
      await this.pollTorrents();
    } catch (e) {
      console.warn('Erro ao pausar torrent:', e);
    }
  }

GameLinkerApp.prototype.resumeTorrent = async function(hash) {
    const task = (this.torrentTasks || []).find(t => (t.infoHash && t.infoHash === hash) || (t.id && t.id === hash));
    if (task) {
      task.status = 'downloading';
    }
    if (this.currentView === 'downloads') this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/torrent/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hash, id: hash })
      });
      await this.pollTorrents();
    } catch (e) {
      console.warn('Erro ao retomar torrent:', e);
    }
  }

GameLinkerApp.prototype.cancelTorrent = async function(hash, skipConfirm = true) {
    const isEn = this.currentLang === 'en-US';
    const task = (this.torrentTasks || []).find(t => (t.infoHash && t.infoHash === hash) || (t.id && t.id === hash));
    const title = task ? task.title : 'Torrent';

    // Immediately remove from local state
    this.torrentTasks = (this.torrentTasks || []).filter(t => t.infoHash !== hash && t.id !== hash);
    if (this.currentView === 'downloads') this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/torrent/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hash, id: hash })
      });
      await this.pollTorrents();
    } catch (e) {
      console.warn('Erro ao cancelar torrent:', e);
    }
    this.showToast(isEn ? `Torrent "${title}" removed.` : `Download torrent "${title}" removido.`, 'info');
  }

GameLinkerApp.prototype.updateDownloadsBadge = function() {
    const activeDirect = (this.downloads || []).filter(t => t.status === 'downloading').length;
    const activeTorrents = (this.torrentTasks || []).filter(t => t.status === 'downloading').length;
    const totalActive = activeDirect + activeTorrents;

    if (this.dom.downloadsBadge) {
      if (totalActive > 0) {
        this.dom.downloadsBadge.textContent = totalActive;
        this.dom.downloadsBadge.style.display = 'inline-flex';
        this.dom.downloadsBadge.classList.add('active-glow');
      } else {
        this.dom.downloadsBadge.textContent = '0';
        this.dom.downloadsBadge.style.display = 'none';
        this.dom.downloadsBadge.classList.remove('active-glow');
      }
    }

    const bpBadge = document.getElementById('bp-downloads-badge');
    if (bpBadge) {
      if (totalActive > 0) {
        bpBadge.textContent = totalActive;
        bpBadge.classList.remove('hidden');
      } else {
        bpBadge.textContent = '0';
        bpBadge.classList.add('hidden');
      }
    }
  }
