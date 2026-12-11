/**
 * AZMEUS - Player Profiles, Achievements & Cloud Saves Modal
 */

GameLinkerApp.prototype.refreshProfilesData = async function() {
    try {
      const [res, authRes] = await Promise.all([
        apiFetch('/api/profiles'),
        this.activeAccount ? Promise.resolve(null) : apiFetch('/api/auth/current').catch(() => null)
      ]);
      if (authRes && authRes.ok) {
        const aData = await authRes.json();
        if (aData.account) this.activeAccount = aData.account;
      }
      if (res.ok) {
        this.profilesData = await res.json();
        const found = this.profilesData?.profiles?.find(p => p.id === this.profilesData.activeProfileId) || this.profilesData?.profiles?.[0];
        if (found) {
          this.activeProfile = {
            ...found,
            email: (found.email && !found.email.endsWith('@azmeus.local'))
              ? found.email
              : (this.activeAccount?.email || found.email || 'jogador@azmeus.local')
          };
        }
        this.updateProfileTopbarUI();
        this.renderProfileOverviewUI?.();
      }
    } catch (e) {}
  };

GameLinkerApp.prototype.initProfilesEngine = async function() {
    await this.refreshProfilesData();
    this.bindProfilesListeners();
  };

GameLinkerApp.prototype.bindProfilesListeners = function() {
    if (this._profilesListenersBound) return;
    this._profilesListenersBound = true;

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
          this.renderAchievementsList({ fast: false });
        }
      };
    });

    // Login Exclusivo com Conta Google (OAuth2 + Google Drive Sync)
    const btnGoogleLogin = document.getElementById('btn-google-account-login');
    if (btnGoogleLogin) {
      btnGoogleLogin.onclick = async () => {
        const useForSaves = !!document.getElementById('chk-google-auth-use-saves')?.checked;
        const msgEl = document.getElementById('google-auth-progress-msg');
        try {
          btnGoogleLogin.disabled = true;
          if (msgEl) {
            msgEl.textContent = '⏳ A abrir autorização segura da Google no navegador...';
            msgEl.classList.remove('hidden');
          }
          const res = await apiFetch('/api/cloud/gdrive/oauth/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ purpose: 'account_login', useForSaves })
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            if (data.needsOAuthConfig) {
              this.showToast('Configure o Google OAuth Client ID na aba "Cloud Saves" (Opções Avançadas) primeiro.', 'warning');
            } else {
              this.showToast(data.error || 'Erro ao iniciar login com Google.', 'error');
            }
            if (msgEl) msgEl.classList.add('hidden');
            btnGoogleLogin.disabled = false;
            return;
          }

          if (window.__TAURI__?.core?.invoke) {
            window.__TAURI__.core.invoke('app_open_url', { url: data.authUrl }).catch(() => {
              apiFetch('/api/open-external-url', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: data.authUrl }) }).catch(() => {});
            });
          } else {
            apiFetch('/api/open-external-url', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: data.authUrl }) }).catch(() => {});
          }

          const startedAt = Date.now();
          const pollTimer = setInterval(async () => {
            if (Date.now() - startedAt > 5 * 60 * 1000) {
              clearInterval(pollTimer);
              btnGoogleLogin.disabled = false;
              if (msgEl) msgEl.classList.add('hidden');
              this.showToast('Tempo limite de login Google expirado.', 'warning');
              return;
            }
            try {
              const pRes = await apiFetch(`/api/cloud/gdrive/oauth/poll?state=${encodeURIComponent(data.state)}`);
              const pData = await pRes.json();
              if (pData.status === 'completed') {
                clearInterval(pollTimer);
                btnGoogleLogin.disabled = false;
                if (msgEl) msgEl.classList.add('hidden');
                this.showToast('Sessão iniciada com Google e dados sincronizados do Drive!', 'success');
                await this.initProfilesEngine();
                await this.refreshAuthUI();
                await this.refreshCloudUI();
                await this.loadLibrary?.();
                await this.syncGoogleAccountWithDrive?.('startup');
              } else if (pData.status === 'error') {
                clearInterval(pollTimer);
                btnGoogleLogin.disabled = false;
                if (msgEl) msgEl.classList.add('hidden');
                this.showToast(pData.error || 'Autorização Google falhou.', 'error');
              }
            } catch {}
          }, 1500);
        } catch (e) {
          btnGoogleLogin.disabled = false;
          if (msgEl) msgEl.classList.add('hidden');
          this.showToast('Erro de ligação: ' + e.message, 'error');
        }
      };
    }

    const btnGoogleSyncNow = document.getElementById('btn-google-account-sync-now');
    if (btnGoogleSyncNow) {
      btnGoogleSyncNow.onclick = async () => {
        btnGoogleSyncNow.disabled = true;
        try {
          const out = await this.syncGoogleAccountWithDrive?.('push');
          if (out?.synced) {
            this.showToast('Conta, preferências e biblioteca sincronizadas com o Google Drive!', 'success');
            await this.refreshProfilesData();
            await this.refreshAuthUI();
          } else {
            this.showToast('Inicie sessão com uma conta Google primeiro.', 'info');
          }
        } catch (e) {
          this.showToast('Erro ao sincronizar conta: ' + e.message, 'error');
        } finally {
          btnGoogleSyncNow.disabled = false;
        }
      };
    }

    // Escolher ficheiro local para avatar (redimensionado para 256x256 para sync rápido no Drive)
    const btnPickAvatarFile = document.getElementById('btn-pick-profile-avatar-file');
    const inputAvatarFile = document.getElementById('input-edit-profile-avatar-file');
    if (btnPickAvatarFile && inputAvatarFile) {
      btnPickAvatarFile.onclick = () => inputAvatarFile.click();
      inputAvatarFile.onchange = () => {
        const file = inputAvatarFile.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const size = 256;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            const minSide = Math.min(img.width, img.height);
            const sx = (img.width - minSide) / 2;
            const sy = (img.height - minSide) / 2;
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            const dataUrl = canvas.toDataURL('image/webp', 0.85);
            const avInput = document.getElementById('input-edit-profile-avatar');
            if (avInput) avInput.value = dataUrl;
            const oAvatar = document.getElementById('overview-avatar');
            if (oAvatar) oAvatar.src = dataUrl;
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      };
    }

    // Personalizar Nickname e Avatar (mesmo em contas Google)
    const btnSaveProfileCustom = document.getElementById('btn-save-profile-customization');
    if (btnSaveProfileCustom) {
      btnSaveProfileCustom.onclick = async () => {
        const activeProfId = this.profilesData?.activeProfileId || this.activeProfile?.id;
        if (!activeProfId) return;
        const name = document.getElementById('input-edit-profile-name')?.value?.trim();
        const avatar = document.getElementById('input-edit-profile-avatar')?.value?.trim();
        if (!name) {
          this.showToast('O nickname não pode estar vazio.', 'warning');
          return;
        }
        btnSaveProfileCustom.disabled = true;
        try {
          const res = await apiFetch(`/api/profiles/${encodeURIComponent(activeProfId)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name,
              avatar: avatar || 'icons/icon.png',
              avatarUrl: avatar || null,
              customProfile: true
            })
          });
          const data = await res.json();
          if (data.success) {
            if (this.activeProfile) {
              this.activeProfile.name = data.profile.name;
              this.activeProfile.avatar = data.profile.avatar;
              this.activeProfile.avatarUrl = data.profile.avatarUrl;
            }
            await this.refreshProfilesData();
            await this.refreshAuthUI();
            this.renderProfileOverviewUI();
            this.updateProfileTopbarUI();
            await this.syncGoogleAccountWithDrive?.('push');
            this.showToast('Perfil atualizado e sincronizado com o Google Drive!', 'success');
          } else {
            this.showToast(data.error || 'Erro ao guardar perfil.', 'error');
          }
        } catch (e) {
          this.showToast('Erro ao atualizar perfil: ' + e.message, 'error');
        } finally {
          btnSaveProfileCustom.disabled = false;
        }
      };
    }

    // Modal de Apagar Dados Ocultos do Google Drive (<username>_delete_data)
    const btnOpenDeleteDriveModal = document.getElementById('btn-google-delete-drive-data');
    const deleteDriveModal = document.getElementById('google-delete-data-modal');
    const inputConfirmDelete = document.getElementById('input-confirm-delete-drive-data');
    const btnConfirmDelete = document.getElementById('btn-confirm-delete-drive-data');
    const btnCancelDelete = document.getElementById('btn-cancel-delete-drive-data');
    const requiredPhraseEl = document.getElementById('delete-data-required-phrase');

    if (btnOpenDeleteDriveModal && deleteDriveModal) {
      btnOpenDeleteDriveModal.onclick = () => {
        const prof = this.profilesData?.profiles?.find(p => p.id === this.profilesData.activeProfileId) || this.profilesData?.profiles?.[0];
        const rawUser = (prof?.name || 'utilizador').trim().replace(/\s+/g, '_');
        const requiredPhrase = `${rawUser}_delete_data`;
        deleteDriveModal.dataset.requiredPhrase = requiredPhrase;
        if (requiredPhraseEl) requiredPhraseEl.textContent = requiredPhrase;
        if (inputConfirmDelete) inputConfirmDelete.value = '';
        if (btnConfirmDelete) btnConfirmDelete.disabled = true;
        deleteDriveModal.classList.remove('hidden');
      };
    }
    if (btnCancelDelete && deleteDriveModal) {
      btnCancelDelete.onclick = () => deleteDriveModal.classList.add('hidden');
    }
    if (inputConfirmDelete && btnConfirmDelete && deleteDriveModal) {
      inputConfirmDelete.oninput = () => {
        const expected = deleteDriveModal.dataset.requiredPhrase || '';
        btnConfirmDelete.disabled = inputConfirmDelete.value.trim() !== expected;
      };
    }
    if (btnConfirmDelete && deleteDriveModal) {
      btnConfirmDelete.onclick = async () => {
        btnConfirmDelete.disabled = true;
        try {
          const res = await apiFetch('/api/auth/google/account-data', { method: 'DELETE' });
          const data = await res.json();
          if (data.success) {
            deleteDriveModal.classList.add('hidden');
            this.showToast(`Dados ocultos apagados do Google Drive (${data.deletedCount || 0} ficheiro(s)).`, 'info');
          } else {
            this.showToast(data.error || 'Erro ao apagar dados do Drive.', 'error');
          }
        } catch (e) {
          this.showToast('Erro ao apagar dados do Drive: ' + e.message, 'error');
        } finally {
          btnConfirmDelete.disabled = false;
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

    // Vincular Cloud Saves Multi-Conta (Google Drive OAuth2 + Local Folder)
    const browseCloudBtn = document.getElementById('btn-browse-cloud-folder');
    if (browseCloudBtn) {
      browseCloudBtn.onclick = async () => {
        const picked = await this.pickFolder(this.currentLang === 'en-US' ? 'Select cloud sync folder (Google Drive / OneDrive)' : 'Selecione a pasta de sincronização (Google Drive / OneDrive)');
        const folderInput = document.getElementById('input-cloud-sync-folder');
        if (picked && folderInput) folderInput.value = picked;
      };
    }

    const btnToggleOAuthCfg = document.getElementById('btn-cloud-toggle-oauth-cfg');
    if (btnToggleOAuthCfg) {
      btnToggleOAuthCfg.onclick = () => {
        document.getElementById('cloud-oauth-config-drawer')?.classList.toggle('hidden');
      };
    }

    const btnToggleLocalDrawer = document.getElementById('btn-cloud-toggle-local-form');
    if (btnToggleLocalDrawer) {
      btnToggleLocalDrawer.onclick = () => {
        document.getElementById('cloud-local-form-drawer')?.classList.toggle('hidden');
      };
    }

    const btnCopyRedirect = document.getElementById('btn-copy-oauth-redirect');
    if (btnCopyRedirect) {
      btnCopyRedirect.onclick = () => {
        const uri = document.getElementById('cloud-oauth-redirect-uri')?.textContent?.trim();
        if (uri) this.copyToClipboard(uri, 'Redirect URI copiado!');
      };
    }

    const btnSaveOAuthCfg = document.getElementById('btn-save-cloud-oauth-cfg');
    if (btnSaveOAuthCfg) {
      btnSaveOAuthCfg.onclick = async () => {
        const clientId = document.getElementById('input-cloud-oauth-client-id')?.value?.trim() || '';
        const clientSecret = document.getElementById('input-cloud-oauth-client-secret')?.value?.trim() || '';
        try {
          const res = await apiFetch('/api/cloud/oauth/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clientId, clientSecret })
          });
          const data = await res.json();
          if (data.success) {
            this.showToast('Credenciais Google OAuth guardadas!', 'success');
            document.getElementById('cloud-oauth-config-drawer')?.classList.add('hidden');
            await this.refreshCloudUI();
          } else {
            this.showToast(data.error || 'Erro ao guardar credenciais OAuth', 'error');
          }
        } catch (e) {
          this.showToast('Erro de ligação: ' + e.message, 'error');
        }
      };
    }

    const cancelOAuthPolling = () => {
      if (this._cloudOAuthPollTimer) {
        clearInterval(this._cloudOAuthPollTimer);
        this._cloudOAuthPollTimer = null;
      }
      document.getElementById('cloud-oauth-pending-banner')?.classList.add('hidden');
    };

    const btnOAuthCancel = document.getElementById('btn-cloud-oauth-cancel');
    if (btnOAuthCancel) btnOAuthCancel.onclick = cancelOAuthPolling;

    const btnGDriveOAuthAdd = document.getElementById('btn-gdrive-oauth-add');
    if (btnGDriveOAuthAdd) {
      btnGDriveOAuthAdd.onclick = async () => {
        try {
          const res = await apiFetch('/api/cloud/gdrive/oauth/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({})
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            if (data.needsOAuthConfig) {
              const details = document.getElementById('cloud-oauth-config-drawer')?.closest('#tab-profile-cloud')?.querySelector('details');
              if (details) details.open = true;
              document.getElementById('cloud-oauth-config-drawer')?.classList.remove('hidden');
              this.showToast('Falta configurar o Google OAuth Client ID (AZMEUS_GDRIVE_CLIENT_ID) uma única vez para autenticar via Google.', 'warning');
              return;
            }
            this.showToast(data.error || 'Erro ao iniciar OAuth Google Drive.', 'error');
            return;
          }

          document.getElementById('cloud-oauth-pending-banner')?.classList.remove('hidden');
          await this.openExternalUrl(data.authUrl);

          cancelOAuthPolling();
          document.getElementById('cloud-oauth-pending-banner')?.classList.remove('hidden');
          const startedAt = Date.now();
          this._cloudOAuthPollTimer = setInterval(async () => {
            if (Date.now() - startedAt > 5 * 60 * 1000) {
              cancelOAuthPolling();
              return;
            }
            try {
              const pRes = await apiFetch(`/api/cloud/gdrive/oauth/poll?state=${encodeURIComponent(data.state)}`);
              if (!pRes.ok) { cancelOAuthPolling(); return; }
              const pData = await pRes.json();
              if (pData.status === 'completed') {
                cancelOAuthPolling();
                this.showToast('Conta Google Drive conectada com sucesso!', 'success');
                await this.refreshCloudUI();
              } else if (pData.status === 'error') {
                cancelOAuthPolling();
                this.showToast(pData.error || 'Autorização Google Drive falhou.', 'error');
              }
            } catch {}
          }, 1500);
        } catch (e) {
          this.showToast('Erro ao iniciar OAuth: ' + e.message, 'error');
        }
      };
    }

    const btnGDriveConnect = document.getElementById('btn-gdrive-connect');
    if (btnGDriveConnect) {
      btnGDriveConnect.onclick = async () => {
        const label = document.getElementById('input-cloud-local-label')?.value?.trim() || '';
        const email = document.getElementById('input-gdrive-email')?.value?.trim() || '';
        const syncFolder = document.getElementById('input-cloud-sync-folder')?.value?.trim() || '';
        if (!email && !syncFolder) {
          this.showToast('Introduza um email ou escolha a pasta de sincronização.', 'error');
          return;
        }
        try {
          const res = await apiFetch('/api/cloud/accounts/local', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ label, email, syncFolder })
          });
          const data = await res.json();
          if (data.success) {
            this.showToast(`Conta cloud "${data.account?.label || email}" adicionada!`, 'success');
            document.getElementById('cloud-local-form-drawer')?.classList.add('hidden');
            await this.refreshCloudUI();
          } else {
            this.showToast(data.error || 'Erro ao adicionar pasta cloud', 'error');
          }
        } catch (e) {
          this.showToast('Erro de ligação: ' + e.message, 'error');
        }
      };
    }

    // Guardar Preferências de Cloud Saves automaticamente ao alterar
    const saveCloudPrefs = async () => {
      try {
        await apiFetch('/api/cloud/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            autoSyncOnExit: !!document.getElementById('cfg-cloud-auto-exit')?.checked,
            excludeTempFiles: !!document.getElementById('cfg-cloud-exclude-temp')?.checked,
            maxSnapshotsPerGame: Number(document.getElementById('cfg-cloud-max-snapshots')?.value) || 5,
            maxSaveSizeMB: Number(document.getElementById('cfg-cloud-max-mb')?.value) || 250
          })
        });
      } catch {}
    };
    ['cfg-cloud-auto-exit', 'cfg-cloud-exclude-temp', 'cfg-cloud-max-snapshots', 'cfg-cloud-max-mb'].forEach(elId => {
      const el = document.getElementById(elId);
      if (el) el.onchange = saveCloudPrefs;
    });

    const btnFlushQueue = document.getElementById('btn-cloud-flush-queue');
    if (btnFlushQueue) {
      btnFlushQueue.onclick = async () => {
        try {
          const res = await apiFetch('/api/cloud/queue/flush', { method: 'POST' });
          const data = await res.json();
          if (data.success) {
            this.showToast(`Fila sincronizada: ${data.flushed} enviado(s), ${data.remaining} pendente(s).`, 'info');
            await this.refreshCloudUI();
          }
        } catch (e) {
          this.showToast('Erro ao reenviar fila: ' + e.message, 'error');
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
            body: JSON.stringify({ id: 'all' }),
            timeoutMs: 60000
          });
          const data = await res.json();
          if (data.success) {
            this.showToast(data.message || 'Sincronização concluída!', 'success');
            if (Array.isArray(data.warnings) && data.warnings.length > 0) {
              this.showToast(data.warnings[0], 'warning');
            }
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

GameLinkerApp.prototype.renderProfileOverviewUI = function() {
    const isEn = this.currentLang === 'en-US';
    const active = this.activeProfile || this.profilesData?.profiles?.find(p => p.id === this.profilesData?.activeProfileId) || this.profilesData?.profiles?.[0];
    const rawAv = active?.avatarUrl || active?.avatar || '';
    const avSrc = (rawAv && (rawAv.startsWith('http') || rawAv.startsWith('data:image/') || rawAv.includes('/'))) ? rawAv : 'icons/icon.png';

    const resolvedEmail = (active?.email && !active.email.endsWith('@azmeus.local'))
      ? active.email
      : ((this.activeAccount?.email && !this.activeAccount.email.endsWith('@azmeus.local'))
          ? this.activeAccount.email
          : (isEn ? 'Local Profile (No Google account linked)' : 'Perfil Local (Sem conta Google associada)'));

    const oName = document.getElementById('overview-name');
    const oAvatar = document.getElementById('overview-avatar');
    const oLevel = document.getElementById('overview-level-badge');
    const oEmail = document.getElementById('overview-email');
    const oXpFill = document.getElementById('overview-xp-fill');
    const oXpText = document.getElementById('overview-xp-text');
    if (oName) oName.textContent = active?.name || (isEn ? 'Player' : 'Jogador');
    if (oAvatar) oAvatar.src = avSrc;
    if (oLevel) oLevel.textContent = isEn ? `Level ${active?.level || 1}` : `Nível ${active?.level || 1}`;
    if (oEmail) oEmail.textContent = resolvedEmail;

    const editNameEl = document.getElementById('input-edit-profile-name');
    const editAvatarEl = document.getElementById('input-edit-profile-avatar');
    if (editNameEl && document.activeElement !== editNameEl) editNameEl.value = active?.name || '';
    if (editAvatarEl && document.activeElement !== editAvatarEl) editAvatarEl.value = active?.avatarUrl || active?.avatar || '';

    const xp = active?.xp || 0;
    const xpPerLevel = 250;
    const percent = Math.min(100, Math.floor(((xp % xpPerLevel) / xpPerLevel) * 100));
    if (oXpFill) oXpFill.style.width = `${percent}%`;
    if (oXpText) oXpText.textContent = `${xp % xpPerLevel} / ${xpPerLevel} XP`;

    const totalSecs = active?.totalPlaytimeSeconds || active?.totalPlayTimeSeconds || (this.library || []).reduce((s, g) => s + (Number(g.total_play_time_seconds) || 0), 0);
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const pTime = document.getElementById('stat-playtime');
    const pGames = document.getElementById('stat-games');
    if (pTime) pTime.textContent = `${hrs}h ${mins}m`;
    if (pGames) pGames.textContent = this.library ? this.library.length : 0;

    this.renderProfileOverviewExtras?.();
  };

GameLinkerApp.prototype.renderProfileOverviewExtras = function() {
    const isEn = this.currentLang === 'en-US';
    const allAch = this.profileAllAchievements || [];
    const unlockedAch = allAch.filter(a => !!a.unlocked);

    // 1. Detected Emulators 2x2 Grid (RUNE, OnlineFix, Goldberg / GSE Saves, CODEX / FLT)
    const emuGrid = document.getElementById('profile-emulators-grid');
    if (emuGrid) {
      const serverEmus = Array.isArray(this.profileDetectedEmulators) && this.profileDetectedEmulators.length > 0
        ? this.profileDetectedEmulators
        : null;
      const emus = serverEmus || [
        { id: 'RUNE', name: 'RUNE', path: 'C:\\Users\\Public\\Documents\\Steam\\RUNE', match: /rune/i },
        { id: 'OnlineFix', name: 'OnlineFix', path: 'C:\\Users\\Public\\Documents\\OnlineFix', match: /onlinefix/i },
        { id: 'GSE', name: 'Goldberg / GSE Saves', path: '%APPDATA%\\GSE Saves', match: /gse|goldberg/i },
        { id: 'CODEX', name: 'CODEX / FLT', path: 'C:\\Users\\Public\\Documents\\Steam\\CODEX', match: /codex|flt|ali213/i }
      ];
      emuGrid.innerHTML = emus.map(e => {
        const count = typeof e.achievementsCount === 'number'
          ? e.achievementsCount
          : unlockedAch.filter(a => e.match && e.match.test(String(a.source || ''))).length;
        const detected = typeof e.detected === 'boolean' ? e.detected : (count > 0);
        const countLbl = isEn ? `${count} achievements` : `${count} conquistas`;
        const pillLbl = detected ? (isEn ? 'DETECTED' : 'DETETADO') : (isEn ? 'NOT FOUND' : 'NÃO DETETADO');
        return `
          <div class="profile-emu-card">
            <div class="profile-emu-left">
              <div class="profile-emu-icon">${azIcon('cpu', 18)}</div>
              <div style="min-width: 0;">
                <div class="profile-emu-name">${this.escapeHtml(e.name)}</div>
                <div class="profile-emu-path" title="${this.escapeHtml(e.path)}">${this.escapeHtml(e.path)}</div>
                <div class="profile-emu-count">${countLbl}</div>
              </div>
            </div>
            <span class="profile-emu-pill ${detected ? '' : 'idle'}">${pillLbl}</span>
          </div>
        `;
      }).join('');
    }

    // 2. Recently Unlocked 3-Card Strip
    const recentGrid = document.getElementById('profile-recent-ach-grid');
    if (recentGrid) {
      const recent = unlockedAch.slice(0, 3);
      if (recent.length === 0) {
        recentGrid.innerHTML = `
          <div class="profile-recent-ach-card" style="grid-column: 1 / -1;">
            <div class="profile-recent-trophy">${azIcon('trophy', 18)}</div>
            <div style="min-width:0;">
              <div class="profile-emu-name">${isEn ? 'No achievements unlocked yet' : 'Nenhuma conquista desbloqueada ainda'}</div>
              <div class="profile-emu-path">${isEn ? 'Click Scan Achievements or launch a game to track progress.' : 'Clique em Verificar Conquistas ou inicie um jogo para rastrear.'}</div>
            </div>
          </div>
        `;
      } else {
        recentGrid.innerHTML = recent.map(a => `
          <div class="profile-recent-ach-card">
            <div class="profile-recent-trophy">${azIcon('trophy', 18)}</div>
            <div style="min-width: 0;">
              <div class="profile-emu-name" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.escapeHtml(a.displayName || a.title || 'Achievement')}</div>
              <div class="profile-emu-path">${this.escapeHtml(a.gameTitle || 'Game')} • ${this.escapeHtml((a.source || 'STEAM').toUpperCase())}</div>
            </div>
          </div>
        `).join('');
      }
    }
  };

GameLinkerApp.prototype.openProfilesModal = function() {
    const modal = document.getElementById('profiles-modal');
    if (!modal) return;

    this.bindProfilesListeners();
    this.applyProfilesLanguage?.();
    this.renderProfileOverviewUI();

    const statEl = document.getElementById('stat-achievements');
    if (statEl && this._cachedAchievementsTotal !== undefined) {
      statEl.textContent = `${this._cachedAchievementsTotal} Conquistas`;
    } else if (statEl) {
      statEl.textContent = 'A verificar...';
    }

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

    // Mostrar modal imediatamente (0ms)
    modal.classList.remove('hidden');
    const sidebarBtn = document.getElementById('sidebar-profile-btn');
    if (sidebarBtn) sidebarBtn.classList.add('active');

    // Atualizar dados em segundo plano sem bloquear a abertura
    Promise.allSettled([
      this.refreshProfilesData().then(() => this.renderProfileOverviewUI()),
      this.refreshAuthUI(),
      this.refreshCloudUI()
    ]);

    const achTabActive = document.getElementById('tab-profile-achievements')?.classList.contains('active');
    if (achTabActive) {
      this.renderAchievementsList({ fast: true });
    } else {
      apiFetch('/api/game-achievements/summary?fast=1', { timeoutMs: 8000 })
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (data && data.success) {
            this._cachedAchievementsTotal = data.totalUnlocked || 0;
            this.profileGamesList = data.games || this.profileGamesList || [];
            this.profileAllAchievements = data.achievements || this.profileAllAchievements || [];
            if (Array.isArray(data.detectedEmulators)) this.profileDetectedEmulators = data.detectedEmulators;
            const sEl = document.getElementById('stat-achievements');
            if (sEl) sEl.textContent = `${this._cachedAchievementsTotal} Conquistas`;
            this.renderProfileOverviewExtras?.();
          }
        })
        .catch(() => {});
    }
  };

GameLinkerApp.prototype.applyProfilesLanguage = function() {
    const isEn = this.currentLang === 'en-US';
    document.querySelectorAll('#profiles-modal [data-en][data-pt]').forEach(el => {
      el.textContent = isEn ? el.dataset.en : el.dataset.pt;
    });
    document.querySelectorAll('#profiles-modal [data-en-html][data-pt-html]').forEach(el => {
      el.innerHTML = isEn ? el.dataset.enHtml : el.dataset.ptHtml;
    });
    document.querySelectorAll('#profiles-modal [data-en-placeholder][data-pt-placeholder]').forEach(el => {
      el.placeholder = isEn ? el.dataset.enPlaceholder : el.dataset.ptPlaceholder;
    });

    const modal = document.getElementById('profiles-modal');
    if (modal) {
      const doneBtn = document.getElementById('profiles-modal-done-btn');
      if (doneBtn) doneBtn.textContent = isEn ? 'Close' : 'Fechar';
      const titleEl = modal.querySelector('.modal-title');
      if (titleEl) titleEl.textContent = isEn ? 'Player Hub & Accounts' : 'Central do Jogador & Contas';
      const tabs = modal.querySelectorAll('.profile-tab-btn');
      const tabLabels = isEn
        ? ['Profile Overview', 'Google Account', 'Game Achievements', 'Google Drive Cloud']
        : ['Meu Perfil', 'Conta Google', 'Conquistas dos Jogos', 'Google Drive Cloud'];
      tabs.forEach((t, i) => { if (tabLabels[i]) t.textContent = tabLabels[i]; });
    }
    this.renderProfileOverviewUI?.();
  };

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
    const rawAv = active.avatarUrl || active.avatar || '';
    const avSrc = (rawAv && (rawAv.startsWith('http') || rawAv.startsWith('data:image/') || rawAv.includes('/'))) ? rawAv : 'icons/icon.png';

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
      const [curRes, accountsRes] = await Promise.all([
        apiFetch('/api/auth/current'),
        apiFetch('/api/auth/accounts')
      ]);
      const curData = curRes.ok ? await curRes.json() : {};
      const user = curData.account || curData.user;
      this.activeAccount = user || null;
      if (curData.profile) {
        this.activeProfile = { ...curData.profile, email: user?.email || curData.profile.email };
      }

      if (user) {
        this.renderProfileOverviewUI();
      }

      if (accountsRes.ok) {
        const accData = await accountsRes.json();
        const listEl = document.getElementById('profiles-grid-list');
        if (listEl && accData.accounts) {
          const isEn = this.currentLang === 'en-US';
          let html = '';
          const activeUserId = user ? user.id : null;
          const googleAccounts = accData.accounts.filter(acc => acc.provider === 'google' || (acc.email && !acc.email.endsWith('@azmeus.local')));
          if (googleAccounts.length === 0) {
            html = isEn
              ? '<div style="font-size: 0.85rem; color: var(--text-muted); padding: 0.75rem; background: rgba(255,255,255,0.02); border: 1px dashed rgba(255,255,255,0.1); border-radius: var(--radius-sm);">No Google account linked on this device yet. Click <strong>Sign in with Google</strong> above to start.</div>'
              : '<div style="font-size: 0.85rem; color: var(--text-muted); padding: 0.75rem; background: rgba(255,255,255,0.02); border: 1px dashed rgba(255,255,255,0.1); border-radius: var(--radius-sm);">Nenhuma conta Google associada neste dispositivo. Clique em <strong>Entrar com Google</strong> acima para começar.</div>';
          }
          googleAccounts.forEach(acc => {
            const isActive = acc.id === activeUserId;
            const activeBadge = isActive ? (isEn ? '⭐ (Active Session)' : '⭐ (Sessão Ativa)') : '';
            const lvlWord = isEn ? 'Level' : 'Nível';
            const enterLabel = isEn ? 'Sign In' : 'Entrar';
            const activeLabel = isEn ? 'Active' : 'Ativa';
            const removeTitle = isEn ? 'Remove account from this device' : 'Remover conta deste dispositivo';
            html += `
              <div class="profile-select-card ${isActive ? 'active' : ''}" style="display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; background: rgba(255,255,255,0.03); border: 1px solid ${isActive ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.08)'}; border-radius: var(--radius-sm); margin-bottom: 0.5rem;">
                <div style="display: flex; align-items: center; gap: 0.75rem;">
                  <img src="${this.escapeHtml(acc.avatar || 'icons/icon.png')}" style="width: 38px; height: 38px; border-radius: 50%; object-fit: cover;" alt="" onerror="this.src='icons/icon.png'">
                  <div>
                    <div style="font-weight: 700; color: #ffffff; font-size: 0.95rem;">${this.escapeHtml(acc.name || acc.username)} ${activeBadge}</div>
                    <div style="font-size: 0.75rem; color: var(--text-muted);">${this.escapeHtml(acc.email)} • ${lvlWord} ${acc.level || 1} • ${acc.xp || 0} XP</div>
                  </div>
                </div>
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                  ${!isActive ? `<button type="button" class="btn btn-sm btn-secondary" data-acc-id="${this.escapeHtml(acc.id)}" onclick="app.switchAuthAccount(this.dataset.accId)">${enterLabel}</button>` : `<span style="color: var(--accent-cyan); font-size: 0.8rem; font-weight: 700;">${activeLabel}</span>`}
                  <button type="button" class="btn btn-sm btn-ghost" style="color: var(--accent-danger); border-color: rgba(239,68,68,0.35);" data-acc-id="${this.escapeHtml(acc.id)}" data-acc-name="${this.escapeHtml(acc.name || acc.username || acc.email)}" onclick="app.removeAuthAccount(this.dataset.accId, this.dataset.accName)" title="${removeTitle}">${azIcon('trash', 14)}</button>
                </div>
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
        const displayName = data.account?.username || data.user?.name || data.profile?.name || '';
        this.showToast(`Conta alternada para "${displayName}"!`, 'success');
        await this.initProfilesEngine();
        await this.refreshAuthUI();
        await this.refreshCloudUI();
      } else {
        this.showToast(data.error || 'Erro ao alternar de conta', 'error');
      }
    } catch (e) {
      this.showToast('Erro ao alternar conta: ' + e.message, 'error');
    }
  }

GameLinkerApp.prototype.removeAuthAccount = async function(accId, accName) {
    if (!accId) return;
    const isEn = this.currentLang === 'en-US';
    const ok = await this.showConfirmModal?.({
      title: isEn ? 'Remove Account from Device' : 'Remover Conta do Dispositivo',
      message: isEn
        ? `Remove "${accName || accId}" from this device? Your files in Google Drive will not be deleted.`
        : `Remover a conta "${accName || accId}" deste dispositivo? Os ficheiros na sua Google Drive não serão apagados.`,
      confirmText: isEn ? 'Yes, remove' : 'Sim, remover',
      cancelText: isEn ? 'Cancel' : 'Cancelar',
      danger: true,
      iconName: 'trash'
    });
    if (ok === false) return;
    try {
      const res = await apiFetch(`/api/auth/accounts/${encodeURIComponent(accId)}`, { method: 'DELETE' });
      const rawText = await res.text();
      let data = {};
      try { data = JSON.parse(rawText); } catch {}
      if (res.ok && data.success) {
        this.showToast(isEn ? `Account "${accName || accId}" removed from this device.` : `Conta "${accName || accId}" removida deste dispositivo.`, 'info');
        await this.initProfilesEngine();
        await this.refreshAuthUI();
        await this.refreshCloudUI();
      } else {
        this.showToast(data.error || (res.status === 404 ? (isEn ? 'Restart AZMEUS server to enable account removal.' : 'Reinicie o servidor AZMEUS para aplicar a rota de remoção.') : `Error (HTTP ${res.status}).`), 'error');
      }
    } catch (e) {
      this.showToast((isEn ? 'Error removing account: ' : 'Erro ao remover conta: ') + e.message, 'error');
    }
  }

GameLinkerApp.prototype.refreshCloudUI = async function() {
    try {
      const [statusRes, accRes] = await Promise.all([
        apiFetch('/api/saves/cloud/status'),
        apiFetch('/api/cloud/accounts')
      ]);
      const statusData = statusRes.ok ? await statusRes.json() : {};
      const accData = accRes.ok ? await accRes.json() : {};
      if (statusData.savesRoot) this.lastCloudSavesRoot = statusData.savesRoot;

      const accounts = Array.isArray(accData.accounts) ? accData.accounts : [];
      this.cloudAccountsCache = accounts;
      this.cloudSettingsCache = accData.settings || {};

      const statusBadge = document.getElementById('cloud-connection-status');
      const statCloud = document.getElementById('stat-cloud-status');
      const countEl = document.getElementById('cloud-accounts-count');
      const listEl = document.getElementById('cloud-accounts-list');
      const queuePill = document.getElementById('cloud-pending-queue-pill');

      if (countEl) countEl.textContent = accounts.length;
      if (queuePill) {
        const qCount = accData.pendingQueueCount || 0;
        queuePill.classList.toggle('hidden', qCount === 0);
        if (qCount > 0) {
          queuePill.innerHTML = `${qCount} pendente(s) offline <button type="button" id="btn-cloud-flush-queue-dyn" class="btn btn-xs btn-secondary">Reenviar</button>`;
          const dynBtn = document.getElementById('btn-cloud-flush-queue-dyn');
          if (dynBtn) {
            dynBtn.onclick = async () => {
              const r = await apiFetch('/api/cloud/queue/flush', { method: 'POST' });
              const d = await r.json();
              if (d.success) {
                this.showToast(`Fila sincronizada: ${d.flushed} enviado(s), ${d.remaining} pendente(s).`, 'info');
                this.refreshCloudUI();
              }
            };
          }
        }
      }

      if (accData.redirectUri) {
        const redirEl = document.getElementById('cloud-oauth-redirect-uri');
        if (redirEl) redirEl.textContent = accData.redirectUri;
      }

      // Sync preferences checkboxes/inputs
      const s = accData.settings || {};
      const autoExitEl = document.getElementById('cfg-cloud-auto-exit');
      const exclTempEl = document.getElementById('cfg-cloud-exclude-temp');
      const maxSnapsEl = document.getElementById('cfg-cloud-max-snapshots');
      const maxMbEl = document.getElementById('cfg-cloud-max-mb');
      if (autoExitEl) autoExitEl.checked = s.autoSyncOnExit !== false;
      if (exclTempEl) exclTempEl.checked = s.excludeTempFiles !== false;
      if (maxSnapsEl && s.maxSnapshotsPerGame) maxSnapsEl.value = s.maxSnapshotsPerGame;
      if (maxMbEl && s.maxSaveSizeMB) maxMbEl.value = s.maxSaveSizeMB;

      if (accounts.length > 0) {
        if (statusBadge) {
          statusBadge.textContent = `${accounts.length} Conta(s) Conectada(s)`;
          statusBadge.style.background = 'rgba(34, 197, 94, 0.15)';
          statusBadge.style.color = '#4ade80';
          statusBadge.style.borderColor = 'rgba(34, 197, 94, 0.3)';
        }
        const defAcc = accounts.find(a => a.isDefault) || accounts[0];
        if (statCloud) {
          statCloud.textContent = `${defAcc.email || defAcc.label} (${accounts.length})`;
          statCloud.style.color = '#4ade80';
        }
      } else {
        if (statusBadge) {
          statusBadge.textContent = 'Nenhuma Conta Conectada';
          statusBadge.style.background = 'rgba(255, 255, 255, 0.05)';
          statusBadge.style.color = 'var(--text-muted)';
          statusBadge.style.borderColor = 'rgba(255, 255, 255, 0.1)';
        }
        if (statCloud) {
          statCloud.textContent = 'Local (Offline)';
          statCloud.style.color = 'var(--text-muted)';
        }
      }

      if (listEl) {
        if (accounts.length === 0) {
          listEl.innerHTML = `<div style="padding: 1rem; border: 1px dashed var(--border-medium); border-radius: var(--radius-md); color: var(--text-muted); font-size: 0.84rem; text-align: center;">Nenhuma conta Google Drive ou pasta cloud adicionada ainda. Clique em <strong>+ Conectar Conta Google Drive (OAuth)</strong> ou <strong>+ Adicionar Pasta Cloud Local</strong>.</div>`;
        } else {
          listEl.innerHTML = accounts.map(acc => {
            const isOAuth = acc.provider === 'gdrive_oauth';
            const provLabel = isOAuth ? 'Google Drive OAuth' : 'Pasta Cloud Local';
            const used = typeof acc.quotaUsed === 'number' ? this.formatBytes(acc.quotaUsed) : null;
            const total = typeof acc.quotaTotal === 'number' ? this.formatBytes(acc.quotaTotal) : null;
            const pct = (acc.quotaUsed && acc.quotaTotal) ? Math.min(100, Math.round((acc.quotaUsed / acc.quotaTotal) * 100)) : 0;
            const quotaLine = (used && total) ? `${used} / ${total} (${pct}%)` : (used ? `${used} em snapshots` : 'Pronto para sincronização');
            const syncTime = acc.lastSyncAt ? `Último sync: ${this.formatDate(acc.lastSyncAt)}` : 'Nunca sincronizado';
            const errNote = acc.status === 'reauth_required' ? `<span style="color:#f87171;font-weight:700;">Sessão expirada — reconecte</span>` : '';
            return `
              <div class="cloud-account-card ${acc.isDefault ? 'is-default' : ''}">
                <div class="cloud-account-left">
                  <img class="cloud-account-avatar" src="${this.escapeHtml(acc.avatar || 'icons/icon.png')}" alt="" onerror="this.src='icons/icon.png'">
                  <div class="cloud-account-info">
                    <div class="cloud-account-title-row">
                      <span class="cloud-account-name">${this.escapeHtml(acc.label || acc.name)}</span>
                      <span class="cloud-provider-pill">${provLabel}</span>
                      ${acc.isDefault ? '<span class="cloud-default-pill">Padrão</span>' : ''}
                    </div>
                    <div class="cloud-account-sub">${this.escapeHtml(acc.email || '')} • ${this.escapeHtml(acc.syncFolder || '')}</div>
                    <div class="cloud-account-sub">${quotaLine} • ${syncTime} ${errNote}</div>
                    ${acc.quotaTotal ? `<div class="cloud-quota-bar"><div class="cloud-quota-fill" style="width:${pct}%"></div></div>` : ''}
                  </div>
                </div>
                <div class="cloud-account-actions">
                  ${!acc.isDefault ? `<button type="button" class="btn btn-xs btn-secondary" data-cloud-action="default" data-acc-id="${this.escapeHtml(acc.id)}">Definir Padrão</button>` : ''}
                  <button type="button" class="btn btn-xs btn-primary" data-cloud-action="sync" data-acc-id="${this.escapeHtml(acc.id)}">${azIcon('cloud', 12)} Sincronizar</button>
                  <button type="button" class="btn btn-xs btn-secondary" data-cloud-action="refresh" data-acc-id="${this.escapeHtml(acc.id)}">${azIcon('refresh', 12)} Testar</button>
                  <button type="button" class="btn btn-xs btn-ghost" style="color:#ef4444;border:1px solid rgba(239,68,68,0.3);" data-cloud-action="disconnect" data-acc-id="${this.escapeHtml(acc.id)}">Desconectar</button>
                </div>
              </div>
            `;
          }).join('');

          listEl.querySelectorAll('[data-cloud-action]').forEach(btn => {
            btn.onclick = async () => {
              const action = btn.dataset.cloudAction;
              const accId = btn.dataset.accId;
              if (action === 'default') {
                const r = await apiFetch(`/api/cloud/accounts/${encodeURIComponent(accId)}/default`, { method: 'POST' });
                if (r.ok) {
                  this.showToast('Conta padrão atualizada!', 'success');
                  await this.refreshCloudUI();
                }
              } else if (action === 'refresh') {
                btn.disabled = true;
                try {
                  const r = await apiFetch(`/api/cloud/accounts/${encodeURIComponent(accId)}/refresh`, { method: 'POST' });
                  const d = await r.json();
                  this.showToast(d.success ? 'Ligação verificada com sucesso!' : (d.error || 'Falha ao testar conta.'), d.success ? 'success' : 'error');
                  await this.refreshCloudUI();
                } finally { btn.disabled = false; }
              } else if (action === 'sync') {
                btn.disabled = true;
                btn.textContent = '...';
                const progBox = document.getElementById('cloud-sync-progress-box');
                const progText = document.getElementById('cloud-sync-progress-text');
                if (progBox) progBox.classList.remove('hidden');
                if (progText) progText.textContent = 'A ligar ao Google Drive e a verificar saves em Azmeus/Saves/...';
                try {
                  const r = await apiFetch('/api/saves/cloud/sync', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: 'all', accountId: accId }),
                    timeoutMs: 60000
                  });
                  const d = await r.json();
                  if (progText) progText.textContent = d.success ? (d.message || 'Sincronização concluída!') : (d.error || 'Erro ao sincronizar.');
                  this.showToast(d.success ? (d.message || 'Sincronizado!') : (d.error || 'Erro ao sincronizar.'), d.success ? 'success' : 'error');
                  await this.refreshCloudUI();
                } finally {
                  btn.disabled = false;
                  btn.innerHTML = `${azIcon('cloud', 12)} Sincronizar`;
                  setTimeout(() => { if (progBox) progBox.classList.add('hidden'); }, 1500);
                }
              } else if (action === 'disconnect') {
                const ok = await this.showConfirmModal({
                  title: 'Desconectar Conta Cloud',
                  message: 'Deseja desconectar esta conta do AZMEUS? Os saves já guardados no Google Drive não serão apagados.',
                  confirmText: 'Sim, desconectar',
                  cancelText: 'Cancelar',
                  iconName: 'shield',
                  danger: true
                });
                if (!ok) return;
                const r = await apiFetch(`/api/cloud/accounts/${encodeURIComponent(accId)}`, { method: 'DELETE' });
                const d = await r.json();
                if (d.success) {
                  this.showToast('Conta desconectada com sucesso.', 'info');
                  await this.refreshCloudUI();
                }
              }
            };
          });
        }
      }

      this.populateGameCloudAccountSelector?.();
    } catch (e) {}
  }

GameLinkerApp.prototype.populateGameCloudAccountSelector = function(selectedAccountId = null) {
    const sel = document.getElementById('select-game-cloud-account');
    if (!sel) return;
    const accounts = this.cloudAccountsCache || [];
    const current = selectedAccountId !== null ? (selectedAccountId || 'default') : (sel.value || 'default');
    let opts = `<option value="default">Usar Conta Padrão${accounts.find(a => a.isDefault) ? ` (${this.escapeHtml(accounts.find(a => a.isDefault).email || accounts.find(a => a.isDefault).label)})` : ''}</option>`;
    accounts.forEach(acc => {
      opts += `<option value="${this.escapeHtml(acc.id)}">${this.escapeHtml(acc.label || acc.name)} — ${this.escapeHtml(acc.email || '')}</option>`;
    });
    sel.innerHTML = opts;
    sel.value = accounts.some(a => a.id === current) ? current : 'default';
  }

GameLinkerApp.prototype.renderAchievementsList = async function(options = {}) {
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
        scanBtn.innerHTML = `${azIcon('refresh', 13)} A verificar emuladores...`;
        try {
          const res = await apiFetch('/api/game-achievements/scan', { method: 'POST' });
          const scanData = await res.json();
          if (scanData.success) {
            if (scanData.newlyUnlocked && scanData.newlyUnlocked.length > 0) {
              this.playAchievementChime();
              this.showToast(`${scanData.newlyUnlocked.length} Nova(s) Conquista(s) Detectada(s)! (+${scanData.totalXpGained} XP)`, 'success');
            } else {
              this.showToast(`Sincronizado: ${scanData.totalUnlocked} conquistas encontradas nos emuladores locais.`, 'info');
            }
            await this.renderAchievementsList({ refresh: true });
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
      const qs = options.refresh ? '?refresh=true' : (options.fast ? '?fast=1' : '');
      const res = await apiFetch(`/api/game-achievements/summary${qs}`);
      if (!res.ok) return;
      const data = await res.json();
      
      this.profileGamesList = data.games || [];
      this._achSummaryByTitle = new Map();
      for (const g of this.profileGamesList) {
        if (!g?.title) continue;
        const cleanKey = this.cleanGameTitle ? this.cleanGameTitle(g.title).toLowerCase().trim() : g.title.toLowerCase().trim();
        if (cleanKey) this._achSummaryByTitle.set(cleanKey, g);
      }
      this.profileAllAchievements = data.achievements || [];
      if (Array.isArray(data.detectedEmulators)) this.profileDetectedEmulators = data.detectedEmulators;
      this.profileSelectedGameAppId = this.profileSelectedGameAppId || 'all';
      this.profileAchievementsQuery = '';

      const totalUnlocked = data.totalUnlocked || 0;
      this._cachedAchievementsTotal = totalUnlocked;
      const totalPoints = data.totalPoints || 0;
      const gamesCount = data.gamesCount || (data.games ? data.games.length : 0);

      if (summaryBadge) summaryBadge.textContent = `${totalUnlocked} Desbloqueadas (${totalPoints} XP)`;
      if (gamesCountBadge) gamesCountBadge.textContent = `${gamesCount} Jogo(s) Rastreado(s)`;
      if (statEl) statEl.textContent = `${totalUnlocked} Conquistas`;

      this.renderProfileWeeklyAnalytics(data);

      // Renderizar barra de jogos
      if (gamesBar) {
        let barHtml = `
          <button type="button" class="profile-ach-game-pill ${this.profileSelectedGameAppId === 'all' ? 'active' : ''}" data-appid="all">
            <span>All Games</span>
            <span class="profile-ach-game-pill-count">${totalUnlocked}</span>
          </button>
        `;

        this.profileGamesList.forEach(g => {
          const isAct = this.profileSelectedGameAppId === String(g.appId);
          barHtml += `
            <button type="button" class="profile-ach-game-pill ${isAct ? 'active' : ''}" data-appid="${this.escapeHtml(String(g.appId))}">
              <span>${azIcon('gamepad', 12)} ${this.escapeHtml(g.title)}</span>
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

      // Configurar pesquisa & Reveal Secret
      const revealChk = document.getElementById('chk-profile-reveal-secret');
      if (revealChk) {
        revealChk.checked = !!this.profileRevealSecret;
        revealChk.onchange = () => {
          this.profileRevealSecret = !!revealChk.checked;
          this.renderProfileFilteredAchievements();
        };
      }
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

GameLinkerApp.prototype.renderProfileWeeklyAnalytics = function(achData) {
    const isEn = this.currentLang === 'en-US';
    // 1. Weekly Playtime Bars (MON..SUN from library last_played_at or playtime totals)
    const barsEl = document.getElementById('profile-weekly-bars');
    const titleEl = document.getElementById('weekly-playtime-title');
    const avgEl = document.getElementById('weekly-playtime-avg');
    if (barsEl) {
      const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
      const buckets = [0, 0, 0, 0, 0, 0, 0];
      const nowMs = Date.now();
      const weekMs = 7 * 86400 * 1000;
      (this.library || []).forEach(item => {
        const secs = Number(item.total_play_time_seconds) || 0;
        if (secs <= 0) return;
        const dt = item.last_played_at ? new Date(item.last_played_at).getTime() : 0;
        const dIdx = dt ? ((new Date(dt).getDay() + 6) % 7) : 5;
        if (dt && nowMs - dt <= weekMs * 4) {
          buckets[dIdx] += secs / 3600;
        } else {
          buckets[dIdx] += (secs / 3600) * 0.15;
        }
      });
      const totalHrs = buckets.reduce((a, b) => a + b, 0);
      const maxVal = Math.max(0.5, ...buckets);
      const avgHrs = totalHrs / 7;
      if (titleEl) titleEl.textContent = `${isEn ? 'WEEKLY PLAYTIME' : 'TEMPO SEMANAL'} (${totalHrs.toFixed(1)} HRS)`;
      if (avgEl) avgEl.textContent = `AVG ${avgHrs.toFixed(1)}h / ${isEn ? 'DAY' : 'DIA'}`;
      let peakIdx = 0;
      buckets.forEach((v, i) => { if (v > buckets[peakIdx]) peakIdx = i; });
      barsEl.innerHTML = days.map((lbl, idx) => {
        const hPct = totalHrs > 0 ? Math.max(8, Math.round((buckets[idx] / maxVal) * 100)) : 8;
        const isPeak = totalHrs > 0 && idx === peakIdx;
        return `
          <div class="weekly-bar-col" title="${lbl}: ${buckets[idx].toFixed(1)}h">
            <div class="weekly-bar-track">
              <div class="weekly-bar-fill ${isPeak ? 'peak' : ''}" style="height: ${hPct}%;"></div>
            </div>
            <span class="weekly-bar-day">${lbl}</span>
          </div>
        `;
      }).join('');
    }

    // 2. Completion Milestones
    const ratioEl = document.getElementById('milestones-ratio');
    const subEl = document.getElementById('milestones-sub');
    const fillEl = document.getElementById('milestones-fill');
    const xpEl = document.getElementById('milestones-xp-badge');
    const games = achData?.games || this.profileGamesList || [];
    const unlocked = achData?.totalUnlocked || 0;
    const total = games.reduce((s, g) => s + (Number(g.totalCount) || 0), 0) || (this.profileAllAchievements?.length || 0);
    const points = achData?.totalPoints || 0;
    const pct = total > 0 ? Math.min(100, (unlocked / total) * 100) : 0;
    if (ratioEl) ratioEl.textContent = `${unlocked} / ${total}`;
    if (subEl) subEl.textContent = `${pct.toFixed(1)}% ${isEn ? 'Global Completion' : 'Conclusão Global'}`;
    if (fillEl) fillEl.style.width = `${pct.toFixed(1)}%`;
    if (xpEl) xpEl.textContent = `${points.toLocaleString()} XP`;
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
      const rarityLabel = typeof a.globalUnlockPercentage === 'number'
        ? `${a.globalUnlockPercentage}% DOS JOGADORES`
        : (a.rarity ? a.rarity.toUpperCase() : 'COMUM');

      const iconSrc = isUnlocked ? a.icon : (a.icongray || a.icon);
      const hasValidImg = typeof iconSrc === 'string' && /^(https?:\/\/|data:|\/)/i.test(iconSrc.trim());
      const sourceTag = a.source ? `<span class="game-achievement-source-pill">${this.escapeHtml(a.source)}</span>` : '';
      const dateStr = a.unlockDate ? `${this.escapeHtml(a.unlockDate)}` : (isUnlocked ? 'Unlocked' : 'Locked');
      const isHiddenMasked = !isUnlocked && !this.profileRevealSecret && (a.hidden === 1 || a.hidden === true);
      const achTitle = isHiddenMasked ? 'Hidden Achievement' : this.escapeHtml(a.displayName || a.title || 'Conquista');
      const achDesc = isHiddenMasked ? 'Enable Reveal Secret to view details.' : this.escapeHtml(a.description || '');

      html += `
        <div class="achievement-card ${isUnlocked ? 'unlocked' : 'locked'}">
          <div class="achievement-icon-wrap">
            ${hasValidImg ? `<img class="achievement-icon-img" src="${this.escapeHtml(iconSrc)}" alt="${this.escapeHtml(a.displayName || 'Conquista')}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />` : ''}
            <div class="achievement-icon" style="display:${hasValidImg ? 'none' : 'flex'};">${isUnlocked ? azIcon('trophy', 20) : azIcon('lock', 18)}</div>
          </div>
          <div class="achievement-meta">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;">
              <span class="achievement-game-tag" style="font-size: 0.68rem; font-weight: 700; color: var(--accent-cyan); text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px;">${this.escapeHtml(a.gameTitle || 'Jogo')}</span>
              <span class="game-achievement-rarity ${rarityClass}">${rarityLabel}</span>
            </div>
            <div class="achievement-title" style="margin-top: 2px;">${achTitle}</div>
            <div class="achievement-desc">${achDesc}</div>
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
      if (data.success && (data.newlyUnlocked || data.unlocked)) {
        this.playAchievementChime();
        this.showToast(`Conquista Desbloqueada: ${data.achievement.title}! (+${data.achievement.xp} XP)`, 'success');
        this.renderAchievementsList();
        this.updateProfileTopbarUI();
      }
    } catch (e) {}
  }

GameLinkerApp.prototype.refreshSavesList = async function(gameId) {
    const container = document.getElementById('saves-snapshots-container');
    if (!container) return;
    let latestSnapshot = null;

    if (!this.cloudAccountsCache) {
      try {
        const accRes = await apiFetch('/api/cloud/accounts');
        if (accRes.ok) {
          const accData = await accRes.json();
          this.cloudAccountsCache = accData.accounts || [];
          this.cloudSettingsCache = accData.settings || {};
        }
      } catch {}
    }

    const isStillActiveGame = () => {
      if (!this.activeModalGame) return false;
      const instId = this.getGameInLibrary ? this.getGameInLibrary(this.activeModalGame)?.id : null;
      return String(this.activeModalGame.id) === String(gameId) || (instId && String(instId) === String(gameId));
    };

    try {
      const res = await apiFetch(`/api/saves/list?id=${encodeURIComponent(gameId)}`);
      if (!isStillActiveGame()) return;
      if (res.ok) {
        const data = await res.json();
        const snapshots = data.snapshots || [];
        latestSnapshot = snapshots[0] || null;
        this.populateGameCloudAccountSelector?.(data.assignedAccountId || 'default');

        if (snapshots.length === 0) {
          container.innerHTML = '<span style="font-size: 0.74rem; color: var(--text-muted);">Nenhum snapshot de save guardado ainda.</span>';
        } else {
          let html = '';
          snapshots.forEach(s => {
            const dt = s.created_at || (s.time ? new Date(s.time).toISOString() : '');
            const sz = typeof s.size === 'number' ? this.formatBytes(s.size) : (s.size || 'ZIP');
            const shaShort = s.sha256 ? `<span class="snapshot-sha-pill" title="SHA-256: ${this.escapeHtml(s.sha256)}">${this.escapeHtml(s.sha256.slice(0, 7))}</span>` : '';
            html += `
              <div class="snapshot-item">
                <div class="snapshot-item-meta">
                  <span>${s.pinned ? azIcon('star', 12) : azIcon('save', 12)} ${this.escapeHtml(s.file || 'Snapshot')} • ${dt ? this.formatDate(dt) : ''}</span>
                  ${shaShort}
                </div>
                <div class="snapshot-item-actions">
                  <span style="font-family: var(--font-mono); color: var(--accent-cyan); font-size: 0.7rem;">${sz}</span>
                  <button type="button" class="btn btn-xs btn-secondary" data-restore-file="${this.escapeHtml(s.file)}" title="Restaurar este snapshot">${azIcon('refresh', 11)}</button>
                  <button type="button" class="snapshot-pin-btn ${s.pinned ? 'pinned' : ''}" data-pin-file="${this.escapeHtml(s.file)}" data-pinned="${s.pinned ? '1' : '0'}" title="${s.pinned ? 'Desafixar' : 'Fixar marco (protegido da rotação)'}">${azIcon('star', 12)}</button>
                </div>
              </div>
            `;
          });
          container.innerHTML = html;
          container.querySelectorAll('[data-pin-file]').forEach(btn => {
            btn.onclick = async () => {
              const pinned = btn.dataset.pinned !== '1';
              await apiFetch('/api/saves/pin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: gameId, backupFile: btn.dataset.pinFile, pinned })
              });
              this.refreshSavesList(gameId);
            };
          });
        }
      }
    } catch (e) {}

    // Também carregar ficheiros reais guardados no Google Drive (Azmeus/Saves/<Jogo>/)
    try {
      const chosenAcc = document.getElementById('select-game-cloud-account')?.value || '';
      const gameTitle = this.activeModalGame?.title || gameId;
      const cfRes = await apiFetch(`/api/saves/cloud/files?id=${encodeURIComponent(gameId)}&title=${encodeURIComponent(gameTitle)}${chosenAcc && chosenAcc !== 'default' ? `&accountId=${encodeURIComponent(chosenAcc)}` : ''}`);
      if (!isStillActiveGame()) return;
      if (cfRes.ok) {
        const cfData = await cfRes.json();
        const cloudContainer = document.getElementById('modal-saves-list') || document.getElementById('saves-snapshots-container');
        if (cloudContainer && cfData.success && cfData.connected) {
          cloudContainer.querySelectorAll('.cloud-saves-files-block').forEach(el => el.remove());
          const files = Array.isArray(cfData.files) ? cfData.files : [];
          const cleanTitle = this.activeModalGame?.title || gameId;
          let cloudHtml = `
            <div class="cloud-saves-files-block" style="margin-top: 0.85rem; padding-top: 0.75rem; border-top: 1px dashed rgba(255,255,255,0.12);">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.55rem; flex-wrap:wrap;">
                <span style="font-size:0.78rem; font-weight:700; color:var(--accent-cyan); display:inline-flex; align-items:center; gap:0.35rem;">${azIcon('cloud', 13)} Saves no Google Drive (${this.escapeHtml(cleanTitle)})</span>
                ${files.length > 0 ? `<button type="button" class="btn btn-xs btn-outline-cyan" id="btn-restore-from-cloud-files">${azIcon('download', 12)} Restaurar da Nuvem</button>` : ''}
              </div>
          `;
          if (files.length === 0) {
            cloudHtml += `<div style="font-size:0.76rem; color:var(--text-muted);">Ainda sem saves sincronizados na nuvem para este jogo.</div>`;
          } else {
            // Agrupar por slot/pasta amigável (ex: Save 1, Save 2...)
            const groupsMap = new Map();
            files.forEach(f => {
              const rel = String(f.relPath || f.name || '');
              const parts = rel.split('/').filter(Boolean);
              const slotMatch = rel.match(/slot[_-]?0*(\d+)/i);
              let groupKey = 'root';
              let friendlyLabel = `${cleanTitle} — Save 1`;
              if (slotMatch) {
                const slotNum = Number(slotMatch[1]);
                groupKey = `slot_${slotNum}`;
                friendlyLabel = `${cleanTitle} — Save ${slotNum === 0 ? 1 : slotNum}`;
              } else if (parts.length > 1) {
                const parent = parts[parts.length - 2];
                const isHexId = /^[0-9a-f]{16,}$/i.test(parent);
                groupKey = parent;
                friendlyLabel = isHexId ? `${cleanTitle} — Save Principal` : `${cleanTitle} — ${parent}`;
              }
              if (!groupsMap.has(groupKey)) {
                groupsMap.set(groupKey, { label: friendlyLabel, items: [], totalSize: 0, latestMs: 0 });
              }
              const g = groupsMap.get(groupKey);
              g.items.push(f);
              g.totalSize += Number(f.size) || 0;
              const t = f.modifiedTime ? new Date(f.modifiedTime).getTime() : 0;
              if (t > g.latestMs) g.latestMs = t;
            });

            const fmtDateTime = (msOrIso) => {
              if (!msOrIso) return '';
              try {
                return new Date(msOrIso).toLocaleString(this.currentLang === 'en-US' ? 'en-US' : 'pt-PT', {
                  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
                });
              } catch { return this.formatDate(msOrIso); }
            };
            const groups = Array.from(groupsMap.values()).sort((a, b) => b.latestMs - a.latestMs);
            groups.forEach((g, idx) => {
              const sz = g.totalSize > 1024 * 1024 ? `${(g.totalSize / (1024 * 1024)).toFixed(2)} MB` : `${Math.max(1, Math.round(g.totalSize / 1024))} KB`;
              const dt = g.latestMs ? fmtDateTime(g.latestMs) : '';
              cloudHtml += `
                <details style="margin-bottom:0.45rem; background:rgba(255,255,255,0.025); border:1px solid var(--border-subtle); border-radius:8px; padding:0.45rem 0.65rem;">
                  <summary style="cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:0.5rem; list-style:none;">
                    <span style="font-size:0.8rem; font-weight:600; color:var(--text-primary); display:inline-flex; align-items:center; gap:0.35rem;">${azIcon('save', 13)} ${this.escapeHtml(g.label || `Save ${idx + 1}`)}</span>
                    <span style="font-size:0.72rem; color:var(--text-muted);">${dt ? `${this.currentLang === 'en-US' ? 'Updated' : 'Atualizado'} ${dt} • ` : ''}${g.items.length} ${this.currentLang === 'en-US' ? 'file(s)' : 'ficheiro(s)'} • <strong style="color:var(--accent-cyan);">${sz}</strong></span>
                  </summary>
                  <div style="margin-top:0.5rem; padding-top:0.45rem; border-top:1px solid rgba(255,255,255,0.06); display:flex; flex-direction:column; gap:0.3rem;">
                    ${g.items.map(f => {
                      const fsz = f.size > 1024 * 1024 ? `${(f.size / (1024 * 1024)).toFixed(2)} MB` : `${Math.max(1, Math.round((f.size || 0) / 1024))} KB`;
                      const fdt = f.modifiedTime ? fmtDateTime(f.modifiedTime) : '';
                      return `<div style="display:flex; justify-content:space-between; font-size:0.74rem; color:var(--text-secondary);"><span>${this.escapeHtml(f.name || f.relPath)}${fdt ? ` • ${fdt}` : ''}</span><span style="font-family:var(--font-mono); color:var(--accent-cyan);">${fsz}</span></div>`;
                    }).join('')}
                  </div>
                </details>
              `;
            });
          }
          cloudHtml += `</div>`;
          cloudContainer.insertAdjacentHTML('beforeend', cloudHtml);
        }
      }
    } catch {}

    const accSel = document.getElementById('select-game-cloud-account');
    if (accSel) {
      accSel.onchange = async () => {
        try {
          await apiFetch('/api/cloud/game-account', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ gameId, accountId: accSel.value })
          });
          this.showToast('Conta Google Drive deste jogo atualizada!', 'success');
        } catch {}
      };
    }

    const resolveSavePath = async (forcePick = false) => {
      if (!forcePick && this.activeModalSavePath) return this.activeModalSavePath;
      const picked = await this.pickFolder(this.currentLang === 'en-US' ? 'Select game save folder' : 'Selecione a pasta de saves do jogo');
      if (picked) {
        this.activeModalSavePath = picked;
        const pathEl = document.getElementById('saves-detected-path');
        if (pathEl) pathEl.textContent = picked;
        const tagEl = document.getElementById('saves-status-tag');
        if (tagEl) {
          tagEl.textContent = 'Pasta Configurada';
          tagEl.style.background = 'rgba(34, 197, 94, 0.15)';
          tagEl.style.color = '#4ade80';
        }
        await apiFetch('/api/cloud/game-account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gameId, savePath: picked, title: this.activeModalGame?.title || gameId })
        }).catch(() => {});
      }
      return picked;
    };

    const changePathBtn = document.getElementById('btn-change-save-path');
    if (changePathBtn) {
      changePathBtn.onclick = () => resolveSavePath(true);
    }

    const backupBtn = document.getElementById('btn-create-save-snapshot');
    if (backupBtn) {
      backupBtn.onclick = async () => {
        if (this.runningSessions && this.runningSessions.has(gameId)) {
          this.showToast('Encerre o jogo antes de criar um snapshot para evitar corrupção do save.', 'warning');
          return;
        }
        const savePath = await resolveSavePath(false);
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
            if (data.sizeWarning) this.showToast(data.sizeWarning, 'warning');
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
    let performSyncFn = null;
    if (syncCloudBtn) {
      const performSync = async (resolution = 'auto') => {
        const orig = syncCloudBtn.innerHTML;
        const progBox = document.getElementById('modal-cloud-sync-progress');
        const progText = document.getElementById('modal-cloud-sync-progress-text');
        if (progBox) progBox.classList.remove('hidden');
        if (progText) progText.textContent = `A sincronizar "${this.activeModalGame?.title || gameId}" com o Google Drive...`;
        syncCloudBtn.disabled = true;
        syncCloudBtn.innerHTML = `${azIcon('refresh', 13)} A sincronizar...`;
        try {
          const chosenAcc = document.getElementById('select-game-cloud-account')?.value;
          const payload = {
            id: gameId,
            title: this.activeModalGame?.title || gameId,
            savePath: this.activeModalSavePath || '',
            resolution
          };
          if (chosenAcc && chosenAcc !== 'default') payload.accountId = chosenAcc;
          const res = await apiFetch('/api/saves/cloud/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            timeoutMs: 60000
          });
          const data = await res.json();
          if (res.status === 409 && data.conflict) {
            const useCloud = await this.showConfirmModal({
              title: 'Conflito de Save Detetado',
              message: `O save local (${this.formatDate(data.localSnapshot?.updatedAt)}) e o do Google Drive (${this.formatDate(data.remoteSnapshot?.updatedAt)}) foram modificados em separado. Deseja manter ambos os snapshots ou usar o local?`,
              confirmText: 'Manter Ambos (Seguro)',
              cancelText: 'Enviar Local (Substituir Nuvem)',
              iconName: 'alert'
            });
            await performSync(useCloud ? 'keep_both' : 'use_local');
            return;
          }
          if (data.success) {
            this.showToast(data.message || `${data.syncedFiles || 0} snapshot(s) sincronizado(s)!`, 'success');
            if (Array.isArray(data.warnings) && data.warnings.length > 0) this.showToast(data.warnings[0], 'warning');
            this.refreshSavesList(gameId);
          } else {
            this.showToast(data.error || 'Erro ao sincronizar save na nuvem.', 'error');
          }
        } catch (err) {
          this.showToast(`Erro na sincronização: ${err.message}`, 'error');
        } finally {
          syncCloudBtn.disabled = false;
          syncCloudBtn.innerHTML = orig;
          const progBox = document.getElementById('modal-cloud-sync-progress');
          setTimeout(() => { if (progBox) progBox.classList.add('hidden'); }, 1500);
        }
      };
      performSyncFn = performSync;
      syncCloudBtn.onclick = () => performSync('auto');
    }

    const restoreCloudBtn = document.getElementById('btn-restore-from-cloud-files');
    if (restoreCloudBtn && performSyncFn) {
      restoreCloudBtn.onclick = async () => {
        const ok = await this.showConfirmModal({
          title: 'Restaurar Save da Nuvem',
          message: 'Deseja transferir e aplicar o save do Google Drive nesta máquina? Será criado um snapshot de segurança local antes de substituir.',
          confirmText: 'Sim, restaurar da nuvem',
          cancelText: 'Cancelar',
          iconName: 'cloud'
        });
        if (ok) await performSyncFn('use_cloud');
      };
    }

    const restoreSnapshotFile = async (backupFile) => {
      if (this.runningSessions && this.runningSessions.has(gameId)) {
        this.showToast('Encerre o jogo antes de restaurar o save.', 'warning');
        return;
      }
      if (!backupFile) {
        this.showToast('Nenhum snapshot disponível para restaurar.', 'warning');
        return;
      }
      const targetPath = await resolveSavePath(false);
      if (!targetPath) return;
      const okRestore = await this.showConfirmModal({
        title: 'Restaurar Snapshot de Save',
        message: `Deseja restaurar o snapshot "${backupFile}"? Um backup de segurança do estado atual (pre_restore) será criado automaticamente antes.`,
        confirmText: 'Sim, restaurar',
        cancelText: 'Não',
        iconName: 'refresh'
      });
      if (!okRestore) return;
      try {
        const res = await apiFetch('/api/saves/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: gameId, backupFile, targetPath })
        });
        const data = await res.json();
        if (data.success) {
          this.showToast(data.safetyBackup ? `Save restaurado! Backup de segurança: ${data.safetyBackup}` : 'Save restaurado com sucesso!', 'success');
          this.refreshSavesList(gameId);
        } else {
          this.showToast(data.error || 'Nenhum snapshot para restaurar', 'error');
        }
      } catch (err) {
        this.showToast(`Erro ao restaurar: ${err.message}`, 'error');
      }
    };

    container.querySelectorAll('[data-restore-file]').forEach(btn => {
      btn.onclick = () => restoreSnapshotFile(btn.dataset.restoreFile);
    });

    const restoreBtn = document.getElementById('btn-restore-save-snapshot');
    if (restoreBtn) {
      restoreBtn.onclick = () => restoreSnapshotFile(latestSnapshot?.file || null);
    }
  }
