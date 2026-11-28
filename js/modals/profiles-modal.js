/**
 * AZMEUS - Player Profiles, Achievements & Cloud Saves Modal
 */

GameLinkerApp.prototype.initProfilesEngine = async function() {
    try {
      const res = await apiFetch('/api/profiles');
      if (res.ok) {
        this.profilesData = await res.json();
        this.updateProfileTopbarUI();
      }
    } catch (e) {}

    // btn-profile-pill removed from topbar - profile opens only via sidebar
    const sidebarBtn = document.getElementById('sidebar-profile-btn');
    if (sidebarBtn) {
      sidebarBtn.onclick = () => this.openProfilesModal();
    }

    const modal = document.getElementById('profiles-modal');
    const backBtn = document.getElementById('profiles-back-btn');
    const doneBtn = document.getElementById('profiles-modal-done-btn');
    if (backBtn) backBtn.onclick = () => this.closeProfilesModal();
    if (doneBtn) doneBtn.onclick = () => this.closeProfilesModal();

    // Sub-abas do Modal de Perfis
    document.querySelectorAll('.profile-tab-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.profile-tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.profile-tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        const target = document.getElementById(btn.dataset.tab);
        if (target) target.classList.add('active');

        // Atualizações sob demanda conforme a aba clicada
        if (btn.dataset.tab === 'tab-profile-auth') {
          this.refreshAuthUI();
        } else if (btn.dataset.tab === 'tab-profile-cloud') {
          this.refreshCloudUI();
        } else if (btn.dataset.tab === 'tab-profile-achievements') {
          this.renderAchievementsList();
        }
      };
    });

    // Alternar Sub-abas de Login vs Registo
    const subLoginBtn = document.getElementById('btn-auth-subtab-login');
    const subRegBtn = document.getElementById('btn-auth-subtab-register');
    const paneLogin = document.getElementById('auth-pane-login');
    const paneReg = document.getElementById('auth-pane-register');

    if (subLoginBtn && subRegBtn && paneLogin && paneReg) {
      subLoginBtn.onclick = () => {
        subLoginBtn.classList.add('active');
        subRegBtn.classList.remove('active');
        paneLogin.classList.remove('hidden');
        paneReg.classList.add('hidden');
      };
      subRegBtn.onclick = () => {
        subRegBtn.classList.add('active');
        subLoginBtn.classList.remove('active');
        paneReg.classList.remove('hidden');
        paneLogin.classList.add('hidden');
      };
    }

    // Submissão de Login Real (Email + Senha)
    const btnSubmitLogin = document.getElementById('btn-submit-login');
    if (btnSubmitLogin) {
      btnSubmitLogin.onclick = async () => {
        const email = document.getElementById('input-login-email')?.value?.trim();
        const password = document.getElementById('input-login-password')?.value;
        if (!email || !password) {
          this.showToast('Introduza o seu email e palavra-passe!', 'error');
          return;
        }
        try {
          const res = await apiFetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
          });
          const data = await res.json();
          if (data.success) {
            this.showToast(`Sessão iniciada! Bem-vindo(a), ${data.user.name}`, 'success');
            await this.initProfilesEngine();
            await this.refreshAuthUI();
          } else {
            this.showToast(data.error || 'Credenciais inválidas.', 'error');
          }
        } catch (e) {
          this.showToast('Erro de ligação: ' + e.message, 'error');
        }
      };
    }

    // Submissão de Registo Real (Username + Email + Senha + Avatar)
    const btnSubmitReg = document.getElementById('btn-submit-register');
    if (btnSubmitReg) {
      btnSubmitReg.onclick = async () => {
        const username = document.getElementById('input-register-username')?.value?.trim();
        const email = document.getElementById('input-register-email')?.value?.trim();
        const password = document.getElementById('input-register-password')?.value;
        const avatar = document.getElementById('select-register-avatar')?.value || 'icons/icon.png';
        if (!username || !email || !password) {
          this.showToast('Preencha o nome, email e palavra-passe!', 'error');
          return;
        }
        try {
          const res = await apiFetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: username, email, password, avatar })
          });
          const data = await res.json();
          if (data.success) {
            this.showToast(`Conta criada com sucesso! Bem-vindo(a), ${data.user.name}`, 'success');
            await this.initProfilesEngine();
            await this.refreshAuthUI();
          } else {
            this.showToast(data.error || 'Erro ao criar conta.', 'error');
          }
        } catch (e) {
          this.showToast('Erro de ligação: ' + e.message, 'error');
        }
      };
    }

    // Terminar Sessão / Logout
    const btnLogout = document.getElementById('btn-account-logout');
    if (btnLogout) {
      btnLogout.onclick = async () => {
        try {
          const res = await apiFetch('/api/auth/logout', { method: 'POST' });
          const data = await res.json();
          if (data.success) {
            this.showToast('Sessão terminada com sucesso.', 'info');
            await this.initProfilesEngine();
            await this.refreshAuthUI();
          }
        } catch (e) {
          this.showToast('Erro ao terminar sessão: ' + e.message, 'error');
        }
      };
    }

    // Vincular Cloud Saves (Google Drive / OneDrive / Pasta Cloud)
    const browseCloudBtn = document.getElementById('btn-browse-cloud-folder');
    if (browseCloudBtn) {
      browseCloudBtn.onclick = async () => {
        const picked = await this.pickFolder(this.currentLang === 'en-US' ? 'Select cloud sync folder (Google Drive / OneDrive)' : 'Selecione a pasta de sincronização (Google Drive / OneDrive)');
        const folderInput = document.getElementById('input-cloud-sync-folder');
        if (picked && folderInput) folderInput.value = picked;
      };
    }

    const btnGDriveConnect = document.getElementById('btn-gdrive-connect');
    if (btnGDriveConnect) {
      btnGDriveConnect.onclick = async () => {
        const email = document.getElementById('input-gdrive-email')?.value?.trim();
        const syncFolder = document.getElementById('input-cloud-sync-folder')?.value?.trim() || '';
        if (!email) {
          this.showToast('Introduza o seu email da conta cloud!', 'error');
          return;
        }
        try {
          const res = await apiFetch('/api/saves/cloud/connect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, syncFolder })
          });
          const data = await res.json();
          if (data.success) {
            this.showToast(`${data.config?.cloudProvider || 'Cloud'} vinculado com sucesso (${data.config.accountEmail})!`, 'success');
            await this.refreshCloudUI();
          } else {
            this.showToast(data.error || 'Erro ao conectar Cloud Saves', 'error');
          }
        } catch (e) {
          this.showToast('Erro de ligação: ' + e.message, 'error');
        }
      };
    }

    // Desconectar Cloud
    const btnGDriveDisconnect = document.getElementById('btn-gdrive-disconnect');
    if (btnGDriveDisconnect) {
      btnGDriveDisconnect.onclick = async () => {
        try {
          const res = await apiFetch('/api/saves/cloud/disconnect', { method: 'POST' });
          const data = await res.json();
          if (data.success) {
            this.showToast('Cloud Saves desconectado.', 'info');
            await this.refreshCloudUI();
          }
        } catch (e) {
          this.showToast('Erro ao desconectar: ' + e.message, 'error');
        }
      };
    }

    // Sincronização Cloud Manual
    const cloudSyncBtn = document.getElementById('btn-cloud-manual-sync');
    if (cloudSyncBtn) {
      cloudSyncBtn.onclick = async () => {
        this.showToast('A sincronizar snapshots na nuvem...', 'info');
        try {
          const res = await apiFetch('/api/saves/cloud/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: 'all' })
          });
          const data = await res.json();
          if (data.success) {
            const count = data.syncedFiles ?? ((data.pushed || 0) + (data.pulled || 0));
            this.showToast(`Sincronização concluída! (${count} ficheiro(s) sincronizado(s) em ${data.provider || 'Cloud'})`, 'success');
            await this.refreshCloudUI();
          } else {
            this.showToast(data.error || 'Falha na sincronização.', 'error');
          }
        } catch (e) {
          this.showToast(`Erro na sincronização: ${e.message}`, 'error');
        }
      };
    }

    // Abrir pasta local de snapshots
    const openFolderBtn = document.getElementById('btn-cloud-open-folder');
    if (openFolderBtn) {
      openFolderBtn.onclick = () => {
        if (this.lastCloudSavesRoot) {
          this.openFolder(this.lastCloudSavesRoot);
        } else {
          this.showToast('Pasta de snapshots: backups\\saves', 'info');
        }
      };
    }
  }

GameLinkerApp.prototype.openProfilesModal = async function() {
    const modal = document.getElementById('profiles-modal');
    if (!modal) return;

    await this.initProfilesEngine();
    const active = this.activeProfile;
    const avSrc = (active?.avatar && (active.avatar.startsWith('http') || active.avatar.includes('/'))) ? active.avatar : 'icons/icon.png';

    // Atualiza Overview
    const oName = document.getElementById('overview-name');
    const oAvatar = document.getElementById('overview-avatar');
    const oLevel = document.getElementById('overview-level-badge');
    const oEmail = document.getElementById('overview-email');
    const oXpFill = document.getElementById('overview-xp-fill');
    const oXpText = document.getElementById('overview-xp-text');
    if (oName) oName.textContent = active?.name || 'Jogador';
    if (oAvatar) oAvatar.src = avSrc;
    if (oLevel) oLevel.textContent = `Nível ${active?.level || 1}`;
    if (oEmail) oEmail.textContent = active?.email || 'jogador@azmeus.local';
    
    const xp = active?.xp || 0;
    const percent = Math.min(100, Math.floor((xp % 1000) / 10));
    if (oXpFill) oXpFill.style.width = `${percent}%`;
    if (oXpText) oXpText.textContent = `${xp % 1000} / 1000 XP`;

    // Estatísticas
    const totalSecs = active?.totalPlayTimeSeconds || 0;
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const pTime = document.getElementById('stat-playtime');
    const pGames = document.getElementById('stat-games');
    if (pTime) pTime.textContent = `${hrs}h ${mins}m`;
    if (pGames) pGames.textContent = this.library ? this.library.length : 0;

    await this.refreshAuthUI();
    await this.refreshCloudUI();
    await this.renderAchievementsList();

    if (this.bigPictureActive) {
      modal.classList.add('in-bigpicture');
      const crumbParent = modal.querySelector('.crumb-parent');
      if (crumbParent) crumbParent.textContent = 'Big Picture';
      const backSpan = document.querySelector('#profiles-back-btn span');
      if (backSpan) backSpan.textContent = this.currentLang === 'en-US' ? 'Back to Big Picture' : 'Voltar ao Big Picture';
    } else {
      modal.classList.remove('in-bigpicture');
      const crumbParent = modal.querySelector('.crumb-parent');
      if (crumbParent) crumbParent.textContent = 'AZMEUS';
      const backSpan = document.querySelector('#profiles-back-btn span');
      if (backSpan) backSpan.textContent = this.currentLang === 'en-US' ? 'Back' : 'Voltar';
    }

    modal.classList.remove('hidden');
    const sidebarBtn = document.getElementById('sidebar-profile-btn');
    if (sidebarBtn) sidebarBtn.classList.add('active');
  }

GameLinkerApp.prototype.closeProfilesModal = function() {
    const modal = document.getElementById('profiles-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('in-bigpicture');
    }
    const sidebarBtn = document.getElementById('sidebar-profile-btn');
    if (sidebarBtn) sidebarBtn.classList.remove('active');
  }

GameLinkerApp.prototype.updateProfileTopbarUI = function() {
    if (!this.profilesData) return;
    const active = this.profilesData.profiles?.find(p => p.id === this.profilesData.activeProfileId) || this.profilesData.profiles?.[0];
    if (!active) return;

    this.activeProfile = active;
    const avSrc = (active.avatar && (active.avatar.startsWith('http') || active.avatar.includes('/'))) ? active.avatar : 'icons/icon.png';

    // 1. Topbar Profile Pill
    const nameEl = document.getElementById('topbar-profile-name');
    const levelEl = document.getElementById('topbar-profile-level');
    const avatarEl = document.getElementById('topbar-profile-avatar');
    if (nameEl) nameEl.textContent = active.name;
    if (levelEl) levelEl.textContent = `Nvl ${active.level || 1}`;
    if (avatarEl) avatarEl.src = avSrc;

    // 2. Sidebar Header Profile (No lugar do símbolo AZMEUS)
    const sideAvatar = document.getElementById('sidebar-profile-avatar-img');
    const sideName = document.getElementById('sidebar-profile-name');
    const sideLevel = document.getElementById('sidebar-profile-level');
    if (sideAvatar) sideAvatar.src = avSrc;
    if (sideName) sideName.textContent = active.name;
    if (sideLevel) sideLevel.textContent = `Nvl ${active.level || 1} • ${active.xp || 0} XP`;
  }

GameLinkerApp.prototype.refreshAuthUI = async function() {
    try {
      const curRes = await apiFetch('/api/auth/current');
      const curData = await curRes.json();
      const user = curData.user;

      const overviewEmail = document.getElementById('overview-email');
      const overviewName = document.getElementById('overview-name');
      const overviewAvatar = document.getElementById('overview-avatar');
      const overviewLevel = document.getElementById('overview-level-badge');

      if (user) {
        if (overviewEmail) overviewEmail.textContent = user.email || 'jogador@azmeus.local';
        if (overviewName) overviewName.textContent = user.name || 'Jogador';
        if (overviewAvatar) overviewAvatar.src = user.avatar || 'icons/icon.png';
        if (overviewLevel) overviewLevel.textContent = `Nível ${user.level || 1}`;
      }

      // Preencher lista de contas registadas neste dispositivo
      const accountsRes = await apiFetch('/api/auth/accounts');
      if (accountsRes.ok) {
        const accData = await accountsRes.json();
        const listEl = document.getElementById('profiles-grid-list');
        if (listEl && accData.accounts) {
          let html = '';
          const activeUserId = user ? user.id : null;
          accData.accounts.forEach(acc => {
            const isActive = acc.id === activeUserId;
            html += `
              <div class="profile-select-card ${isActive ? 'active' : ''}" style="display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; background: rgba(255,255,255,0.03); border: 1px solid ${isActive ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.08)'}; border-radius: var(--radius-sm); margin-bottom: 0.5rem;">
                <div style="display: flex; align-items: center; gap: 0.75rem;">
                  <img src="${acc.avatar || 'icons/icon.png'}" style="width: 38px; height: 38px; border-radius: 50%; object-fit: cover;" alt="">
                  <div>
                    <div style="font-weight: 700; color: #ffffff; font-size: 0.95rem;">${this.escapeHtml(acc.name)} ${isActive ? '⭐ (Sessão Ativa)' : ''}</div>
                    <div style="font-size: 0.75rem; color: var(--text-muted);">${this.escapeHtml(acc.email)} • Nível ${acc.level || 1} • ${acc.xp || 0} XP</div>
                  </div>
                </div>
                ${!isActive ? `<button type="button" class="btn btn-sm btn-secondary" onclick="app.switchAuthAccount('${acc.id}')">Entrar</button>` : '<span style="color: var(--accent-cyan); font-size: 0.8rem; font-weight: 700;">Ativa</span>'}
              </div>
            `;
          });
          listEl.innerHTML = html;
        }
      }
    } catch (e) {}
  }

GameLinkerApp.prototype.switchAuthAccount = async function(userId) {
    try {
      const res = await apiFetch('/api/auth/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      const data = await res.json();
      if (data.success) {
        this.showToast(`Conta alternada para "${data.user.name}"!`, 'success');
        await this.initProfilesEngine();
        await this.refreshAuthUI();
      } else {
        this.showToast(data.error || 'Erro ao alternar de conta', 'error');
      }
    } catch (e) {
      this.showToast('Erro ao alternar conta: ' + e.message, 'error');
    }
  }

GameLinkerApp.prototype.refreshCloudUI = async function() {
    try {
      const res = await apiFetch('/api/saves/cloud/status');
      if (!res.ok) return;
      const data = await res.json();

      const statusBadge = document.getElementById('cloud-connection-status');
      const connectForm = document.getElementById('cloud-connect-form');
      const connectedInfo = document.getElementById('cloud-connected-info');
      const connectedEmail = document.getElementById('gdrive-connected-email');
      const quotaText = document.getElementById('gdrive-quota-text');
      const statCloud = document.getElementById('stat-cloud-status');
      const emailInput = document.getElementById('input-gdrive-email');
      const folderInput = document.getElementById('input-cloud-sync-folder');
      if (data.savesRoot) this.lastCloudSavesRoot = data.savesRoot;
      if (folderInput && data.syncFolder && !folderInput.value) {
        folderInput.value = data.syncFolder;
      }

      if (data.connected) {
        if (statusBadge) {
          statusBadge.textContent = `🟢 Conectado (${data.cloudProvider || 'Cloud'})`;
          statusBadge.style.background = 'rgba(34, 197, 94, 0.15)';
          statusBadge.style.color = '#4ade80';
          statusBadge.style.borderColor = 'rgba(34, 197, 94, 0.3)';
        }
        if (connectForm) connectForm.classList.add('hidden');
        if (connectedInfo) connectedInfo.classList.remove('hidden');
        if (connectedEmail) connectedEmail.textContent = `${data.accountEmail || 'conta@cloud'} • ${data.syncFolder || ''}`;
        if (quotaText) quotaText.textContent = data.quota || '0 KB em snapshots locais';
        if (statCloud) {
          statCloud.textContent = `🟢 ${data.cloudProvider || 'Cloud'}`;
          statCloud.style.color = '#4ade80';
        }
        if (emailInput) emailInput.value = data.accountEmail || '';
      } else {
        if (statusBadge) {
          statusBadge.textContent = '⚪ Desconectado';
          statusBadge.style.background = 'rgba(255, 255, 255, 0.05)';
          statusBadge.style.color = 'var(--text-muted)';
          statusBadge.style.borderColor = 'rgba(255, 255, 255, 0.1)';
        }
        if (connectForm) connectForm.classList.remove('hidden');
        if (connectedInfo) connectedInfo.classList.add('hidden');
        if (statCloud) {
          statCloud.textContent = 'Local (Offline)';
          statCloud.style.color = 'var(--text-muted)';
        }
      }
    } catch (e) {}
  }

GameLinkerApp.prototype.renderAchievementsList = async function() {
    const gridEl = document.getElementById('achievements-catalog-grid');
    const summaryBadge = document.getElementById('game-ach-summary-badge');
    const gamesCountBadge = document.getElementById('game-ach-games-count-badge');
    const statEl = document.getElementById('stat-achievements');
    const gamesBar = document.getElementById('profile-ach-games-bar');
    const filterPills = document.getElementById('profile-ach-filter-pills');
    const searchInput = document.getElementById('profile-ach-search');
    const scanBtn = document.getElementById('btn-scan-local-achievements');
    if (!gridEl) return;

    // Ligar botão de varredura se ainda não estiver ligado
    if (scanBtn && !scanBtn.dataset.bound) {
      scanBtn.dataset.bound = 'true';
      scanBtn.onclick = async () => {
        const origText = scanBtn.innerHTML;
        scanBtn.disabled = true;
        scanBtn.innerHTML = '🔄 A verificar emuladores...';
        try {
          const res = await apiFetch('/api/game-achievements/scan', { method: 'POST' });
          const scanData = await res.json();
          if (scanData.success) {
            if (scanData.newlyUnlocked && scanData.newlyUnlocked.length > 0) {
              this.playAchievementChime();
              this.showToast(`🏆 ${scanData.newlyUnlocked.length} Nova(s) Conquista(s) Detectada(s)! (+${scanData.totalXpGained} XP)`, 'success');
            } else {
              this.showToast(`✅ Sincronizado: ${scanData.totalUnlocked} conquistas encontradas nos emuladores locais.`, 'info');
            }
            await this.renderAchievementsList();
            this.updateProfileTopbarUI();
          }
        } catch (e) {
          this.showToast('Erro ao verificar conquistas locais.', 'error');
        } finally {
          scanBtn.disabled = false;
          scanBtn.innerHTML = origText;
        }
      };
    }

    try {
      const res = await apiFetch('/api/game-achievements/summary');
      if (!res.ok) return;
      const data = await res.json();
      
      this.profileGamesList = data.games || [];
      this.profileAllAchievements = data.achievements || [];
      this.profileSelectedGameAppId = this.profileSelectedGameAppId || 'all';
      this.profileAchievementsQuery = '';

      const totalUnlocked = data.totalUnlocked || 0;
      const totalPoints = data.totalPoints || 0;
      const gamesCount = data.gamesCount || (data.games ? data.games.length : 0);

      if (summaryBadge) summaryBadge.textContent = `${totalUnlocked} Desbloqueadas (${totalPoints} XP)`;
      if (gamesCountBadge) gamesCountBadge.textContent = `${gamesCount} Jogo(s) Rastreado(s)`;
      if (statEl) statEl.textContent = `${totalUnlocked} Conquistas`;

      // Renderizar barra de jogos
      if (gamesBar) {
        let barHtml = `
          <button type="button" class="profile-ach-game-pill ${this.profileSelectedGameAppId === 'all' ? 'active' : ''}" data-appid="all">
            <span>🌟 Todos os Jogos</span>
            <span class="profile-ach-game-pill-count">${totalUnlocked}</span>
          </button>
        `;

        this.profileGamesList.forEach(g => {
          const isAct = this.profileSelectedGameAppId === String(g.appId);
          barHtml += `
            <button type="button" class="profile-ach-game-pill ${isAct ? 'active' : ''}" data-appid="${this.escapeHtml(String(g.appId))}">
              <span>🎮 ${this.escapeHtml(g.title)}</span>
              <span class="profile-ach-game-pill-count">${g.unlockedCount} / ${g.totalCount}</span>
            </button>
          `;
        });

        gamesBar.innerHTML = barHtml;

        gamesBar.querySelectorAll('.profile-ach-game-pill').forEach(btn => {
          btn.onclick = () => {
            gamesBar.querySelectorAll('.profile-ach-game-pill').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            this.profileSelectedGameAppId = btn.dataset.appid;
            this.renderProfileFilteredAchievements();
          };
        });
      }

      // Configurar filtros de estado (Todas / Desbloqueadas / Bloqueadas)
      this.profileAchStatusFilter = this.profileAchStatusFilter || 'all';
      if (filterPills) {
        const isEn = this.currentLang === 'en-US';
        filterPills.innerHTML = `
          <button type="button" class="game-ach-filter-pill ${this.profileAchStatusFilter === 'all' ? 'active' : ''}" data-status="all">${isEn ? 'All' : 'Todas'}</button>
          <button type="button" class="game-ach-filter-pill ${this.profileAchStatusFilter === 'unlocked' ? 'active' : ''}" data-status="unlocked">${isEn ? 'Unlocked' : 'Desbloqueadas'}</button>
          <button type="button" class="game-ach-filter-pill ${this.profileAchStatusFilter === 'locked' ? 'active' : ''}" data-status="locked">${isEn ? 'Locked' : 'Bloqueadas'}</button>
        `;
        filterPills.querySelectorAll('.game-ach-filter-pill').forEach(btn => {
          btn.onclick = () => {
            filterPills.querySelectorAll('.game-ach-filter-pill').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            this.profileAchStatusFilter = btn.dataset.status || 'all';
            this.renderProfileFilteredAchievements();
          };
        });
      }

      // Configurar pesquisa
      if (searchInput) {
        searchInput.value = '';
        searchInput.oninput = (e) => {
          this.profileAchievementsQuery = e.target.value.toLowerCase().trim();
          this.renderProfileFilteredAchievements();
        };
      }

      this.renderProfileFilteredAchievements();
    } catch (e) {
      gridEl.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem; padding: 1.5rem; text-align: center;">Não foi possível carregar o histórico de conquistas.</div>';
    }
  };

  GameLinkerApp.prototype.renderProfileFilteredAchievements = function() {
    const gridEl = document.getElementById('achievements-catalog-grid');
    if (!gridEl) return;

    const selectedAppId = this.profileSelectedGameAppId || 'all';
    const statusFilter = this.profileAchStatusFilter || 'all';
    const query = this.profileAchievementsQuery || '';

    let list = [];
    if (selectedAppId === 'all') {
      list = this.profileAllAchievements || [];
    } else {
      const selectedGame = (this.profileGamesList || []).find(g => String(g.appId) === selectedAppId);
      list = selectedGame ? selectedGame.achievements : [];
    }

    if (statusFilter === 'unlocked') {
      list = list.filter(a => !!a.unlocked);
    } else if (statusFilter === 'locked') {
      list = list.filter(a => !a.unlocked);
    }

    if (query) {
      list = list.filter(a => {
        const titleMatch = (a.displayName || a.title || '').toLowerCase().includes(query);
        const descMatch = (a.description || '').toLowerCase().includes(query);
        const gameMatch = (a.gameTitle || '').toLowerCase().includes(query);
        return titleMatch || descMatch || gameMatch;
      });
    }

    if (list.length === 0) {
      gridEl.innerHTML = '<div style="grid-column: 1/-1; color: var(--text-muted); font-size: 0.85rem; padding: 2rem; text-align: center;">Nenhuma conquista encontrada para o filtro selecionado.</div>';
      return;
    }

    let html = '';
    list.forEach(a => {
      const isUnlocked = !!a.unlocked;
      const rarityClass = a.rarity ? `rarity-${a.rarity}` : 'rarity-comum';
      const rarityLabel = a.globalUnlockPercentage !== null 
        ? `${a.globalUnlockPercentage}% DOS JOGADORES`
        : (a.rarity ? a.rarity.toUpperCase() : 'COMUM');

      const iconSrc = isUnlocked ? a.icon : (a.icongray || a.icon);
      const sourceTag = a.source ? `<span class="game-achievement-source-pill">${this.escapeHtml(a.source)}</span>` : '';
      const dateStr = a.unlockDate ? `Desbloqueada em ${this.escapeHtml(a.unlockDate)}` : (isUnlocked ? '✔ Desbloqueada' : 'Bloqueada');

      html += `
        <div class="achievement-card ${isUnlocked ? 'unlocked' : 'locked'}">
          <div class="achievement-icon-wrap">
            <img class="achievement-icon-img" src="${this.escapeHtml(iconSrc)}" alt="${this.escapeHtml(a.displayName || 'Conquista')}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
            <div class="achievement-icon" style="display:none;">${isUnlocked ? '🏆' : '🔒'}</div>
          </div>
          <div class="achievement-meta">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;">
              <span class="achievement-game-tag" style="font-size: 0.68rem; font-weight: 700; color: var(--accent-cyan); text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px;">${this.escapeHtml(a.gameTitle || 'Jogo')}</span>
              <span class="game-achievement-rarity ${rarityClass}">${rarityLabel}</span>
            </div>
            <div class="achievement-title" style="margin-top: 2px;">${this.escapeHtml(a.displayName || a.title || 'Conquista')}</div>
            <div class="achievement-desc">${this.escapeHtml(a.description || '')}</div>
            <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 4px;">
              <span class="achievement-xp">+${a.xp || a.points || 50} XP</span>
              <div style="display: flex; align-items: center; gap: 0.4rem;">
                ${sourceTag}
                <span class="game-achievement-status ${isUnlocked ? 'unlocked' : 'locked'}">${dateStr}</span>
              </div>
            </div>
          </div>
        </div>
      `;
    });

    gridEl.innerHTML = html;
  };

GameLinkerApp.prototype.playAchievementChime = function() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const now = ctx.currentTime;
      // Nota 1: C6 (1046.50 Hz)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(1046.5, now);
      gain1.gain.setValueAtTime(0.15, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.15);

      // Nota 2: E6 (1318.51 Hz) - Efeito melódico de vitória
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1318.51, now + 0.12);
      gain2.gain.setValueAtTime(0.2, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.45);
    } catch (e) {}
  }

GameLinkerApp.prototype.triggerAchievement = async function(achievementId) {
    try {
      const res = await apiFetch('/api/achievements/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ achievementId })
      });
      const data = await res.json();
      if (data.success && data.unlocked) {
        this.playAchievementChime();
        this.showToast(`🏆 Conquista Desbloqueada: ${data.achievement.title}! (+${data.achievement.xp} XP)`, 'success');
        this.renderAchievementsList();
        this.updateProfileTopbarUI();
      }
    } catch (e) {}
  }

GameLinkerApp.prototype.refreshSavesList = async function(gameId) {
    const container = document.getElementById('saves-snapshots-container');
    if (!container) return;
    let latestSnapshot = null;

    try {
      const res = await apiFetch(`/api/saves/list?id=${encodeURIComponent(gameId)}`);
      if (res.ok) {
        const data = await res.json();
        const snapshots = data.snapshots || [];
        latestSnapshot = snapshots[0] || null;

        if (snapshots.length === 0) {
          container.innerHTML = '<span style="font-size: 0.74rem; color: var(--text-muted);">Nenhum snapshot de save guardado ainda.</span>';
        } else {
          let html = '';
          snapshots.forEach(s => {
            const dt = s.created_at || (s.time ? new Date(s.time).toISOString() : '');
            const sz = typeof s.size === 'number' ? this.formatBytes(s.size) : (s.size || 'ZIP');
            html += `
              <div class="snapshot-item">
                <span>💾 ${this.escapeHtml(s.file || 'Snapshot')}: ${dt ? this.formatDate(dt) : ''}</span>
                <span style="font-family: var(--font-mono); color: var(--accent-cyan); font-size: 0.7rem;">${sz}</span>
              </div>
            `;
          });
          container.innerHTML = html;
        }
      }
    } catch (e) {}

    const resolveSavePath = async () => {
      if (this.activeModalSavePath) return this.activeModalSavePath;
      const picked = await this.pickFolder(this.currentLang === 'en-US' ? 'Select game save folder' : 'Selecione a pasta de saves do jogo');
      if (picked) {
        this.activeModalSavePath = picked;
        const pathEl = document.getElementById('saves-detected-path');
        if (pathEl) pathEl.textContent = picked;
      }
      return picked;
    };

    const backupBtn = document.getElementById('btn-create-save-snapshot');
    if (backupBtn) {
      backupBtn.onclick = async () => {
        const savePath = await resolveSavePath();
        if (!savePath) {
          this.showToast('Selecione a pasta de saves para criar o snapshot.', 'warning');
          return;
        }
        this.showToast('A criar snapshot de save...', 'info');
        try {
          const res = await apiFetch('/api/saves/backup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: gameId, title: this.activeModalGame?.title || gameId, savePath })
          });
          const data = await res.json();
          if (data.success) {
            this.showToast('Snapshot de save criado com sucesso!', 'success');
            this.refreshSavesList(gameId);
          } else {
            this.showToast(data.error || 'Falha ao criar snapshot.', 'error');
          }
        } catch (err) {
          this.showToast(`Erro ao criar snapshot: ${err.message}`, 'error');
        }
      };
    }

    const syncCloudBtn = document.getElementById('btn-sync-save-cloud');
    if (syncCloudBtn) {
      syncCloudBtn.onclick = async () => {
        const orig = syncCloudBtn.innerHTML;
        syncCloudBtn.disabled = true;
        syncCloudBtn.innerHTML = '⏳ A sincronizar...';
        try {
          const res = await apiFetch('/api/saves/cloud/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: gameId })
          });
          const data = await res.json();
          if (data.success) {
            this.showToast(`☁️ ${data.syncedFiles || 0} snapshot(s) sincronizado(s) com sucesso!`, 'success');
          } else {
            this.showToast(data.error || 'Erro ao sincronizar save na nuvem.', 'error');
          }
        } catch (err) {
          this.showToast(`Erro na sincronização: ${err.message}`, 'error');
        } finally {
          syncCloudBtn.disabled = false;
          syncCloudBtn.innerHTML = orig;
        }
      };
    }

    const restoreBtn = document.getElementById('btn-restore-save-snapshot');
    if (restoreBtn) {
      restoreBtn.onclick = async () => {
        if (!latestSnapshot || !latestSnapshot.file) {
          this.showToast('Nenhum snapshot disponível para restaurar.', 'warning');
          return;
        }
        const targetPath = await resolveSavePath();
        if (!targetPath) return;
        const okRestore = await this.showConfirmModal({
          title: 'Restaurar Snapshot de Save',
          message: 'Deseja restaurar o snapshot mais recente para este jogo?',
          confirmText: 'Sim, restaurar',
          cancelText: 'Não',
          icon: '⏮️'
        });
        if (!okRestore) return;
        try {
          const res = await apiFetch('/api/saves/restore', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: gameId, backupFile: latestSnapshot.file, targetPath })
          });
          const data = await res.json();
          if (data.success) {
            this.showToast('Save restaurado com sucesso!', 'success');
          } else {
            this.showToast(data.error || 'Nenhum snapshot para restaurar', 'error');
          }
        } catch (err) {
          this.showToast(`Erro ao restaurar: ${err.message}`, 'error');
        }
      };
    }
  }
