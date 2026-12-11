/**
 * AZMEUS - Gamepad Controller & Spatial Navigation Engine
 */

GameLinkerApp.prototype.initGamepadNavigation = function() {
    this.gamepadConnected = false;
    this.gamepadFocusIndex = -1;
    this._lastGamepadAction = 0;

    window.addEventListener('gamepadconnected', (e) => {
      this.gamepadConnected = true;
      const indicator = document.getElementById('gamepad-status-indicator');
      const nameEl = document.getElementById('gamepad-device-name');
      const bpIndicator = document.getElementById('bp-gamepad-pill');
      const bpStatusText = document.getElementById('bp-controller-status-text');

      if (indicator) indicator.classList.remove('hidden');
      if (nameEl) nameEl.textContent = (e.gamepad.id || 'Gamepad').slice(0, 16);
      if (bpIndicator) bpIndicator.classList.remove('hidden');
      if (bpStatusText) bpStatusText.textContent = (e.gamepad.id || 'Controller').slice(0, 18);

      this.showToast(`Controller connected: ${e.gamepad.id.slice(0, 20)}...`, 'success');
      this.startGamepadLoop();
    });

    window.addEventListener('gamepaddisconnected', () => {
      this.gamepadConnected = false;
      const indicator = document.getElementById('gamepad-status-indicator');
      const bpIndicator = document.getElementById('bp-gamepad-pill');
      if (indicator) indicator.classList.add('hidden');
      if (bpIndicator) bpIndicator.classList.add('hidden');
      document.querySelectorAll('.gamepad-focused').forEach(el => el.classList.remove('gamepad-focused'));
    });
  }

GameLinkerApp.prototype.startGamepadLoop = function() {
    if (this._gamepadLoopActive) return;
    this._gamepadLoopActive = true;

    const loop = () => {
      if (!this.gamepadConnected) {
        this._gamepadLoopActive = false;
        return;
      }

      const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = gamepads[0] || gamepads[1];
      const now = Date.now();

      if (gp && now - this._lastGamepadAction > 180) {
        const dUp = gp.buttons[12]?.pressed || gp.axes[1] < -0.5;
        const dDown = gp.buttons[13]?.pressed || gp.axes[1] > 0.5;
        const dLeft = gp.buttons[14]?.pressed || gp.axes[0] < -0.5;
        const dRight = gp.buttons[15]?.pressed || gp.axes[0] > 0.5;

        const btnA = gp.buttons[0]?.pressed; // Confirm / Play
        const btnB = gp.buttons[1]?.pressed; // Back / Close modal
        const btnX = gp.buttons[2]?.pressed; // Favorite
        const btnY = gp.buttons[3]?.pressed; // Search or Details
        const btnLB = gp.buttons[4]?.pressed; // Prev Tab
        const btnRB = gp.buttons[5]?.pressed; // Next Tab

        // Short-circuit idle frames BEFORE querying DOM / getBoundingClientRect()
        const hasInput = dUp || dDown || dLeft || dRight || btnA || btnB || btnX || btnY || btnLB || btnRB;
        if (hasInput) {
        // SE O MODO BIG PICTURE ESTIVER ATIVO:
        if (this.bigPictureActive) {
          // 1. Navegação no Teclado Virtual (OSK):
          if (this.oskActive) {
            if (dUp) {
              this._lastGamepadAction = now;
              this.navigateOSK('up');
            } else if (dDown) {
              this._lastGamepadAction = now;
              this.navigateOSK('down');
            } else if (dLeft) {
              this._lastGamepadAction = now;
              this.navigateOSK('left');
            } else if (dRight) {
              this._lastGamepadAction = now;
              this.navigateOSK('right');
            } else if (btnA) {
              this._lastGamepadAction = now + 150;
              this.pressCurrentOSKKey();
            } else if (btnX) {
              this._lastGamepadAction = now + 150;
              this.handleOSKKeyInput('backspace');
            } else if (btnY) {
              this._lastGamepadAction = now + 150;
              this.handleOSKKeyInput('space');
            } else if (btnB) {
              this._lastGamepadAction = now + 150;
              this.closeOSK();
            }
            requestAnimationFrame(loop);
            return;
          }

          // 2. Navegação dentro de Páginas / Modais abertos no Big Picture:
          if (this.isAnyModalOpenInBigPicture && this.isAnyModalOpenInBigPicture()) {
            const activeModal = document.querySelector('.modal-backdrop.in-bigpicture:not(.hidden), #sources-modal:not(.hidden), #recomp-setup-modal:not(.hidden), #cloudflare-challenge-modal:not(.hidden), #add-game-modal:not(.hidden), #scan-games-modal:not(.hidden)');
            if (activeModal) {
              const focusables = Array.from(activeModal.querySelectorAll(
                '.btn-back, .btn, .tab-btn, .profile-tab-btn, .platform-tab, .btn-multi-dropdown, .modal-platform-group-header, .game-ach-filter-pill, .profile-ach-game-pill, .source-switch-toggle input, button:not([disabled]), .form-input, .custom-select, input[type="checkbox"], [tabindex="0"]'
              )).filter(el => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0 && !el.closest('.hidden');
              });

              if (focusables.length > 0) {
                if (dDown || dRight) {
                  this._lastGamepadAction = now;
                  this.modalFocusIndex = ((this.modalFocusIndex || 0) + 1) % focusables.length;
                  this.setGamepadFocus(focusables[this.modalFocusIndex]);
                } else if (dUp || dLeft) {
                  this._lastGamepadAction = now;
                  this.modalFocusIndex = ((this.modalFocusIndex || 0) - 1 + focusables.length) % focusables.length;
                  this.setGamepadFocus(focusables[this.modalFocusIndex]);
                } else if (btnA) {
                  this._lastGamepadAction = now + 150;
                  const target = focusables[this.modalFocusIndex];
                  if (target) {
                    if (target.tagName === 'SELECT' && target.options?.length) {
                      target.selectedIndex = (target.selectedIndex + 1) % target.options.length;
                      target.dispatchEvent(new Event('change', { bubbles: true }));
                    } else {
                      target.click();
                    }
                  }
                }
              }

              if (btnB) {
                this._lastGamepadAction = now + 150;
                this.closeAllBigPictureModals();
              } else if (btnLB || btnRB) {
                this._lastGamepadAction = now + 200;
                const tabs = Array.from(activeModal.querySelectorAll('.tab-btn, .profile-tab-btn, .platform-tab')).filter(t => !t.closest('.hidden'));
                if (tabs.length > 0) {
                  const activeIdx = tabs.findIndex(t => t.classList.contains('active'));
                  const nextIdx = btnRB ? (activeIdx + 1) % tabs.length : (activeIdx - 1 + tabs.length) % tabs.length;
                  tabs[nextIdx].click();
                  this.setGamepadFocus(tabs[nextIdx]);
                }
              }

              requestAnimationFrame(loop);
              return;
            }
          }

          // 3. Navegação completa por todas as zonas do Big Picture (Topbar, Categorias, Filtros, Prateleiras/Carrossel, Ações):
          if (dUp) {
            this._lastGamepadAction = now;
            this.navigateBigPictureZone('up');
          } else if (dDown) {
            this._lastGamepadAction = now;
            this.navigateBigPictureZone('down');
          } else if (dLeft) {
            this._lastGamepadAction = now;
            this.navigateBigPictureZone('left');
          } else if (dRight) {
            this._lastGamepadAction = now;
            this.navigateBigPictureZone('right');
          } else if (btnA) {
            this._lastGamepadAction = now + 150;
            this.activateBigPictureFocusedElement();
          } else if (btnB) {
            this._lastGamepadAction = now + 150;
            this.backBigPictureZone();
          } else if (btnX) {
            this._lastGamepadAction = now + 150;
            this.toggleFavoriteBigPictureFocusedGame();
          } else if (btnY) {
            this._lastGamepadAction = now + 150;
            this.openOSK();
          } else if (btnLB || btnRB) {
            this._lastGamepadAction = now + 200;
            const cats = Array.from(document.querySelectorAll('.bp-cat-btn')).map(b => b.dataset.cat).filter(Boolean);
            if (cats.length > 0) {
              const curIdx = Math.max(0, cats.indexOf(this.bigPictureCategory));
              const nextIdx = btnRB ? (curIdx + 1) % cats.length : (curIdx - 1 + cats.length) % cats.length;
              const targetBtn = document.querySelector(`.bp-cat-btn[data-cat="${cats[nextIdx]}"]`);
              if (targetBtn) targetBtn.click();
            }
          }
        } else {
          // NAVEGAÇÃO NORMAL DO LAUNCHER DESKTOP:
          const interactiveEls = Array.from(document.querySelectorAll(
            '.game-card, .sidebar-nav-item, #sidebar-profile-btn, #btn-bigpicture-toggle, .modal-close, #modal-play-game-btn, #btn-recomp-highlight-action, .btn-primary'
          )).filter(el => {
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && !el.closest('.hidden');
          });

          if (dRight || dDown) {
            this._lastGamepadAction = now;
            this.gamepadFocusIndex = (this.gamepadFocusIndex + 1) % interactiveEls.length;
            this.setGamepadFocus(interactiveEls[this.gamepadFocusIndex]);
          } else if (dLeft || dUp) {
            this._lastGamepadAction = now;
            this.gamepadFocusIndex = (this.gamepadFocusIndex - 1 + interactiveEls.length) % interactiveEls.length;
            this.setGamepadFocus(interactiveEls[this.gamepadFocusIndex]);
          } else if (btnA) {
            this._lastGamepadAction = now + 150;
            if (interactiveEls[this.gamepadFocusIndex]) {
              interactiveEls[this.gamepadFocusIndex].click();
            }
          } else if (btnB) {
            this._lastGamepadAction = now + 150;
            const isOpen = (id) => {
              const el = document.getElementById(id);
              return el && !el.classList.contains('hidden');
            };
            if (isOpen('cloudflare-challenge-modal')) this.closeCloudflareChallengeModal?.();
            else if (isOpen('recomp-setup-modal')) this.closeRecompSetupModal?.();
            else if (isOpen('scan-games-modal')) this.closeScanModal?.();
            else if (isOpen('add-game-modal')) this.closeAddGameModal?.();
            else if (isOpen('downloads-modal')) this.closeDownloadsModal?.();
            else if (isOpen('sources-modal')) this.closeSourcesModal?.();
            else if (isOpen('game-modal')) this.closeModal?.();
            else if (isOpen('profiles-modal')) this.closeProfilesModal?.();
            else if (isOpen('settings-modal')) this.closeSettingsModal?.();
          } else if (btnY) {
            this._lastGamepadAction = now + 250;
            this.dom.searchInput?.focus();
          } else if (btnLB || btnRB) {
            this._lastGamepadAction = now + 200;
            const tabs = ['home', 'catalog', 'library', 'downloads', 'settings'];
            const curIdx = tabs.indexOf(this.currentView);
            const nextIdx = btnRB ? (curIdx + 1) % tabs.length : (curIdx - 1 + tabs.length) % tabs.length;
            this.switchView(tabs[nextIdx]);
          }
        }
        }
      }

      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }

GameLinkerApp.prototype.setGamepadFocus = function(el) {
    if (!el) return;
    document.querySelectorAll('.gamepad-focused').forEach(node => node.classList.remove('gamepad-focused'));
    el.classList.add('gamepad-focused');
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }
