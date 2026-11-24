/**
 * AZMEUS - Toast Notifications & UI Status Messages
 */

GameLinkerApp.prototype.showToast = function(message, type = 'default') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${type === 'success' ? '✓' : 'ℹ️'}</span> <span>${this.escapeHtml(message)}</span>`;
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
