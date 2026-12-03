/**
 * AZMEUS - Toast Notifications & UI Status Messages
 */

GameLinkerApp.prototype.showToast = function(message, type = 'default') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const iconName = type === 'success' ? 'check' : (type === 'error' || type === 'warning' ? 'alert' : 'zap');
    toast.innerHTML = `<span style="display:inline-flex; align-items:center;">${azIcon(iconName, 14)}</span> <span>${this.escapeHtml(message)}</span>`;
    this.dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 200);
    }, 2800);
  }

GameLinkerApp.prototype.showStatus = function(message, type = 'info') {
    this.dom.statusMessage.textContent = message;
    this.dom.statusBar.className = `status-bar ${type}`;
    this.dom.statusBar.classList.remove('hidden');
  }

GameLinkerApp.prototype.showConfirmModal = function(options = {}) {
    const isEn = this.currentLang === 'en-US';
    const opts = typeof options === 'string' ? { message: options } : (options || {});
    const modal = document.getElementById('azmeus-confirm-modal');
    if (!modal) {
      return Promise.resolve(true);
    }

    const dialog = document.getElementById('azmeus-confirm-dialog');
    const iconEl = document.getElementById('azmeus-confirm-icon');
    const titleEl = document.getElementById('azmeus-confirm-title');
    const msgEl = document.getElementById('azmeus-confirm-message');
    const okBtn = document.getElementById('azmeus-confirm-ok');
    const cancelBtn = document.getElementById('azmeus-confirm-cancel');
    const closeBtn = document.getElementById('azmeus-confirm-close');

    if (dialog) dialog.classList.toggle('is-danger', !!opts.danger);
    if (iconEl) iconEl.innerHTML = opts.danger ? azIcon('alert', 22) : azIcon(opts.iconName || 'shield', 22);
    if (titleEl) titleEl.textContent = opts.title || (isEn ? 'Confirm Action' : 'Confirmar Ação');
    if (msgEl) msgEl.textContent = opts.message || '';
    if (okBtn) {
      okBtn.textContent = opts.confirmText || (isEn ? 'Yes' : 'Sim');
      okBtn.className = opts.danger ? 'btn btn-danger' : 'btn btn-primary btn-glow';
    }
    if (cancelBtn) cancelBtn.textContent = opts.cancelText || (isEn ? 'No' : 'Não');

    modal.classList.toggle('in-bigpicture', !!this.bigPictureActive);
    modal.classList.remove('hidden');

    return new Promise((resolve) => {
      let settled = false;
      const cleanup = (result) => {
        if (settled) return;
        settled = true;
        modal.classList.add('hidden');
        modal.classList.remove('in-bigpicture');
        window.removeEventListener('keydown', onKeyDown, true);
        resolve(result);
      };

      const onKeyDown = (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          cleanup(false);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          cleanup(true);
        }
      };

      window.addEventListener('keydown', onKeyDown, true);
      if (okBtn) okBtn.onclick = () => cleanup(true);
      if (cancelBtn) cancelBtn.onclick = () => cleanup(false);
      if (closeBtn) closeBtn.onclick = () => cleanup(false);
      modal.onclick = (e) => {
        if (e.target === modal) cleanup(false);
      };
      setTimeout(() => { (opts.danger ? cancelBtn : okBtn)?.focus(); }, 20);
    });
  }
