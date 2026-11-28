/**
 * AZMEUS - Recompilation Setup & ROM Picker Modal
 */

GameLinkerApp.prototype.openRecompSetupModal = async function(game, customInstallDir = null) {
    if (!game) return;
    this.activeRecompGame = game;
    const isEn = this.currentLang === 'en-US';

    const modal = document.getElementById('recomp-setup-modal');
    if (!modal) return;

    const titleEl = document.getElementById('recomp-modal-gamename');
    if (titleEl) titleEl.textContent = game.title;

    const descEl = document.getElementById('recomp-modal-desc');
    if (descEl) {
      descEl.textContent = game.descriptionHtml 
        ? game.descriptionHtml.replace(/<[^>]+>/g, '') 
        : (isEn 
            ? 'This native PC recompilation runs at full 60+ FPS without emulation, using game assets extracted directly from your original legally dumped game ROM or disc image.'
            : 'Esta recompilação nativa de PC roda a 60+ FPS sem emulação, utilizando arquivos de jogo extraídos diretamente da sua ROM ou imagem original legalmente adquirida.');
    }

    const reqEl = document.getElementById('recomp-rom-requirements');
    if (reqEl) {
      reqEl.textContent = game.rom_requirements || (isEn 
        ? 'Requires your original game file (.z64, .n64, .v64, .nsp, .nup, .xci, or .iso).'
        : 'Requer o ficheiro/ROM original do seu jogo (.z64, .n64, .v64, .nsp, .nup, .xci ou .iso).');
    }

    const romInput = document.getElementById('recomp-rom-path');
    if (romInput) romInput.value = isEn ? 'Searching local disks...' : 'Buscando nos discos locais...';

    const slug = (game.id || game.title || 'recomp').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    const destInput = document.getElementById('recomp-install-path');
    const defaultDest = customInstallDir || ((game.id === 'src_recomp_longshot' || /longshot|ocarina/i.test(game.title)) ? 'D:\\Games\\Longshot' : `D:\\Games\\${slug}`);
    if (destInput) destInput.value = defaultDest;

    const progSec = document.getElementById('recomp-progress-section');
    if (progSec) progSec.classList.add('hidden');

    const startBtn = document.getElementById('recomp-modal-start-btn');
    if (startBtn) {
      startBtn.classList.remove('hidden');
      startBtn.disabled = false;
      startBtn.innerHTML = `⚡ <span>${isEn ? 'Start Automated Recomp Installation' : 'Iniciar Instalação Automatizada do Recomp'}</span>`;
    }

    const playBtn = document.getElementById('recomp-modal-play-btn');
    if (playBtn) playBtn.classList.add('hidden');

    modal.classList.toggle('in-bigpicture', !!this.bigPictureActive);
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    // Auto-detect ROM
    try {
      const detectRes = await apiFetch(`/api/recomp/detect-rom?title=${encodeURIComponent(game.title)}&gameId=${encodeURIComponent(game.id)}`);
      const detectData = await detectRes.json();
      if (detectData && detectData.found && detectData.romPath) {
        if (romInput) romInput.value = detectData.romPath;
      } else {
        if (romInput) romInput.value = '';
      }
    } catch {
      if (romInput) romInput.value = '';
    }

    // Check status
    try {
      const stRes = await apiFetch(`/api/recomp/status?gameId=${encodeURIComponent(game.id)}&installDir=${encodeURIComponent(destInput.value)}`);
      const stData = await stRes.json();
      if (stData && (stData.status === 'completed' || stData.done) && stData.status !== 'idle' && stData.percent === 100) {
        if (progSec) progSec.classList.remove('hidden');
        const phaseEl = document.getElementById('recomp-status-phase');
        const detailsEl = document.getElementById('recomp-status-details');
        const pctEl = document.getElementById('recomp-status-percent');
        const fillEl = document.getElementById('recomp-progress-fill');
        const etaEl = document.getElementById('recomp-status-eta');
        const terminalEl = document.getElementById('recomp-terminal-box');
        const spinnerEl = document.getElementById('recomp-spinner');

        if (spinnerEl) {
          spinnerEl.classList.remove('recomp-spinner');
          spinnerEl.textContent = '✅';
        }
        if (phaseEl) phaseEl.textContent = isEn ? 'Recomp Ready! ⚡' : 'Recomp Pronto para Jogar! ⚡';
        if (detailsEl) detailsEl.textContent = isEn ? 'Installation and recompilation complete. Game image is ready.' : 'Recompilação e ficheiros gerados com sucesso. Imagem pronta!';
        if (pctEl) pctEl.textContent = '100%';
        if (fillEl) fillEl.style.width = '100%';
        if (etaEl) etaEl.textContent = '';
        if (terminalEl) {
          terminalEl.textContent = Array.isArray(stData.recentLogs) ? stData.recentLogs.join('\n') : (stData.lastLog || 'Build completed.');
        }

        if (startBtn) startBtn.classList.add('hidden');
        if (playBtn) {
          playBtn.classList.remove('hidden');
          playBtn.onclick = () => {
            this.closeRecompSetupModal();
            const gTitle = (game.title || '').toLowerCase();
            const inst = this.library.find(i => i.game_id === String(game.id) || (gTitle && i.title && i.title.toLowerCase() === gTitle));
            if (inst) this.launchGame(inst.id);
          };
        }
      } else if (stData && stData.status === 'building') {
        this.trackRecompProgress(game, destInput.value);
      }
    } catch {}
  }

GameLinkerApp.prototype.trackRecompProgress = function(game, installDir) {
    const isEn = this.currentLang === 'en-US';
    const progSec = document.getElementById('recomp-progress-section');
    const phaseEl = document.getElementById('recomp-status-phase');
    const detailsEl = document.getElementById('recomp-status-details');
    const pctEl = document.getElementById('recomp-status-percent');
    const fillEl = document.getElementById('recomp-progress-fill');
    const etaEl = document.getElementById('recomp-status-eta');
    const terminalEl = document.getElementById('recomp-terminal-box');
    const spinnerEl = document.getElementById('recomp-spinner');
    const startBtn = document.getElementById('recomp-modal-start-btn');
    const playBtn = document.getElementById('recomp-modal-play-btn');

    if (progSec) progSec.classList.remove('hidden');
    if (startBtn) {
      startBtn.disabled = true;
      startBtn.innerHTML = `⏳ <span>${isEn ? 'Compiling in Background...' : 'A Compilar em Segundo Plano...'}</span>`;
    }

    if (this._recompPollTimer) clearInterval(this._recompPollTimer);
    this._recompPollTimer = setInterval(async () => {
      try {
        const res = await apiFetch(`/api/recomp/status?gameId=${encodeURIComponent(game.id)}&installDir=${encodeURIComponent(installDir)}`);
        const data = await res.json();
        if (!data || !data.success) return;

        const pct = data.percent !== undefined ? data.percent : Math.round((data.progress || 0) * 100);
        if (pctEl) pctEl.textContent = `${pct}%`;
        if (fillEl) fillEl.style.width = `${pct}%`;
        if (phaseEl) phaseEl.textContent = data.phase || (isEn ? 'Processing...' : 'A processar...');
        if (detailsEl) detailsEl.textContent = data.details || data.lastLog || '';
        if (etaEl) etaEl.textContent = data.etaFormatted || (data.eta ? `~${Math.round(data.eta / 60)} min` : '');

        if (terminalEl && Array.isArray(data.recentLogs) && data.recentLogs.length > 0) {
          terminalEl.textContent = data.recentLogs.join('\n');
          terminalEl.scrollTop = terminalEl.scrollHeight;
        } else if (terminalEl && data.lastLog) {
          terminalEl.textContent = data.lastLog;
        }

        if (data.status === 'completed' || data.done) {
          clearInterval(this._recompPollTimer);
          if (spinnerEl) {
            spinnerEl.classList.remove('recomp-spinner');
            spinnerEl.textContent = '✅';
          }
          if (phaseEl) phaseEl.textContent = isEn ? 'Ready to Play! ⚡' : 'Pronto para Jogar! ⚡';
          if (detailsEl) detailsEl.textContent = isEn ? 'Build completed successfully.' : 'Compilação concluída com sucesso!';
          if (pctEl) pctEl.textContent = '100%';
          if (fillEl) fillEl.style.width = '100%';
          if (etaEl) etaEl.textContent = '';
          if (startBtn) startBtn.classList.add('hidden');
          if (playBtn) {
            playBtn.classList.remove('hidden');
            playBtn.onclick = () => {
              this.closeRecompSetupModal();
              const inst = this.library.find(i => i.game_id === String(game.id) || (i.title && i.title.toLowerCase() === (game.title || '').toLowerCase()));
              if (inst) this.launchGame(inst.id);
            };
          }
          await this.loadLibrary();
        } else if (data && data.status === 'error') {
          clearInterval(this._recompPollTimer);
          if (spinnerEl) {
            spinnerEl.classList.remove('recomp-spinner');
            spinnerEl.textContent = '❌';
          }
          if (phaseEl) phaseEl.textContent = isEn ? 'Error' : 'Erro na Compilação';
          if (detailsEl) detailsEl.textContent = data.error || (isEn ? 'Build process failed.' : 'O processo de compilação falhou.');
          if (startBtn) {
            startBtn.disabled = false;
            startBtn.innerHTML = `⚡ <span>${isEn ? 'Retry' : 'Tentar Novamente'}</span>`;
          }
        }
      } catch (err) {
        console.warn('Recomp poll error:', err);
      }
    }, 1500);
  }

GameLinkerApp.prototype.closeRecompSetupModal = function() {
    if (this._recompPollTimer) clearInterval(this._recompPollTimer);
    const modal = document.getElementById('recomp-setup-modal');
    if (modal) modal.classList.add('hidden');
    document.body.style.overflow = '';
  }
