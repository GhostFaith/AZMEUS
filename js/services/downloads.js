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
      auto_extract: this.settings.autoExtract !== false,
      auto_add_to_library: true,
      max_download_kbps: Number(this.settings.maxDownloadKBps) || 0,
      downloaded_bytes: 0,
      total_bytes: 0,
      progress_percent: 0,
      speed_bytes_per_sec: 0,
      time_remaining: 0,
      status: 'downloading'
    };

    this.downloads.unshift(task);
    this.updateDownloadsBadge();
    this.showToast(`Download de "${game.title}" iniciado!`, 'info');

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
    if (this.directDownloadPollTimer) clearTimeout(this.directDownloadPollTimer);
    const scheduleNext = () => {
      const hasActive = (this.downloads || []).some(d => d.status === 'downloading' || d.status === 'queued' || d.status === 'connecting' || d.status === 'paused');
      const isViewVisible = this.currentView === 'downloads' || !document.getElementById('downloads-modal')?.classList.contains('hidden');
      const delay = (hasActive || isViewVisible) ? 1000 : (document.hidden ? 30000 : 20000);
      this.directDownloadPollTimer = setTimeout(async () => {
        if (!document.hidden || hasActive || isViewVisible) {
          await this.pollDirectDownloads();
        }
        scheduleNext();
      }, delay);
    };
    scheduleNext();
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
            const prevStatus = local.status;
            const statusChanged = prevStatus !== st.status;
            local.downloaded_bytes = Number(st.downloaded_bytes) || 0;
            local.total_bytes = Number(st.total_bytes) || 0;
            local.progress_percent = Number(st.progress_percent) || 0;
            local.speed_bytes_per_sec = Number(st.speed_bytes_per_sec) || 0;
            local.time_remaining = Number(st.time_remaining) || 0;
            local.status = st.status || local.status;
            local.error_message = st.error_message || null;
            local.file_name = st.file_name || local.file_name;
            local.file_path = st.file_path || local.file_path;
            if (statusChanged) {
              needsFullRender = true;
              if (local.status === 'completed' && prevStatus !== 'completed') {
                this.handlePostDownloadCompleted(local);
              } else if (local.status === 'error' && prevStatus !== 'error') {
                const isEn = this.currentLang === 'en-US';
                const errMsg = local.error_message || (isEn ? 'File not found on source.' : 'Ficheiro não encontrado na fonte.');
                this.showToast(`${local.title || local.file_name || 'Download'}: ${errMsg}`, 'error');
              }
            }
          } else {
            this.downloads.unshift(st);
            if (st.status === 'error' && !st._errorToasted) {
              st._errorToasted = true;
              const isEn = this.currentLang === 'en-US';
              const errMsg = st.error_message || (isEn ? 'File not found on source.' : 'Ficheiro não encontrado na fonte.');
              this.showToast(`${st.title || st.file_name || 'Download'}: ${errMsg}`, 'error');
            }
            needsFullRender = true;
          }
        });

        this.updateDownloadsBadge();
        this.updateLiveNetworkMetrics?.(false);
        const isModalOpen = !document.getElementById('downloads-modal')?.classList.contains('hidden');
        if (this.currentView === 'downloads' || isModalOpen) {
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
          meta.textContent = `${downloadedStr} ${isEn ? 'of' : 'de'} ${totalStr} • ${speedMB} MB/s • ${eta}`;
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
    if (this.torrentPollTimer) clearTimeout(this.torrentPollTimer);
    const scheduleNext = () => {
      const hasActive = (this.torrentTasks || []).some(t => t.status === 'downloading' || t.status === 'seeding' || t.status === 'queued' || t.status === 'paused' || t.status === 'connecting');
      const isViewVisible = this.currentView === 'downloads' || !document.getElementById('downloads-modal')?.classList.contains('hidden');
      const delay = (hasActive || isViewVisible) ? 1000 : (document.hidden ? 30000 : 20000);
      this.torrentPollTimer = setTimeout(async () => {
        if (!document.hidden || hasActive || isViewVisible) {
          await this.pollTorrents();
        }
        scheduleNext();
      }, delay);
    };
    scheduleNext();
  }

GameLinkerApp.prototype.pollTorrents = async function() {
    try {
      const resp = await apiFetch('/api/torrent/list');
      if (resp.ok) {
        const data = await resp.json();
        const now = Date.now();
        const cancelled = this._recentlyCancelledTorrents || new Map();
        const prevMap = new Map((this.torrentTasks || []).map(t => [t.infoHash || t.id, t.status]));
        const incoming = (data.torrents || []).filter(t => {
          const tsId = t.id ? cancelled.get(t.id) : 0;
          const tsHash = t.infoHash ? cancelled.get(t.infoHash) : 0;
          if ((tsId && now - tsId < 5000) || (tsHash && now - tsHash < 5000)) return false;
          return true;
        });

        let stateChanged = incoming.length !== (this.torrentTasks || []).length;
        incoming.forEach(t => {
          const prevStatus = prevMap.get(t.infoHash || t.id);
          if (prevStatus && prevStatus !== t.status) stateChanged = true;
          if ((t.status === 'completed' || t.status === 'seeding') && prevStatus === 'downloading') {
            this.handlePostDownloadCompleted(t);
          }
        });

        this.torrentTasks = incoming;
        this.updateDownloadsBadge();
        this.updateLiveNetworkMetrics?.(false);
        const isModalOpen = !document.getElementById('downloads-modal')?.classList.contains('hidden');
        if (this.currentView === 'downloads' || isModalOpen) {
          if (stateChanged) this.renderDownloadsView();
          else this.updateDownloadsViewLive();
        }
      }
    } catch {
      // Ignora erro de rede periódico
    }
  }

GameLinkerApp.prototype.startTorrentDownload = async function(game, magnetUri, customDir = null) {
    if (!magnetUri) return;
    const isEn = this.currentLang === 'en-US';
    const tempId = `tor_${game.id}_${Date.now()}`;
    const cleanTitle = this.cleanGameTitle(game.title || '').toLowerCase().trim();
    const coverUrl = game.coverUrl || this.clientCoverCache.get(cleanTitle) || (this.library.find(i => this.cleanGameTitle(i.title || '').toLowerCase().trim() === cleanTitle)?.cover_url) || '';
    const bannerUrl = game.bannerUrl || (this.clientHeroCache && this.clientHeroCache.get(cleanTitle)) || '';

    // Mostrar imediatamente na lista de downloads enquanto procura peers e metadados
    if (!Array.isArray(this.torrentTasks)) this.torrentTasks = [];
    const optimisticTask = {
      id: tempId,
      title: game.title || 'Torrent',
      platform: game.platform || 'pc',
      cover_url: coverUrl,
      banner_url: bannerUrl,
      uri: magnetUri,
      infoHash: this.extractInfoHash(magnetUri) || '',
      status: 'connecting',
      progress: 0,
      downloadSpeed: 0,
      uploadSpeed: 0,
      downloaded: 0,
      total: 0,
      numPeers: 0,
      timeRemaining: 0
    };
    this.torrentTasks.unshift(optimisticTask);
    this.updateDownloadsBadge();
    this.closeModal();
    this.switchView('downloads');
    this.renderDownloadsView();

    try {
      await this.autoAddToLibrary(game, magnetUri);
      this.showToast(this.t('toastTorrentStarted'), 'info');
      const destDir = customDir || this.settings.downloadDir || '';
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
          id: tempId
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        throw new Error(data.error || (isEn ? 'Failed to start torrent' : 'Falha ao iniciar torrent'));
      }
      if (data.infoHash) optimisticTask.infoHash = data.infoHash;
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

GameLinkerApp.prototype.stopTorrentSeeding = async function(hash) {
    const isEn = this.currentLang === 'en-US';
    const task = (this.torrentTasks || []).find(t => (t.infoHash && t.infoHash === hash) || (t.id && t.id === hash));
    if (task) {
      task.status = 'completed';
      task.seeding = false;
      task.uploadSpeed = 0;
    }
    this.renderDownloadsView();
    this.updateDownloadsBadge();
    try {
      await apiFetch('/api/torrent/stop-seeding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hash, id: hash })
      });
      this.showToast(isEn ? 'Seeding stopped.' : 'Seeding interrompido com sucesso.', 'info');
    } catch (e) {
      console.warn('Erro ao parar seeding:', e);
    }
  }

GameLinkerApp.prototype.cancelTorrent = async function(hash, skipConfirm = true) {
    const isEn = this.currentLang === 'en-US';
    const task = (this.torrentTasks || []).find(t => (t.infoHash && t.infoHash === hash) || (t.id && t.id === hash));
    const title = task ? task.title : 'Torrent';

    if (!this._recentlyCancelledTorrents) this._recentlyCancelledTorrents = new Map();
    const now = Date.now();
    if (hash) this._recentlyCancelledTorrents.set(hash, now);
    if (task?.id) this._recentlyCancelledTorrents.set(task.id, now);
    if (task?.infoHash) this._recentlyCancelledTorrents.set(task.infoHash, now);

    // Immediately remove from local state
    this.torrentTasks = (this.torrentTasks || []).filter(t => t.infoHash !== hash && t.id !== hash && (!task || (t.id !== task.id && t.infoHash !== task.infoHash)));
    const isModalOpen = !document.getElementById('downloads-modal')?.classList.contains('hidden');
    if (this.currentView === 'downloads' || isModalOpen) this.renderDownloadsView();
    this.updateDownloadsBadge();

    try {
      await apiFetch('/api/torrent/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hash: task?.infoHash || hash, id: task?.id || hash })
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

GameLinkerApp.prototype.handlePostDownloadCompleted = async function(task) {
    if (!task || task._postHandled) return;
    task._postHandled = true;
    const isEn = this.currentLang === 'en-US';
    const filePath = task.file_path || (task.destination_path && task.file_name ? `${task.destination_path}\\${task.file_name}` : '');
    if (!filePath) return;

    const lower = filePath.toLowerCase();
    const isArchive = /\.(zip|rar|7z|tar|gz|tgz)$/i.test(lower);
    if (isArchive && task.auto_extract !== false) {
      this.showToast(isEn ? `Extracting "${task.title}"...` : `Extraindo "${task.title}"...`, 'info');
      await this.extractDownloadTask(task.id, filePath);
    } else {
      await this.inspectAndLinkDownload(task, filePath);
    }
  }

GameLinkerApp.prototype.extractDownloadTask = async function(taskId, explicitPath = null) {
    const isEn = this.currentLang === 'en-US';
    const task = (this.downloads || []).find(t => t.id === taskId) || (this.torrentTasks || []).find(t => (t.infoHash || t.id) === taskId);
    const archivePath = explicitPath || task?.file_path || (task?.destination_path && task?.file_name ? `${task.destination_path}\\${task.file_name}` : '');
    if (!archivePath) {
      this.showToast(isEn ? 'Archive path not found.' : 'Caminho do arquivo não encontrado.', 'warning');
      return;
    }

    try {
      const resp = await apiFetch('/api/post-download/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archivePath })
      });
      const data = await resp.json();
      if (data.success) {
        if (task) task.extracted_dir = data.targetDir;
        this.showToast(isEn ? `Extracted to "${data.targetDir}"!` : `Extraído em "${data.targetDir}"!`, 'success');
        if (task) await this.inspectAndLinkDownload(task, data.targetDir, data.artifacts);
      } else {
        this.showToast(data.error || (isEn ? 'Extraction failed.' : 'Falha na extração.'), 'error');
      }
    } catch (e) {
      this.showToast((isEn ? 'Extraction error: ' : 'Erro ao extrair: ') + e.message, 'error');
    }
  }

GameLinkerApp.prototype.mountDownloadIso = async function(taskId, explicitPath = null) {
    const isEn = this.currentLang === 'en-US';
    const task = (this.downloads || []).find(t => t.id === taskId) || (this.torrentTasks || []).find(t => (t.infoHash || t.id) === taskId);
    const isoPath = explicitPath || task?.file_path || (task?.destination_path && task?.file_name ? `${task.destination_path}\\${task.file_name}` : '');
    if (!isoPath) return;

    try {
      const resp = await apiFetch('/api/post-download/mount-iso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isoPath })
      });
      const data = await resp.json();
      if (data.success) {
        this.showToast(isEn ? `ISO mounted on ${data.driveLetter}!` : `ISO montada em ${data.driveLetter}!`, 'success');
        const installer = data.artifacts?.installers?.[0];
        if (installer) {
          const runSetup = await this.showConfirmModal({
            title: isEn ? 'Installer Found' : 'Instalador Encontrado',
            message: isEn ? `Installer found (${installer}). Run setup now?` : `Instalador encontrado (${installer}). Executar agora?`,
            confirmText: isEn ? 'Yes, run setup' : 'Sim, executar',
            cancelText: isEn ? 'No' : 'Não',
            iconName: 'hardDrive'
          });
          if (runSetup) {
            await apiFetch('/api/post-download/run-installer', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ installerPath: installer, silent: false })
            });
          } else if (data.driveRoot) {
            this.openFolder(data.driveRoot);
          }
        } else if (data.driveRoot) {
          this.openFolder(data.driveRoot);
        }
      } else {
        this.showToast(data.error || (isEn ? 'Failed to mount ISO.' : 'Erro ao montar ISO.'), 'error');
      }
    } catch (e) {
      this.showToast((isEn ? 'ISO mount error: ' : 'Erro ao montar ISO: ') + e.message, 'error');
    }
  }

GameLinkerApp.prototype.inspectAndLinkDownload = async function(task, targetPath, precomputedArtifacts = null) {
    if (!task) return;
    const isEn = this.currentLang === 'en-US';
    let artifacts = precomputedArtifacts;
    if (!artifacts && targetPath) {
      try {
        const res = await apiFetch('/api/post-download/inspect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dirPath: targetPath })
        });
        const data = await res.json();
        if (data.success) artifacts = data.artifacts;
      } catch {}
    }
    if (!artifacts) return;

    const candidateExe = artifacts.executables?.[0] || artifacts.roms?.[0] || '';
    if (candidateExe) {
      const cleanTitle = this.cleanGameTitle(task.title || '').toLowerCase().trim();
      const existing = this.library.find(i =>
        (task.game_id && String(i.game_id) === String(task.game_id)) ||
        this.cleanGameTitle(i.title || '').toLowerCase().trim() === cleanTitle
      );
      if (existing && (!existing.executable_path || existing.status === 'not_installed')) {
        existing.executable_path = candidateExe;
        existing.working_dir = candidateExe.substring(0, Math.max(candidateExe.lastIndexOf('\\'), candidateExe.lastIndexOf('/')));
        existing.status = 'ready';
        await this.saveInstallation(existing, true);
        this.updateLibraryBadge();
        this.showToast(isEn ? `"${task.title}" linked in Library and ready to play!` : `"${task.title}" vinculado na Biblioteca e pronto a jogar!`, 'success');
      }
    } else if (artifacts.installers?.length > 0) {
      const runInst = await this.showConfirmModal({
        title: isEn ? 'Run Game Installer' : 'Executar Instalador',
        message: isEn ? `Installer detected for "${task.title}". Run installer?` : `Instalador detetado para "${task.title}". Executar instalador?`,
        confirmText: isEn ? 'Yes, run' : 'Sim, executar',
        cancelText: isEn ? 'No' : 'Não',
        iconName: 'package'
      });
      if (runInst) {
        await apiFetch('/api/post-download/run-installer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ installerPath: artifacts.installers[0], silent: false })
        });
      }
    }
  }
