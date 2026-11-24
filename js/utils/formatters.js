/**
 * AZMEUS - Formatters & Time/Byte Calculators
 */

GameLinkerApp.prototype.parseSizeInBytes = function(sizeStr) {
    if (!sizeStr) return 0;
    const match = sizeStr.trim().match(/^([\d.,]+)\s*([A-Za-z]+)?$/);
    if (!match) return 0;
    const num = parseFloat(match[1].replace(',', ''));
    const unit = (match[2] || '').toUpperCase();
    const multipliers = {
      B: 1,
      KB: 1024,
      MB: 1024 * 1024,
      GB: 1024 * 1024 * 1024,
      TB: 1024 * 1024 * 1024 * 1024
    };
    return num * (multipliers[unit] || 1);
  }

GameLinkerApp.prototype.formatBytes = function(bytes) {
    if (!bytes || isNaN(bytes) || bytes <= 0) return '0 MB';
    const mb = bytes / (1024 * 1024);
    if (mb >= 1024) return (mb / 1024).toFixed(2) + ' GB';
    return mb.toFixed(1) + ' MB';
  }

GameLinkerApp.prototype.formatDate = function(dateStr) {
    if (!dateStr) return '-';
    try {
      let d;
      const str = String(dateStr).trim();
      if (/^\d{9,11}$/.test(str)) {
        d = new Date(Number(str) * 1000);
      } else if (/^\d{12,14}$/.test(str)) {
        d = new Date(Number(str));
      } else {
        d = new Date(str);
      }
      if (isNaN(d.getTime())) return dateStr;
      const locale = this.currentLang === 'en-US' ? 'en-US' : 'pt-BR';
      return d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return dateStr;
    }
  }

GameLinkerApp.prototype.formatPlaytime = function(seconds) {
    if (!seconds || seconds <= 0) return this.currentLang === 'en-US' ? 'Never played' : 'Nunca jogado';
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins} min`;
  }

GameLinkerApp.prototype.formatEta = function(ms) {
    const isEn = this.currentLang === 'en-US';
    if (!ms || !isFinite(ms) || ms <= 0) return isEn ? 'Calculating...' : 'Calculando...';
    const totalSec = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) return `${hrs}h ${mins}m ${isEn ? 'left' : 'restantes'}`;
    if (mins > 0) return `${mins}m ${secs}s ${isEn ? 'left' : 'restantes'}`;
    return `${secs}s ${isEn ? 'left' : 'restantes'}`;
  }
