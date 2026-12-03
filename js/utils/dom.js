/**
 * AZMEUS - DOM Utilities & String Sanitization
 */

GameLinkerApp.prototype.escapeHtml = function(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

GameLinkerApp.prototype.highlightText = function(text, query) {
    if (!text) return '';
    if (!query) return this.escapeHtml(text);
    const terms = query.trim().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return this.escapeHtml(text);

    const regex = new RegExp(`(${terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    const raw = String(text);
    let out = '';
    let lastIdx = 0;
    let match;
    while ((match = regex.exec(raw)) !== null) {
      if (match.index > lastIdx) {
        out += this.escapeHtml(raw.slice(lastIdx, match.index));
      }
      out += `<span class="highlight-match">${this.escapeHtml(match[0])}</span>`;
      lastIdx = regex.lastIndex;
      if (match[0].length === 0) regex.lastIndex++;
    }
    if (lastIdx < raw.length) {
      out += this.escapeHtml(raw.slice(lastIdx));
    }
    return out;
  }

GameLinkerApp.prototype.normalizeText = function(str) {
    if (!str) return '';
    return String(str)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

GameLinkerApp.prototype.extractDomain = function(url) {
    if (!url) return '';
    if (url.startsWith('magnet:')) return 'Torrent Magnet';
    try {
      const parsed = new URL(url);
      return parsed.hostname.replace(/^www\./, '');
    } catch {
      return 'Link Direto';
    }
  }

GameLinkerApp.prototype.extractFileName = function(url, title) {
    try {
      const cleanUrl = url.split('?')[0];
      const part = cleanUrl.split('/').pop();
      if (part && part.length > 3 && part.includes('.')) return decodeURIComponent(part);
    } catch {}
    const safeTitle = (title || 'game_download').replace(/[^a-zA-Z0-9_\-]/g, '_');
    return `${safeTitle}.zip`;
  }

GameLinkerApp.prototype.extractInfoHash = function(uri) {
    if (!uri) return '';
    const match = uri.match(/urn:btih:([a-fA-F0-9]{32,40})/i);
    return match ? match[1].toUpperCase() : '';
  }

GameLinkerApp.prototype.extractVersion = function(title) {
    if (!title) return '';
    const m = title.match(/\bv?(\d+(\.\d+)+)\b/i);
    return m ? m[0] : '';
  }

GameLinkerApp.prototype.extractForumUrl = function(html) {
    if (!html) return null;
    const match = html.match(/href=["']([^"']+)["']/i);
    return match ? match[1] : null;
  }

GameLinkerApp.prototype.extractTags = function(title) {
    const tags = [];
    if (!title) return tags;
    const bracketMatches = String(title).match(/\[(.*?)\]/g);
    if (bracketMatches) {
      bracketMatches.forEach(b => {
        const clean = b.replace(/[\[\]]/g, '').trim();
        clean.split(/[\/,]/).forEach(t => {
          const val = t.trim();
          if (val && val.length <= 15) tags.push(val);
        });
      });
    }
    return tags.slice(0, 6);
  }

GameLinkerApp.prototype.copyToClipboard = async function(text, successMessage) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      this.showToast(successMessage || 'Copiado para a área de transferência!', 'success');
    } catch (err) {
      this.showToast('Erro ao copiar', 'error');
    }
  }

GameLinkerApp.prototype.downloadTextFile = function(content, fileName) {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
