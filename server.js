const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec, execFile } = require('child_process');
const crypto = require('crypto');
const zlib = require('zlib');
const pkgUnpacker = require('./scripts/pkg-unpacker');

let WebTorrent = null;
let torrentClient = null;
const activeTorrentTasks = new Map();
const activeTorrentInstances = new Map();
const cancelledTorrentKeys = new Set();
const activeDirectDownloads = new Map();
const activePkgTasks = new Map();

function serializeDirectTask(task) {
  return {
    id: task.id,
    game_id: task.game_id || '',
    title: task.title,
    platform: task.platform || 'pc',
    url: task.url,
    file_name: task.fileName,
    destination_path: task.destDir,
    file_path: task.filePath,
    downloaded_bytes: Number(task.downloaded_bytes) || 0,
    total_bytes: Number(task.total_bytes) || 0,
    progress_percent: Number.isFinite(task.progress_percent) ? task.progress_percent : 0,
    speed_bytes_per_sec: Number(task.speed_bytes_per_sec) || 0,
    time_remaining: Number(task.time_remaining) || 0,
    status: task.status || 'downloading',
    error_message: task.error_message || null,
    cover_url: task.cover_url || '',
    banner_url: task.banner_url || ''
  };
}

const DIRECT_DOWNLOAD_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 AZMEUS/1.0';

function directDownloadHeaders(extra) {
  return Object.assign({
    'User-Agent': DIRECT_DOWNLOAD_UA,
    'Accept': '*/*',
    'Accept-Encoding': 'identity'
  }, extra || {});
}

function sanitizeDirectFileName(name, fallback) {
  let clean = String(name || '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, '_')
    .replace(/^\.+/, '')
    .trim();
  if (clean.length > 180) {
    const dot = clean.lastIndexOf('.');
    const ext = (dot > 0 && clean.length - dot <= 12) ? clean.slice(dot) : '';
    clean = clean.slice(0, 180 - ext.length) + ext;
  }
  if (!clean || clean.length < 3) return fallback;
  return clean;
}

function parseContentRangeHeader(value) {
  if (!value) return null;
  const match = /bytes\s+(\d+)-(\d+)\/(\d+|\*)/i.exec(value);
  if (!match) return null;
  return {
    start: parseInt(match[1], 10),
    end: parseInt(match[2], 10),
    total: match[3] === '*' ? 0 : parseInt(match[3], 10)
  };
}

function updateDirectProgress(task, force = false) {
  const now = Date.now();
  if (!task.lastProgressAt) {
    task.lastProgressAt = now;
    task.lastProgressBytes = task.downloaded_bytes || 0;
  }
  const elapsed = now - task.lastProgressAt;
  if (!force && elapsed < 250) return;

  if (elapsed > 0) {
    const diff = Math.max(0, (task.downloaded_bytes || 0) - (task.lastProgressBytes || 0));
    task.speed_bytes_per_sec = Math.round((diff / elapsed) * 1000);
    task.lastProgressBytes = task.downloaded_bytes || 0;
    task.lastProgressAt = now;
  }

  if (task.total_bytes > 0) {
    const percent = (task.downloaded_bytes / task.total_bytes) * 100;
    task.progress_percent = Math.min(100, Math.round(percent * 100) / 100);
    const remaining = Math.max(0, task.total_bytes - task.downloaded_bytes);
    task.time_remaining = task.speed_bytes_per_sec > 0 ? Math.round((remaining / task.speed_bytes_per_sec) * 1000) : 0;
  } else {
    // Tamanho desconhecido (chunked/sem Content-Length): o UI mostra uma barra indeterminada.
    task.progress_percent = 0;
    task.time_remaining = 0;
  }
}

// Alguns servidores não enviam Content-Length no GET. Um HEAD permite descobrir o tamanho total
// e apresentar progresso real em vez de saltar de 0% para 100% no fim.
function probeRemoteTotalSize(task) {
  if (!task || task.total_bytes > 0) return;

  const follow = (targetUrl, depth) => {
    if (depth > 5 || task.total_bytes > 0 || task.status === 'cancelled' || task.status === 'paused') return;
    let parsed;
    try { parsed = new URL(targetUrl); } catch { return; }
    const lib = parsed.protocol === 'https:' ? https : http;
    let headReq;
    try {
      headReq = lib.request(targetUrl, { method: 'HEAD', headers: directDownloadHeaders(), timeout: 15000 }, (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          let redirectUrl = res.headers.location;
          if (!/^https?:\/\//i.test(redirectUrl)) redirectUrl = new URL(redirectUrl, targetUrl).toString();
          res.resume();
          return follow(redirectUrl, depth + 1);
        }
        const total = parseInt(res.headers['content-length'] || '0', 10);
        res.resume();
        if (total > 0 && task.total_bytes === 0 && task.status !== 'cancelled') {
          task.total_bytes = total;
          updateDirectProgress(task, true);
        }
      });
    } catch {
      return;
    }
    headReq.on('error', () => {});
    headReq.on('timeout', () => { try { headReq.destroy(); } catch {} });
    headReq.end();
  };

  follow(task.url, 0);
}

function startDirectDownloadServer(task, options = {}) {
  const isResume = Boolean(options.resume);

  if (task.writeStream) {
    try { task.writeStream.destroy(); } catch {}
    task.writeStream = null;
  }

  task.partPath = task.filePath + '.part';
  task.status = 'downloading';
  task.error_message = null;
  task.speed_bytes_per_sec = 0;
  task.time_remaining = 0;
  task.retryCount = 0;
  task.lastProgressAt = 0;
  task.lastProgressBytes = 0;
  task.reqEpoch = task.reqEpoch || 0;

  let resumeFrom = 0;
  if (isResume) {
    try { resumeFrom = fs.existsSync(task.partPath) ? fs.statSync(task.partPath).size : 0; } catch { resumeFrom = 0; }
  } else {
    task.fileNameLocked = false;
    try { if (fs.existsSync(task.partPath)) fs.unlinkSync(task.partPath); } catch {}
  }
  task.downloaded_bytes = resumeFrom;
  updateDirectProgress(task, true);

  if (!(task.total_bytes > 0)) probeRemoteTotalSize(task);

  const failTask = (message) => {
    if (task.status === 'cancelled' || task.status === 'paused') return;
    task.status = 'error';
    task.error_message = message;
    task.speed_bytes_per_sec = 0;
    task.time_remaining = 0;
    const ws = task.writeStream;
    task.writeStream = null;
    if (ws) { try { ws.destroy(); } catch {} }
    console.warn(`[DirectDownload Erro] "${task.title}": ${message}`);
  };

  const commitCompletedFile = () => {
    let actual = 0;
    try {
      actual = fs.statSync(task.partPath).size;
    } catch (err) {
      failTask('Ficheiro temporário de download não encontrado: ' + err.message);
      return;
    }

    // Nunca declarar 100% com uma transferência truncada.
    if (task.total_bytes > 0 && actual < task.total_bytes) {
      task.downloaded_bytes = actual;
      retryOrFail(`Transferência incompleta (${actual} de ${task.total_bytes} bytes)`);
      return;
    }

    task.downloaded_bytes = actual;
    try {
      if (fs.existsSync(task.filePath)) fs.unlinkSync(task.filePath);
      fs.renameSync(task.partPath, task.filePath);
    } catch (err) {
      failTask('Falha ao finalizar o ficheiro: ' + err.message);
      return;
    }

    task.reqEpoch += 1;
    task.status = 'completed';
    task.progress_percent = 100;
    task.speed_bytes_per_sec = 0;
    task.time_remaining = 0;
    if (!(task.total_bytes > 0)) task.total_bytes = actual;
    console.log(`[DirectDownload Concluído] "${task.title}": ${task.filePath} (${actual} bytes)`);
  };

  const executeRequest = (targetUrl, redirectCount = 0, rangeStart = 0) => {
    if (redirectCount > 8) {
      failTask('Muitos redirecionamentos (limite de 8 excedido)');
      return;
    }
    if (task.status === 'cancelled') return;

    let currentUrlObj;
    try {
      currentUrlObj = new URL(targetUrl);
    } catch {
      failTask('URL inválida: ' + targetUrl);
      return;
    }

    const lib = currentUrlObj.protocol === 'https:' ? https : http;
    const myEpoch = ++task.reqEpoch;
    let settleAttempt = null;

    let req;
    try {
      req = lib.get(targetUrl, {
        headers: directDownloadHeaders(rangeStart > 0 ? { 'Range': `bytes=${rangeStart}-` } : null)
      }, (res) => {
        if (task.reqEpoch !== myEpoch || task.status === 'cancelled' || task.status === 'paused') {
          res.resume();
          return;
        }

        // Redirecionamentos HTTP (mantém o Range, se existir)
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          let redirectUrl = res.headers.location;
          if (!/^https?:\/\//i.test(redirectUrl)) {
            redirectUrl = new URL(redirectUrl, targetUrl).toString();
          }
          res.resume();
          executeRequest(redirectUrl, redirectCount + 1, rangeStart);
          return;
        }

        if (res.statusCode === 416) {
          res.resume();
          if (task.total_bytes > 0 && rangeStart >= task.total_bytes) {
            finalizeAttempt(myEpoch);
          } else {
            failTask(`Falha HTTP 416 (intervalo inválido para retoma em ${rangeStart} bytes)`);
          }
          return;
        }

        if (res.statusCode < 200 || res.statusCode >= 300) {
          res.resume();
          if (res.statusCode === 404 || res.statusCode === 410) {
            failTask(`Ficheiro não encontrado na fonte (HTTP ${res.statusCode})`);
          } else {
            failTask(`Falha HTTP ${res.statusCode}: ${res.statusMessage || ''}`);
          }
          return;
        }

        const contentRange = parseContentRangeHeader(res.headers['content-range']);
        let append = rangeStart > 0 && res.statusCode === 206;

        // O servidor ignorou o Range e devolveu o ficheiro completo: recomeçar do zero.
        if (rangeStart > 0 && res.statusCode !== 206) {
          append = false;
          try { if (fs.existsSync(task.partPath)) fs.unlinkSync(task.partPath); } catch {}
        }
        if (append && contentRange && contentRange.start !== rangeStart) {
          append = false;
          try { if (fs.existsSync(task.partPath)) fs.unlinkSync(task.partPath); } catch {}
        }
        if (contentRange && contentRange.total > 0) {
          task.total_bytes = contentRange.total;
        }

        if (append) {
          task.downloaded_bytes = rangeStart;
        } else {
          task.downloaded_bytes = 0;
          if (!contentRange) {
            const totalLen = parseInt(res.headers['content-length'] || '0', 10);
            if (totalLen > 0) task.total_bytes = totalLen;
          }
        }
        if (!(task.total_bytes > 0)) probeRemoteTotalSize(task);
        updateDirectProgress(task, true);

        // Nome real do ficheiro via Content-Disposition (só antes de começar a escrever)
        if (!task.fileNameLocked) {
          const disposition = res.headers['content-disposition'];
          if (disposition && /filename/i.test(disposition)) {
            const match = disposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i);
            if (match && match[1]) {
              try {
                const extracted = sanitizeDirectFileName(decodeURIComponent(match[1].trim()), task.fileName);
                if (extracted && extracted !== task.fileName) {
                  task.fileName = extracted;
                  task.filePath = path.join(task.destDir, extracted);
                  task.partPath = task.filePath + '.part';
                  append = false;
                  task.downloaded_bytes = 0;
                  try { if (fs.existsSync(task.partPath)) fs.unlinkSync(task.partPath); } catch {}
                }
              } catch {}
            }
          }
          task.fileNameLocked = true;
        }

        try {
          fs.mkdirSync(task.destDir, { recursive: true });
        } catch (err) {
          res.resume();
          failTask('Erro ao criar diretório de destino: ' + err.message);
          return;
        }

        let writeStream;
        try {
          writeStream = fs.createWriteStream(task.partPath, { flags: append ? 'a' : 'w' });
        } catch (err) {
          res.resume();
          failTask('Erro ao abrir ficheiro para escrita: ' + err.message);
          return;
        }

        task.writeStream = writeStream;
        task.httpResponse = res;
        task.req = req;
        task.lastProgressAt = 0;
        task.lastProgressBytes = task.downloaded_bytes;

        let settled = false;
        settleAttempt = (fn) => {
          if (settled) return;
          settled = true;
          fn();
        };

        writeStream.on('error', (err) => {
          if (task.reqEpoch !== myEpoch) return;
          settleAttempt(() => failTask('Erro ao gravar no disco: ' + err.message));
        });

        res.on('data', (chunk) => {
          if (settled || task.reqEpoch !== myEpoch || task.status === 'cancelled') return;
          const ws = task.writeStream;
          if (!ws) return;
          task.downloaded_bytes += chunk.length;
          const canContinue = ws.write(chunk);
          updateDirectProgress(task);

          const cfgLimitKBps = Number(loadConfig().maxDownloadKBps) || 0;
          let throttled = false;
          if (cfgLimitKBps > 0 && typeof res.pause === 'function') {
            const nowMs = Date.now();
            if (!task._dlWindowStart || nowMs - task._dlWindowStart >= 250) {
              task._dlWindowStart = nowMs;
              task._dlWindowBytes = 0;
            }
            task._dlWindowBytes = (task._dlWindowBytes || 0) + chunk.length;
            const quarterLimit = (cfgLimitKBps * 1024) / 4;
            if (task._dlWindowBytes >= quarterLimit) {
              throttled = true;
              const waitMs = Math.max(20, 250 - (nowMs - task._dlWindowStart));
              res.pause();
              setTimeout(() => {
                if (!settled && task.reqEpoch === myEpoch && task.status === 'downloading' && !res.destroyed) {
                  task._dlWindowStart = Date.now();
                  task._dlWindowBytes = 0;
                  res.resume();
                }
              }, waitMs);
            }
          }

          if (!throttled && !canContinue && typeof res.pause === 'function') {
            res.pause();
            ws.once('drain', () => {
              if (!settled && task.reqEpoch === myEpoch && task.status === 'downloading' && !res.destroyed) {
                res.resume();
              }
            });
          }
        });

        res.on('end', () => {
          if (task.status === 'paused' || task.status === 'cancelled') return;
          settleAttempt(() => finalizeAttempt(myEpoch));
        });

        res.on('aborted', () => {
          if (task.status === 'paused' || task.status === 'cancelled') return;
          settleAttempt(() => retryOrFail('Ligação interrompida antes do fim da transferência'));
        });

        res.on('error', (err) => {
          if (task.status === 'paused' || task.status === 'cancelled') return;
          settleAttempt(() => retryOrFail('Erro na transferência: ' + (err.message || err)));
        });

        res.on('close', () => {
          if (task.status === 'paused' || task.status === 'cancelled' || res.complete) return;
          settleAttempt(() => retryOrFail('Ligação fechada antes do fim da transferência'));
        });
      });
    } catch (err) {
      failTask('Falha ao iniciar pedido: ' + err.message);
      return;
    }

    task.req = req;

    req.on('error', (err) => {
      if (task.reqEpoch !== myEpoch || task.status === 'cancelled' || task.status === 'paused') return;
      if (settleAttempt) {
        settleAttempt(() => retryOrFail('Falha na ligação: ' + (err.message || err)));
      } else {
        failTask('Falha na ligação: ' + (err.message || err));
      }
    });

    req.setTimeout(60000, () => {
      try { req.destroy(new Error('Sem dados recebidos durante 60 segundos')); } catch {}
    });
  };

  const retryOrFail = (reason) => {
    if (task.status === 'cancelled' || task.status === 'paused') return;

    const ws = task.writeStream;
    task.writeStream = null;

    let proceeded = false;
    const proceed = () => {
      if (proceeded || task.status === 'cancelled' || task.status === 'paused') return;
      proceeded = true;

      let size = 0;
      try { size = fs.existsSync(task.partPath) ? fs.statSync(task.partPath).size : 0; } catch {}

      // Todos os bytes esperados já estão no disco: a ligação caiu só depois do último byte.
      if (task.total_bytes > 0 && size >= task.total_bytes) {
        commitCompletedFile();
        return;
      }

      const exhausted = (task.retryCount || 0) >= 3;

      if (!exhausted && size > 0 && (task.total_bytes <= 0 || size < task.total_bytes)) {
        task.retryCount = (task.retryCount || 0) + 1;
        task.downloaded_bytes = size;
        task.speed_bytes_per_sec = 0;
        updateDirectProgress(task, true);
        console.warn(`[DirectDownload] Retomando "${task.title}" a partir de ${size} bytes (tentativa ${task.retryCount}/3): ${reason}`);
        setTimeout(() => {
          if (task.status === 'downloading' && !task.writeStream) {
            executeRequest(task.url, 0, size);
          }
        }, 800);
        return;
      }

      failTask(reason || 'Transferência interrompida');
    };

    if (ws && !ws.writableEnded && !ws.destroyed) {
      try { ws.end(proceed); } catch { proceed(); }
    } else {
      proceed();
    }
  };

  const finalizeAttempt = (myEpoch) => {
    if (task.reqEpoch !== myEpoch || task.status !== 'downloading') return;

    const ws = task.writeStream;
    task.writeStream = null;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (task.status !== 'downloading') return;
      commitCompletedFile();
    };

    if (ws && !ws.writableEnded && !ws.destroyed) {
      try { ws.end(finish); } catch { finish(); }
    } else {
      finish();
    }
  };

  executeRequest(task.url, 0, resumeFrom);
}


function applyTorrentThrottle(cfg = null) {
  if (!torrentClient) return;
  const conf = cfg || loadConfig();
  const dlKBps = Number(conf.maxDownloadKBps) || 0;
  const ulKBps = Number(conf.maxUploadKBps) || 0;
  try {
    if (typeof torrentClient.throttleDownload === 'function') {
      torrentClient.throttleDownload(dlKBps > 0 ? dlKBps * 1024 : -1);
    }
    if (typeof torrentClient.throttleUpload === 'function') {
      torrentClient.throttleUpload(ulKBps > 0 ? ulKBps * 1024 : -1);
    }
  } catch (e) {
    console.warn('[WebTorrent Throttle Warning]', e.message);
  }
}

async function getTorrentClient() {
  if (!WebTorrent) {
    try {
      const mod = await import('webtorrent');
      WebTorrent = mod.default || mod;
    } catch (e) {
      console.warn('[WebTorrent Load Warning]', e.message);
      return null;
    }
  }
  if (!torrentClient && WebTorrent) {
    try {
      torrentClient = new WebTorrent({ maxConns: 55 });
      torrentClient.on('error', err => console.warn('[WebTorrent Client Error]', err.message));
      applyTorrentThrottle();
    } catch (e) {
      console.warn('[WebTorrent Init Error]', e.message);
    }
  }
  return torrentClient;
}

const PORT = process.env.PORT || 3000;
const SOURCES_DIR = path.join(__dirname, 'sources_data');
const SOURCES_FILE = path.join(__dirname, 'sources.json');
const COMBINED_FILE = path.join(__dirname, 'rt_ps.json');
const COVERS_CACHE_FILE = path.join(__dirname, 'covers_cache.json');
const HEROES_CACHE_FILE = path.join(__dirname, 'heroes_cache.json');
const ICONS_CACHE_FILE = path.join(__dirname, 'icons_cache.json');
const LOGOS_CACHE_FILE = path.join(__dirname, 'logos_cache.json');
const CONFIG_FILE = path.join(__dirname, 'config.json');
const DOWNLOADS_DIR = path.join(__dirname, 'downloads');

if (!fs.existsSync(SOURCES_DIR)) fs.mkdirSync(SOURCES_DIR, { recursive: true });
if (!fs.existsSync(DOWNLOADS_DIR)) fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });

let coversCache = {};
function getCoversCache() {
  if (fs.existsSync(COVERS_CACHE_FILE)) {
    try { coversCache = JSON.parse(fs.readFileSync(COVERS_CACHE_FILE, 'utf8')); } catch { coversCache = {}; }
  }
  return coversCache;
}
getCoversCache();

const _cacheFlushTimers = new Map();
function scheduleCacheWrite(key, filePath, dataObj, delayMs = 700) {
  if (_cacheFlushTimers.has(key)) clearTimeout(_cacheFlushTimers.get(key));
  const timer = setTimeout(() => {
    _cacheFlushTimers.delete(key);
    fs.promises.writeFile(filePath, JSON.stringify(dataObj, null, 2), 'utf8').catch(e => {
      console.error(`[Cache Save Error:${key}]`, e.message);
    });
  }, delayMs);
  if (typeof timer.unref === 'function') timer.unref();
  _cacheFlushTimers.set(key, timer);
}

function saveCoversCache(immediate = false) {
  if (immediate) {
    if (_cacheFlushTimers.has('covers')) { clearTimeout(_cacheFlushTimers.get('covers')); _cacheFlushTimers.delete('covers'); }
    try { fs.writeFileSync(COVERS_CACHE_FILE, JSON.stringify(coversCache, null, 2), 'utf8'); } catch (e) {
      console.error('[Cache Save Error]', e.message);
    }
    return;
  }
  scheduleCacheWrite('covers', COVERS_CACHE_FILE, coversCache);
}

let heroesCache = {};
function getHeroesCache() {
  if (fs.existsSync(HEROES_CACHE_FILE)) {
    try { heroesCache = JSON.parse(fs.readFileSync(HEROES_CACHE_FILE, 'utf8')); } catch { heroesCache = {}; }
  }
  return heroesCache;
}
getHeroesCache();

function saveHeroesCache(immediate = false) {
  if (immediate) {
    if (_cacheFlushTimers.has('heroes')) { clearTimeout(_cacheFlushTimers.get('heroes')); _cacheFlushTimers.delete('heroes'); }
    try { fs.writeFileSync(HEROES_CACHE_FILE, JSON.stringify(heroesCache, null, 2), 'utf8'); } catch (e) {
      console.error('[Heroes Cache Save Error]', e.message);
    }
    return;
  }
  scheduleCacheWrite('heroes', HEROES_CACHE_FILE, heroesCache);
}

let iconsCache = {};
if (fs.existsSync(ICONS_CACHE_FILE)) {
  try { iconsCache = JSON.parse(fs.readFileSync(ICONS_CACHE_FILE, 'utf8')); } catch { iconsCache = {}; }
}
function saveIconsCache() {
  scheduleCacheWrite('icons', ICONS_CACHE_FILE, iconsCache);
}

let logosCache = {};
function getLogosCache() {
  if (fs.existsSync(LOGOS_CACHE_FILE)) {
    try { logosCache = JSON.parse(fs.readFileSync(LOGOS_CACHE_FILE, 'utf8')); } catch { logosCache = {}; }
  }
  return logosCache;
}
getLogosCache();

function saveLogosCache(immediate = false) {
  if (immediate) {
    if (_cacheFlushTimers.has('logos')) { clearTimeout(_cacheFlushTimers.get('logos')); _cacheFlushTimers.delete('logos'); }
    try { fs.writeFileSync(LOGOS_CACHE_FILE, JSON.stringify(logosCache, null, 2), 'utf8'); } catch (e) {
      console.error('[Logos Cache Save Error]', e.message);
    }
    return;
  }
  scheduleCacheWrite('logos', LOGOS_CACHE_FILE, logosCache);
}

// ============================================================================
// SISTEMA DE CONTAS, PERFIS & CONQUISTAS (Agente 4)
// ============================================================================
const PROFILES_FILE = path.join(__dirname, 'profiles.json');
const ACCOUNTS_FILE = path.join(__dirname, 'accounts.json');
const CLOUD_CONFIG_FILE = path.join(__dirname, 'cloud_config.json');
const CLOUD_ACCOUNTS_FILE = path.join(__dirname, 'cloud_accounts.json');
const SAVE_MAPPINGS_FILE = path.join(__dirname, 'save_mappings.json');
const PENDING_CLOUD_SYNC_FILE = path.join(__dirname, 'pending_cloud_sync.json');
const GAME_ACHIEVEMENTS_FILE = path.join(__dirname, 'game_achievements.json');
const SAVES_DIR = path.join(__dirname, 'backups', 'saves');
if (!fs.existsSync(SAVES_DIR)) fs.mkdirSync(SAVES_DIR, { recursive: true });

function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(String(password), String(salt), 1000, 64, 'sha512').toString('hex');
}

function getAccountsData() {
  if (fs.existsSync(ACCOUNTS_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8'));
      if (parsed && Array.isArray(parsed.accounts) && parsed.activeAccountId) return parsed;
    } catch {}
  }
  const defaultSalt = crypto.randomBytes(16).toString('hex');
  const defaultData = {
    activeAccountId: 'acc_default',
    accounts: [
      {
        id: 'acc_default',
        username: 'Jogador Principal',
        email: 'jogador@azmeus.local',
        passwordSalt: defaultSalt,
        passwordHash: hashPassword('azmeus123', defaultSalt),
        avatar: 'icons/icon.png',
        profileId: 'prof_default',
        createdAt: new Date().toISOString()
      }
    ]
  };
  try { fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(defaultData, null, 2), 'utf8'); } catch {}
  return defaultData;
}

function saveAccountsData(data) {
  try {
    fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('[Accounts Save Error]', err.message);
  }
}

function getCloudConfig() {
  if (fs.existsSync(CLOUD_CONFIG_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(CLOUD_CONFIG_FILE, 'utf8'));
      if (parsed && typeof parsed.connected === 'boolean') return parsed;
    } catch {}
  }
  const defaultCfg = {
    enabled: true,
    connected: false,
    email: null,
    syncFolder: 'Google Drive/AZMEUS_SAVES',
    lastSync: null,
    quota: { used: '18.4 MB', total: '15.0 GB' }
  };
  try { fs.writeFileSync(CLOUD_CONFIG_FILE, JSON.stringify(defaultCfg, null, 2), 'utf8'); } catch {}
  return defaultCfg;
}

function saveCloudConfig(data) {
  try {
    fs.writeFileSync(CLOUD_CONFIG_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('[Cloud Config Save Error]', err.message);
  }
}

function getLibraryInstallations() {
  const libFile = path.join(__dirname, 'library_installations.json');
  try {
    if (fs.existsSync(libFile)) {
      return JSON.parse(fs.readFileSync(libFile, 'utf8')) || [];
    }
  } catch {}
  return [];
}

function getGameAchievementsData() {
  if (fs.existsSync(GAME_ACHIEVEMENTS_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(GAME_ACHIEVEMENTS_FILE, 'utf8'));
      if (parsed && parsed.games) return parsed;
    } catch {}
  }
  return { games: {} };
}

// ----------------------------------------------------------------------------
// Real In-Game Achievements & Steam Emulators Engine (Hydra/Goldberg/RUNE/OnlineFix)
// ----------------------------------------------------------------------------
const ACHIEVEMENTS_CACHE_DIR = path.join(__dirname, 'achievements_cache');
const STEAM_APPIDS_CACHE_FILE = path.join(__dirname, 'steam_appids_cache.json');
if (!fs.existsSync(ACHIEVEMENTS_CACHE_DIR)) {
  try { fs.mkdirSync(ACHIEVEMENTS_CACHE_DIR, { recursive: true }); } catch {}
}

function getSteamAppIdsCache() {
  if (fs.existsSync(STEAM_APPIDS_CACHE_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(STEAM_APPIDS_CACHE_FILE, 'utf8')) || {};
    } catch {}
  }
  return {};
}

function saveSteamAppIdsCache(cache) {
  try {
    fs.writeFileSync(STEAM_APPIDS_CACHE_FILE, JSON.stringify(cache, null, 2), 'utf8');
  } catch (err) {
    console.error('[Steam AppIDs Cache Save Error]', err.message);
  }
}

async function resolveSteamAppId(title, executablePath, workingDir) {
  // 1. Verificar diretórios locais de jogo para steam_appid.txt ou ficheiros ini
  const candidateDirs = [];
  if (workingDir) candidateDirs.push(workingDir);
  if (executablePath) {
    try {
      const dir = fs.existsSync(executablePath) && fs.statSync(executablePath).isDirectory() 
        ? executablePath 
        : path.dirname(executablePath);
      candidateDirs.push(dir);
      candidateDirs.push(path.dirname(dir));
    } catch {}
  }

  for (const dir of candidateDirs) {
    if (!dir || !fs.existsSync(dir)) continue;
    const directTxt = path.join(dir, 'steam_appid.txt');
    if (fs.existsSync(directTxt)) {
      try {
        const id = fs.readFileSync(directTxt, 'utf8').trim();
        if (/^\d+$/.test(id)) return id;
      } catch {}
    }
    const settingsTxt1 = path.join(dir, 'steam_settings', 'steam_appid.txt');
    if (fs.existsSync(settingsTxt1)) {
      try {
        const id = fs.readFileSync(settingsTxt1, 'utf8').trim();
        if (/^\d+$/.test(id)) return id;
      } catch {}
    }
    const settingsTxt2 = path.join(dir, 'steam_settings', 'settings', 'app_id.txt');
    if (fs.existsSync(settingsTxt2)) {
      try {
        const id = fs.readFileSync(settingsTxt2, 'utf8').trim();
        if (/^\d+$/.test(id)) return id;
      } catch {}
    }

    // Verificar se há steam_api.ini ou steam_emu.ini
    const iniFiles = ['steam_api.ini', 'steam_emu.ini', 'flt.ini', 'hlm.ini', 'SmartSteamEmu.ini'];
    for (const iniName of iniFiles) {
      const p = path.join(dir, iniName);
      if (fs.existsSync(p)) {
        try {
          const raw = fs.readFileSync(p, 'utf8');
          const m = raw.match(/AppId\s*=\s*(\d+)/i) || raw.match(/SteamAppId\s*=\s*(\d+)/i);
          if (m && m[1]) return m[1];
        } catch {}
      }
    }
  }

  // 2. Verificar cache de AppIDs por título limpo
  const cleanTitle = cleanTitleForSearch(title || '') || (title || '')
    .toLowerCase()
    .replace(/[:\-_—–\.\,\'\"\\\/\|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const cacheKey = cleanTitle.toLowerCase();
  if (!cacheKey) return null;

  const cache = getSteamAppIdsCache();
  if (cache[cacheKey]) return cache[cacheKey];

  // 3. Pesquisa inteligente na Store da Steam (com score e variantes & / and)
  try {
    const appId = await searchSteamStoreAppId(cleanTitle);
    if (appId) {
      cache[cacheKey] = String(appId);
      saveSteamAppIdsCache(cache);
      return String(appId);
    }
  } catch (err) {}

  return null;
}

async function fetchSteamAchievementsSchema(appId, gameDir, options = {}) {
  if (!appId) return [];
  const cacheFile = path.join(ACHIEVEMENTS_CACHE_DIR, `${appId}.json`);

  // Cache local
  if (fs.existsSync(cacheFile)) {
    try {
      const cached = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      if (Array.isArray(cached) && cached.length > 0) return cached;
    } catch {}
  }

  // Verificar ficheiro local steam_settings/achievements.json
  if (gameDir) {
    const localSettingsJson = path.join(gameDir, 'steam_settings', 'achievements.json');
    if (fs.existsSync(localSettingsJson)) {
      try {
        const localData = JSON.parse(fs.readFileSync(localSettingsJson, 'utf8'));
        if (Array.isArray(localData) && localData.length > 0) {
          const formatted = localData.map(a => ({
            name: a.name || a.id,
            displayName: a.displayName || a.name || a.title || 'Conquista',
            description: a.description || a.desc || '',
            icon: a.icon ? (a.icon.startsWith('http') ? a.icon : `https://shared.steamstatic.com/community_assets/images/apps/${appId}/${a.icon}`) : `https://shared.steamstatic.com/community_assets/images/apps/${appId}/${a.name}.jpg`,
            icongray: a.icongray ? (a.icongray.startsWith('http') ? a.icongray : `https://shared.steamstatic.com/community_assets/images/apps/${appId}/${a.icongray}`) : null,
            points: a.points || 50,
            globalUnlockPercentage: null,
            hidden: a.hidden === '1' || a.hidden === 1 || a.hidden === true
          }));
          try { fs.writeFileSync(cacheFile, JSON.stringify(formatted, null, 2), 'utf8'); } catch {}
          return formatted;
        }
      } catch {}
    }
  }

  if (options.localOnly) return [];

  // Fallback oficial direto da Steam Community (sem depender de API externa)
  try {
    const [pageRes, pctRes] = await Promise.all([
      fetch(`https://steamcommunity.com/achievements/${appId}`, {
        headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en-US,en;q=0.9' }
      }).catch(() => null),
      fetch(`https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid=${appId}`).catch(() => null)
    ]);

    const pctMap = new Map();
    if (pctRes && pctRes.ok) {
      try {
        const pctJson = await pctRes.json();
        for (const row of (pctJson?.achievementpercentages?.achievements || [])) {
          if (row?.name) pctMap.set(String(row.name).toLowerCase(), Math.round(Number(row.percent) * 10) / 10);
        }
      } catch {}
    }

    if (pageRes && pageRes.ok) {
      const html = await pageRes.text();
      let jsonStr = null;
      let escaped = true;
      let grpIdx = html.indexOf('\\"groups\\":[{');
      let startIdx = grpIdx !== -1 ? html.lastIndexOf('{\\"appid\\":', grpIdx) : -1;
      if (startIdx === -1) {
        grpIdx = html.indexOf('"groups":[{');
        startIdx = grpIdx !== -1 ? html.lastIndexOf('{"appid":', grpIdx) : -1;
        escaped = false;
      }
      if (startIdx !== -1) {
        const rawSlice = html.slice(startIdx, startIdx + 250000);
        const unesc = escaped ? rawSlice.replace(/\\"/g, '"').replace(/\\\\/g, '\\') : rawSlice;
        // Balanced brace extraction
        let depth = 0;
        let inStr = false;
        let esc = false;
        let endPos = -1;
        for (let i = 0; i < unesc.length; i++) {
          const ch = unesc[i];
          if (esc) { esc = false; continue; }
          if (ch === '\\') { esc = true; continue; }
          if (ch === '"') { inStr = !inStr; continue; }
          if (!inStr) {
            if (ch === '{') depth++;
            else if (ch === '}') {
              depth--;
              if (depth === 0) { endPos = i + 1; break; }
            }
          }
        }
        if (endPos > 0) jsonStr = unesc.slice(0, endPos);
      }

      if (jsonStr) {
        const parsed = JSON.parse(jsonStr);
        const flat = [];
        for (const grp of (parsed.groups || [])) {
          for (const a of (grp.achievements || [])) {
            const apiName = a.api_name || a.name;
            if (!apiName) continue;
            const pct = pctMap.get(String(apiName).toLowerCase()) ?? null;
            flat.push({
              name: apiName,
              displayName: a.name || apiName,
              description: a.description || '',
              icon: a.icon_achieved ? `https://shared.steamstatic.com/community_assets/images/apps/${appId}/${a.icon_achieved}` : `https://shared.steamstatic.com/community_assets/images/apps/${appId}/${apiName}.jpg`,
              icongray: a.icon_unachieved ? `https://shared.steamstatic.com/community_assets/images/apps/${appId}/${a.icon_unachieved}` : null,
              points: 50,
              globalUnlockPercentage: pct,
              hidden: !!a.hidden
            });
          }
        }
        if (flat.length > 0) {
          try { fs.writeFileSync(cacheFile, JSON.stringify(flat, null, 2), 'utf8'); } catch {}
          return flat;
        }
      }
    }
  } catch (err) {
    console.warn(`[Steam Achievements Fallback Error ${appId}]:`, err.message);
  }

  return [];
}

const _achSummaryCache = { data: null, builtAt: 0, enriching: false };
let _savesBytesCache = { bytes: 0, builtAt: 0 };

async function buildAchievementsSummaryPayload({ fast = false } = {}) {
  const discovered = scanAllLocalEmulatorsAchievements();
  const library = getLibraryInstallations();
  const libraryMap = new Map();
  for (const item of library) {
    if (item.title) {
      const clean = item.title.toLowerCase().replace(/[:\-_—–\.\,\'\"\\\/\|]+/g, ' ').replace(/\s+/g, ' ').trim();
      libraryMap.set(clean, item);
    }
  }

  const appIdsCache = getSteamAppIdsCache();
  const appIdToCachedTitle = new Map();
  for (const [titleKey, id] of Object.entries(appIdsCache)) {
    if (id && !appIdToCachedTitle.has(String(id))) {
      appIdToCachedTitle.set(String(id), titleKey.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '));
    }
  }

  const entries = Array.from(discovered.entries());
  const gamesResult = [];
  let grandTotalUnlocked = 0;
  let grandTotalPoints = 0;
  const allAchievementsList = [];
  let cacheMutated = false;

  const processEntry = async ([appId, item]) => {
    const schema = await fetchSteamAchievementsSchema(appId, null, { localOnly: fast });
    let gameTitle = null;
    let coverUrl = `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/header.jpg`;

    for (const [, libGame] of libraryMap.entries()) {
      if (libGame.steam_appid === appId) {
        gameTitle = libGame.title;
        if (libGame.cover_url) coverUrl = libGame.cover_url;
        break;
      }
    }

    if (!gameTitle) {
      gameTitle = appIdToCachedTitle.get(String(appId)) || null;
    }

    if (!gameTitle && !fast) {
      try {
        const details = await new Promise((resolve) => {
          let done = false;
          const finish = (val) => { if (!done) { done = true; resolve(val); } };
          const req = https.get(`https://store.steampowered.com/api/appdetails?appids=${appId}`, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
              try { finish(JSON.parse(data)); } catch (e) { finish(null); }
            });
          });
          req.setTimeout(2500, () => { try { req.destroy(); } catch {} finish(null); });
          req.on('error', () => finish(null));
        });
        if (details && details[appId]?.data?.name) {
          gameTitle = details[appId].data.name;
          const clean = gameTitle.toLowerCase().replace(/[:\-_—–\.\,\'\"\\\/\|]+/g, ' ').replace(/\s+/g, ' ').trim();
          appIdsCache[clean] = appId;
          cacheMutated = true;
        }
      } catch {}
    }

    if (!gameTitle) gameTitle = `Jogo Steam (AppID ${appId})`;

    const gameAchs = [];
    let gameUnlockedCount = 0;
    let gameTotalPoints = 0;

    if (Array.isArray(schema) && schema.length > 0) {
      for (const a of schema) {
        const achKey = (a.name || '').toLowerCase();
        const localUnlock = item.unlockedMap.get(achKey);
        const isUnlocked = !!(localUnlock && localUnlock.achieved);
        const unlockTimestamp = localUnlock?.unlockTime || null;
        let unlockDateStr = null;
        if (unlockTimestamp) {
          try {
            unlockDateStr = new Date(unlockTimestamp * 1000).toLocaleString('pt-PT', {
              day: '2-digit', month: '2-digit', year: 'numeric',
              hour: '2-digit', minute: '2-digit'
            });
          } catch {}
        }

        const points = a.points || 50;
        if (isUnlocked) {
          gameUnlockedCount++;
          gameTotalPoints += points;
        }

        gameAchs.push({
          id: a.name,
          name: a.name,
          appId,
          gameTitle,
          title: a.displayName || a.name || 'Conquista',
          displayName: a.displayName || a.name || 'Conquista',
          description: a.description || '',
          icon: a.icon || `https://shared.steamstatic.com/community_assets/images/apps/${appId}/${a.name}.jpg`,
          icongray: a.icongray || a.icon || null,
          points,
          xp: points,
          globalUnlockPercentage: a.globalUnlockPercentage || null,
          hidden: !!a.hidden,
          unlocked: isUnlocked,
          unlockTime: unlockTimestamp,
          unlockDate: unlockDateStr,
          source: localUnlock?.source || item.source
        });
      }
    } else {
      for (const [k, v] of item.unlockedMap.entries()) {
        gameUnlockedCount++;
        const points = 50;
        gameTotalPoints += points;
        gameAchs.push({
          id: v.name || k,
          name: v.name || k,
          appId,
          gameTitle,
          title: v.name || k,
          displayName: v.name || k,
          description: 'Conquista local registada.',
          icon: `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/header.jpg`,
          icongray: null,
          points,
          xp: points,
          globalUnlockPercentage: null,
          hidden: false,
          unlocked: true,
          unlockTime: v.unlockTime,
          unlockDate: v.unlockTime ? new Date(v.unlockTime * 1000).toLocaleString('pt-PT') : null,
          source: v.source || item.source
        });
      }
    }

    return {
      game: {
        appId,
        title: gameTitle,
        coverUrl,
        totalCount: schema && schema.length > 0 ? schema.length : gameUnlockedCount,
        unlockedCount: gameUnlockedCount,
        completionPercentage: (schema && schema.length > 0) ? Math.round((gameUnlockedCount / schema.length) * 100) : 100,
        totalPoints: gameTotalPoints,
        achievements: gameAchs
      },
      unlockedCount: gameUnlockedCount,
      points: gameTotalPoints
    };
  };

  // Bounded concurrency (4) instead of sequential awaits
  const concurrency = 4;
  for (let i = 0; i < entries.length; i += concurrency) {
    const chunk = entries.slice(i, i + concurrency);
    const results = await Promise.all(chunk.map(processEntry));
    for (const r of results) {
      gamesResult.push(r.game);
      grandTotalUnlocked += r.unlockedCount;
      grandTotalPoints += r.points;
      for (const a of r.game.achievements) {
        if (a.unlocked) allAchievementsList.push(a);
      }
    }
  }

  if (cacheMutated) {
    try { saveSteamAppIdsCache(appIdsCache); } catch {}
  }

  allAchievementsList.sort((a, b) => (b.unlockTime || 0) - (a.unlockTime || 0));

  const appData = process.env.APPDATA || '';
  const publicDocs = 'C:\\Users\\Public\\Documents';
  const emuProviders = [
    {
      id: 'RUNE',
      name: 'RUNE',
      candidates: [path.join(publicDocs, 'Steam', 'RUNE'), path.join(appData, 'Steam', 'RUNE')],
      match: /^rune$/i
    },
    {
      id: 'OnlineFix',
      name: 'OnlineFix',
      candidates: [path.join(publicDocs, 'OnlineFix')],
      match: /^onlinefix$/i
    },
    {
      id: 'GSE',
      name: 'Goldberg / GSE Saves',
      candidates: [path.join(appData, 'GSE Saves'), path.join(appData, 'Goldberg SteamEmu Saves')],
      match: /^(gse|goldberg)$/i
    },
    {
      id: 'CODEX',
      name: 'CODEX / FLT',
      candidates: [path.join(publicDocs, 'Steam', 'CODEX'), path.join(appData, 'Steam', 'CODEX'), path.join(appData, 'FLT')],
      match: /^(codex|flt)$/i
    }
  ];

  const detectedEmulators = emuProviders.map(p => {
    const existingPath = p.candidates.find(c => { try { return fs.existsSync(c); } catch { return false; } });
    const achievementsCount = allAchievementsList.filter(a => p.match.test(String(a.source || ''))).length;
    return {
      id: p.id,
      name: p.name,
      path: existingPath || p.candidates[0],
      exists: !!existingPath,
      achievementsCount,
      detected: !!existingPath || achievementsCount > 0
    };
  });

  return {
    success: true,
    totalUnlocked: grandTotalUnlocked,
    totalGameAchievementsUnlocked: grandTotalUnlocked,
    totalPoints: grandTotalPoints,
    gamesCount: gamesResult.length,
    games: gamesResult,
    achievements: allAchievementsList,
    detectedEmulators
  };
}

function parseIniAchievementsFile(content) {
  const map = new Map();
  const lines = content.split(/\r?\n/);
  let currentSec = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(';') || trimmed.startsWith('#')) continue;
    const secMatch = trimmed.match(/^\[(.*)\]$/);
    if (secMatch) {
      currentSec = secMatch[1].trim();
      continue;
    }
    if (currentSec && currentSec !== 'SteamAchievements') {
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx !== -1) {
        const key = trimmed.slice(0, eqIdx).trim().toLowerCase();
        const val = trimmed.slice(eqIdx + 1).trim();
        const secLower = currentSec.toLowerCase();
        if (!map.has(secLower)) {
          map.set(secLower, { name: currentSec, achieved: false, unlockTime: null });
        }
        const entry = map.get(secLower);
        if (key === 'achieved') {
          if (val === '1' || val.toLowerCase() === 'true' || val === '1.0') entry.achieved = true;
        } else if (key === 'unlocktime' || key === 'timestamp') {
          const t = parseInt(val, 10);
          if (t > 0) entry.unlockTime = t;
        }
      }
    }
  }
  return map;
}

function parseJsonAchievementsFile(content) {
  const map = new Map();
  try {
    const data = JSON.parse(content);
    if (Array.isArray(data)) {
      for (const item of data) {
        const name = item.name || item.id;
        if (!name) continue;
        const achieved = item.achieved === true || item.earned === true || item.unlocked === true || item.achieved === 1;
        const unlockTime = item.unlockTime || item.earned_time || item.timestamp || null;
        map.set(name.toLowerCase(), { name, achieved, unlockTime });
      }
    } else if (data && typeof data === 'object') {
      for (const [name, val] of Object.entries(data)) {
        if (!val || typeof val !== 'object') continue;
        const achieved = val.earned === true || val.achieved === true || val.unlocked === true || val.earned === 1;
        const unlockTime = val.earned_time || val.unlockTime || val.timestamp || null;
        map.set(name.toLowerCase(), { name, achieved, unlockTime });
      }
    }
  } catch {}
  return map;
}

function scanUnlockedAchievementsForApp(appId, gameDir) {
  const unlocked = new Map();
  if (!appId) return unlocked;

  const appData = process.env.APPDATA || '';
  const publicDocs = 'C:\\Users\\Public\\Documents';
  const programData = 'C:\\ProgramData';

  const candidates = [
    // RUNE
    { path: path.join(publicDocs, 'Steam', 'RUNE', appId, 'achievements.ini'), type: 'ini', source: 'RUNE' },
    { path: path.join(appData, 'Steam', 'RUNE', appId, 'achievements.ini'), type: 'ini', source: 'RUNE' },
    // OnlineFix
    { path: path.join(publicDocs, 'OnlineFix', appId, 'Stats', 'Achievements.ini'), type: 'ini', source: 'OnlineFix' },
    { path: path.join(publicDocs, 'OnlineFix', appId, 'Achievements.ini'), type: 'ini', source: 'OnlineFix' },
    // Goldberg & GSE Saves
    { path: path.join(appData, 'Goldberg SteamEmu Saves', appId, 'achievements.json'), type: 'json', source: 'Goldberg' },
    { path: path.join(appData, 'GSE Saves', appId, 'achievements.json'), type: 'json', source: 'GSE' },
    // CODEX
    { path: path.join(publicDocs, 'Steam', 'CODEX', appId, 'achievements.ini'), type: 'ini', source: 'CODEX' },
    { path: path.join(appData, 'Steam', 'CODEX', appId, 'achievements.ini'), type: 'ini', source: 'CODEX' },
    // FLT
    { path: path.join(appData, 'FLT', appId, 'achievements.ini'), type: 'ini', source: 'FLT' },
    { path: path.join(programData, 'Steam', 'RLD!', appId, 'achievements.ini'), type: 'ini', source: 'FLT' }
  ];

  if (gameDir) {
    candidates.push(
      { path: path.join(gameDir, 'steam_settings', 'achievements.json'), type: 'json', source: 'Local steam_settings' },
      { path: path.join(gameDir, 'steam_settings', 'achievements.ini'), type: 'ini', source: 'Local steam_settings' },
      { path: path.join(gameDir, 'achievements.ini'), type: 'ini', source: 'Local Game Dir' },
      { path: path.join(gameDir, 'achievements.json'), type: 'json', source: 'Local Game Dir' }
    );
  }

  for (const c of candidates) {
    if (!fs.existsSync(c.path)) continue;
    try {
      const content = fs.readFileSync(c.path, 'utf8');
      const parsed = c.type === 'ini' ? parseIniAchievementsFile(content) : parseJsonAchievementsFile(content);
      for (const [key, val] of parsed.entries()) {
        if (val.achieved) {
          if (!unlocked.has(key)) {
            unlocked.set(key, { ...val, source: c.source });
          } else {
            const existing = unlocked.get(key);
            if (!existing.unlockTime && val.unlockTime) existing.unlockTime = val.unlockTime;
          }
        }
      }
    } catch {}
  }

  return unlocked;
}

function scanAllLocalEmulatorsAchievements() {
  const result = new Map();
  const appData = process.env.APPDATA || '';
  const publicDocs = 'C:\\Users\\Public\\Documents';

  const roots = [
    { base: path.join(publicDocs, 'Steam', 'RUNE'), type: 'ini', file: 'achievements.ini', source: 'RUNE' },
    { base: path.join(publicDocs, 'Steam', 'CODEX'), type: 'ini', file: 'achievements.ini', source: 'CODEX' },
    { base: path.join(publicDocs, 'OnlineFix'), type: 'onlinefix', file: 'Achievements.ini', source: 'OnlineFix' },
    { base: path.join(appData, 'Goldberg SteamEmu Saves'), type: 'json', file: 'achievements.json', source: 'Goldberg' },
    { base: path.join(appData, 'GSE Saves'), type: 'json', file: 'achievements.json', source: 'GSE' },
    { base: path.join(appData, 'Steam', 'RUNE'), type: 'ini', file: 'achievements.ini', source: 'RUNE' },
    { base: path.join(appData, 'Steam', 'CODEX'), type: 'ini', file: 'achievements.ini', source: 'CODEX' },
    { base: path.join(appData, 'FLT'), type: 'ini', file: 'achievements.ini', source: 'FLT' }
  ];

  for (const r of roots) {
    if (!fs.existsSync(r.base)) continue;
    try {
      const entries = fs.readdirSync(r.base, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const appId = entry.name;
        if (!/^\d+$/.test(appId)) continue;

        let achPath = null;
        let isIni = r.type === 'ini';
        if (r.type === 'onlinefix') {
          const p1 = path.join(r.base, appId, 'Stats', 'Achievements.ini');
          const p2 = path.join(r.base, appId, 'Achievements.ini');
          if (fs.existsSync(p1)) achPath = p1;
          else if (fs.existsSync(p2)) achPath = p2;
          isIni = true;
        } else {
          const p = path.join(r.base, appId, r.file);
          if (fs.existsSync(p)) achPath = p;
        }

        if (achPath) {
          if (!result.has(appId)) {
            result.set(appId, { appId, files: [], unlockedMap: new Map(), source: r.source });
          }
          const item = result.get(appId);
          item.files.push(achPath);
          try {
            const raw = fs.readFileSync(achPath, 'utf8');
            const parsed = isIni ? parseIniAchievementsFile(raw) : parseJsonAchievementsFile(raw);
            for (const [k, v] of parsed.entries()) {
              if (v.achieved) {
                if (!item.unlockedMap.has(k)) item.unlockedMap.set(k, { ...v, source: r.source });
              }
            }
          } catch {}
        }
      }
    } catch {}
  }

  return result;
}

// Armazenamento em memória para deteção de novas conquistas desbloqueadas durante o jogo
let lastKnownUnlockedCache = new Map();

function getProfilesData() {
  if (fs.existsSync(PROFILES_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(PROFILES_FILE, 'utf8'));
      if (parsed && Array.isArray(parsed.profiles) && parsed.activeProfileId) return parsed;
    } catch {}
  }
  const defaultData = {
    activeProfileId: 'prof_default',
    profiles: [
      {
        id: 'prof_default',
        name: 'Jogador Principal',
        avatar: 'gamer-1',
        avatarUrl: null,
        createdAt: new Date().toISOString(),
        level: 1,
        xp: 0,
        totalPlaytimeSeconds: 0,
        gamesPlayedCount: 0,
        favorites: [],
        achievements: []
      }
    ]
  };
  try { fs.writeFileSync(PROFILES_FILE, JSON.stringify(defaultData, null, 2), 'utf8'); } catch {}
  return defaultData;
}

function saveProfilesData(data) {
  try {
    fs.writeFileSync(PROFILES_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('[Profiles Save Error]', err.message);
  }
}

const LAUNCHER_ACHIEVEMENTS = [
  { id: 'first_game', title: 'Primeiro Passo', desc: 'Iniciaste um jogo pela primeira vez no AZMEUS.', icon: '🎮', xp: 50 },
  { id: 'recomp_pioneer', title: 'Pioneiro da Recompilação', desc: 'Instalaste ou executaste um jogo PC Recomp nativo.', icon: '⚡', xp: 100 },
  { id: 'playtime_1h', title: 'Aqueceu os Motores', desc: 'Acumulaste mais de 1 hora de jogo total.', icon: '⏱️', xp: 75 },
  { id: 'playtime_10h', title: 'Maratonista', desc: 'Acumulaste mais de 10 horas de jogo no launcher.', icon: '🏆', xp: 200 },
  { id: 'collector_5', title: 'Colecionador Iniciante', desc: 'Adicionaste 5 ou mais jogos à tua Biblioteca.', icon: '📁', xp: 50 },
  { id: 'collector_25', title: 'Grande Acervo', desc: 'Adicionaste 25 jogos à tua Biblioteca.', icon: '🏛️', xp: 150 },
  { id: 'cloud_guardian', title: 'Guardião do Progresso', desc: 'Criaste o teu primeiro snapshot/backup de save.', icon: '☁️', xp: 100 },
  { id: 'customizer', title: 'Estilo Próprio', desc: 'Personalizaste o teu perfil de utilizador.', icon: '✨', xp: 50 }
];

// ============================================================================
// WINDOWS PROCESS TREE TRACKER & SESSÕES DE JOGO (Agente 3)
// ============================================================================
const activeGameSessions = new Map(); // id -> session

function checkWindowsProcessAlive(pid) {
  if (!pid) return false;
  try {
    process.kill(Number(pid), 0);
    return true;
  } catch (e) {
    return false;
  }
}

function isSafeExternalHttpUrl(rawUrl) {
  let parsed;
  try { parsed = new URL(String(rawUrl || '').trim()); } catch { return false; }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  const host = (parsed.hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || host === 'localhost' || host.endsWith('.local') || host === '0.0.0.0' || host === '::1') return false;
  if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host)) return false;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return false;
  if (/^(fc|fd)[0-9a-f]{2}:/i.test(host) || /^fe80:/i.test(host)) return false;
  return true;
}

function getChildProcessesWindows(parentPid) {
  return new Promise((resolve) => {
    const pidNum = parseInt(parentPid, 10);
    if (!Number.isInteger(pidNum) || pidNum <= 0) return resolve([]);
    execFile('powershell.exe', [
      '-NoProfile', '-NonInteractive', '-Command',
      `Get-CimInstance Win32_Process -Filter 'ParentProcessId = ${pidNum}' | Select-Object -ExpandProperty ProcessId`
    ], { timeout: 3500, windowsHide: true }, (err, stdout) => {
      if (err || !stdout) return resolve([]);
      const pids = stdout.split(/\r?\n/).map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n) && n > 0);
      resolve(pids);
    });
  });
}

function isProcessRunningInWorkingDir(workingDir, exeBasename) {
  return new Promise((resolve) => {
    if (!workingDir && !exeBasename) return resolve(false);
    const safeExe = String(exeBasename || '').replace(/[^a-zA-Z0-9._\- ]/g, '');
    const psCmd = safeExe
      ? 'Get-CimInstance Win32_Process -Filter ("Name = \'" + $env:AZ_EXE + "\'") | Select-Object -Property ProcessId, ExecutablePath'
      : 'Get-CimInstance Win32_Process | Select-Object -Property ProcessId, ExecutablePath';
    execFile('powershell.exe', [
      '-NoProfile', '-NonInteractive', '-Command', psCmd
    ], { timeout: 3500, windowsHide: true, env: { ...process.env, AZ_EXE: safeExe } }, (err, stdout) => {
      if (err || !stdout) return resolve(false);
      if (workingDir) {
        const normWd = workingDir.toLowerCase().replace(/\\/g, '/');
        const isMatch = stdout.split(/\r?\n/).some(line => {
          const normLine = line.toLowerCase().replace(/\\/g, '/');
          return normLine.includes(normWd);
        });
        if (isMatch) return resolve(true);
      }
      if (safeExe && stdout.toLowerCase().includes(safeExe.toLowerCase())) {
        return resolve(true);
      }
      resolve(false);
    });
  });
}

function killProcessTreeWindows(rootPid) {
  return new Promise((resolve) => {
    const pidNum = parseInt(rootPid, 10);
    if (!Number.isInteger(pidNum) || pidNum <= 0) return resolve(false);
    execFile('taskkill.exe', ['/PID', String(pidNum), '/T', '/F'], { windowsHide: true }, (err) => {
      resolve(!err);
    });
  });
}

function finalizeGameSession(id, durationSec) {
  const libFile = path.join(__dirname, 'library_installations.json');
  try {
    if (fs.existsSync(libFile)) {
      const currentItems = JSON.parse(fs.readFileSync(libFile, 'utf8'));
      const target = currentItems.find(i => i.id === id);
      if (target) {
        target.total_play_time_seconds = (target.total_play_time_seconds || 0) + durationSec;
        target.last_played_at = new Date().toISOString();
        target.status = 'ready';
        fs.writeFileSync(libFile, JSON.stringify(currentItems, null, 2), 'utf8');
      }
    }
  } catch (err) {
    console.error('[Error finalizing game session in library]', err.message);
  }

  // Atualizar também no perfil ativo
  try {
    const profData = getProfilesData();
    const activeProf = profData.profiles.find(p => p.id === profData.activeProfileId) || profData.profiles[0];
    if (activeProf) {
      activeProf.totalPlaytimeSeconds = (activeProf.totalPlaytimeSeconds || 0) + durationSec;
      activeProf.xp = (activeProf.xp || 0) + Math.min(100, Math.floor(durationSec / 60));
      activeProf.level = Math.floor((activeProf.xp || 0) / 250) + 1;
      
      if (!activeProf.achievements.includes('first_game') && durationSec >= 5) {
        activeProf.achievements.push('first_game');
      }
      if (!activeProf.achievements.includes('playtime_1h') && activeProf.totalPlaytimeSeconds >= 3600) {
        activeProf.achievements.push('playtime_1h');
      }
      if (!activeProf.achievements.includes('playtime_10h') && activeProf.totalPlaytimeSeconds >= 36000) {
        activeProf.achievements.push('playtime_10h');
      }
      saveProfilesData(profData);
    }
  } catch (e) {
    console.error('[Error updating profile on session end]', e.message);
  }

  updateDiscordPresence(null);
}

// Background Process Monitor Interval (2.5s)
setInterval(async () => {
  if (activeGameSessions.size === 0) return;
  for (const [id, session] of activeGameSessions.entries()) {
    let stillAlive = checkWindowsProcessAlive(session.rootPid);
    if (!stillAlive && session.childPids && session.childPids.size > 0) {
      for (const cPid of session.childPids) {
        if (checkWindowsProcessAlive(cPid)) {
          stillAlive = true;
          break;
        }
      }
    }

    if (!stillAlive && (Date.now() - (session.lastChildCheck || 0) > 4000)) {
      session.lastChildCheck = Date.now();
      const newChildren = await getChildProcessesWindows(session.rootPid);
      if (newChildren && newChildren.length > 0) {
        for (const np of newChildren) session.childPids.add(np);
        stillAlive = newChildren.some(p => checkWindowsProcessAlive(p));
      } else {
        const inDir = await isProcessRunningInWorkingDir(session.workingDir, session.exeBasename);
        if (inDir) stillAlive = true;
      }
    }

    if (stillAlive) {
      session.elapsedSeconds = Math.round((Date.now() - session.startTime) / 1000);
    } else {
      const durationSec = Math.round((Date.now() - session.startTime) / 1000);
      console.log(`[Process Monitor] Game session ended for ${session.title} (ID: ${id}). Playtime: ${durationSec}s`);
      activeGameSessions.delete(id);
      finalizeGameSession(id, durationSec);
    }
  }
}, 2500);

// ============================================================================
// DISCORD RICH PRESENCE LOCAL IPC (Agente 5)
// ============================================================================
let discordIpcClient = null;
let currentDiscordActivity = null;

function connectDiscordIpc() {
  if (discordIpcClient) return;
  const net = require('net');
  const cfg = loadConfig();
  const clientId = (cfg.discordClientId || process.env.DISCORD_CLIENT_ID || '123456789012345678').toString();
  for (let i = 0; i < 10; i++) {
    const pipePath = `\\\\?\\pipe\\discord-ipc-${i}`;
    try {
      const socket = net.createConnection(pipePath);
      socket.on('connect', () => {
        discordIpcClient = socket;
        const handshake = JSON.stringify({ v: 1, client_id: clientId });
        const len = Buffer.byteLength(handshake);
        const header = Buffer.alloc(8);
        header.writeInt32LE(0, 0);
        header.writeInt32LE(len, 4);
        socket.write(Buffer.concat([header, Buffer.from(handshake)]));
        if (currentDiscordActivity) updateDiscordPresence(currentDiscordActivity);
      });
      socket.on('error', () => { discordIpcClient = null; });
      socket.on('close', () => { discordIpcClient = null; });
      break;
    } catch {}
  }
}

function updateDiscordPresence(activity) {
  currentDiscordActivity = activity;
  if (!discordIpcClient) {
    connectDiscordIpc();
    return;
  }
  try {
    const payload = JSON.stringify({
      cmd: 'SET_ACTIVITY',
      args: {
        pid: process.pid,
        activity: activity ? {
          details: activity.title || 'A jogar no AZMEUS',
          state: (activity.platform ? activity.platform.toUpperCase() : 'PC') + ' • AZMEUS Gaming Hub',
          timestamps: { start: Math.floor((activity.startTime || Date.now()) / 1000) },
          assets: {
            large_image: 'azmeus_logo',
            large_text: 'AZMEUS Launcher'
          }
        } : {
          details: 'No AZMEUS Launcher',
          state: 'A explorar o catálogo de jogos',
          assets: {
            large_image: 'azmeus_logo',
            large_text: 'AZMEUS Launcher'
          }
        }
      },
      nonce: String(Date.now())
    });
    const len = Buffer.byteLength(payload);
    const header = Buffer.alloc(8);
    header.writeInt32LE(1, 0);
    header.writeInt32LE(len, 4);
    discordIpcClient.write(Buffer.concat([header, Buffer.from(payload)]));
  } catch (e) {
    discordIpcClient = null;
  }
}

// ============================================================================
// HOWLONGTOBEAT METADATA (Real Search API + Persistent Cache)
// ============================================================================
const HLTB_CACHE_FILE = path.join(__dirname, 'hltb_cache.json');
const hltbCache = new Map();
if (fs.existsSync(HLTB_CACHE_FILE)) {
  try {
    const raw = JSON.parse(fs.readFileSync(HLTB_CACHE_FILE, 'utf8'));
    Object.entries(raw || {}).forEach(([k, v]) => hltbCache.set(k, v));
  } catch {}
}
function saveHltbCache() {
  try {
    fs.writeFileSync(HLTB_CACHE_FILE, JSON.stringify(Object.fromEntries(hltbCache.entries()), null, 2), 'utf8');
  } catch {}
}
let hltbTokenCache = { token: null, fetchedAt: 0 };

async function getHowLongToBeatData(title) {
  if (!title) return null;
  const clean = title
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/\b(repack|fitgirl|dodi|elamigos|remastered|remake|goty|definitive|ultimate|deluxe|complete)\b/gi, ' ')
    .replace(/[:\-_—–\.\,\'\"\\\/\|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return null;
  const cacheKey = clean.toLowerCase();
  if (hltbCache.has(cacheKey)) return hltbCache.get(cacheKey);

  const formatSecs = (secs) => {
    const s = Number(secs) || 0;
    if (s <= 0) return '-';
    const h = Math.round((s / 3600) * 2) / 2;
    return h >= 1 ? `${h}h` : `${Math.max(1, Math.round(s / 60))}m`;
  };

  try {
    const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
    if (!hltbTokenCache.token || Date.now() - hltbTokenCache.fetchedAt > 180000) {
      const initRes = await fetch(`https://howlongtobeat.com/api/search/site/init?t=${Date.now()}`, {
        headers: { 'User-Agent': ua, 'Referer': 'https://howlongtobeat.com/' }
      });
      if (initRes.ok) {
        const initJson = await initRes.json();
        if (initJson && initJson.token) {
          hltbTokenCache = { token: initJson.token, fetchedAt: Date.now() };
        }
      }
    }
    if (!hltbTokenCache.token) return null;

    const searchRes = await fetch('https://howlongtobeat.com/api/search/site', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': ua,
        'Referer': 'https://howlongtobeat.com/',
        'Origin': 'https://howlongtobeat.com',
        'x-auth-token': hltbTokenCache.token
      },
      body: JSON.stringify({
        searchType: 'games',
        searchTerms: clean.split(' ').filter(Boolean),
        searchPage: 1,
        size: 5
      })
    });

    if (!searchRes.ok) return null;
    const json = await searchRes.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    if (list.length === 0) {
      hltbCache.set(cacheKey, null);
      saveHltbCache();
      return null;
    }

    const best = list.find(g => (g.game_name || '').toLowerCase() === cacheKey) || list[0];
    const res = {
      title: best.game_name || title,
      mainStory: formatSecs(best.comp_main),
      mainExtra: formatSecs(best.comp_plus),
      completionist: formatSecs(best.comp_100),
      source: 'HowLongToBeat'
    };
    hltbCache.set(cacheKey, res);
    saveHltbCache();
    return res;
  } catch (e) {
    console.warn('[HLTB Lookup Warning]', e.message);
    return null;
  }
}

// ============================================================================
// SAVE GAME DETECTOR & SNAPSHOT ROTATION (Agente 4)
// ============================================================================
function detectSavePathsForGame(title, workingDir, exePath = '') {
  if (!title && !workingDir && !exePath) return [];
  const rawTitle = String(title || '').trim();
  const cleanTitle = cleanTitleForSearch(rawTitle) || rawTitle.replace(/[:\-_—–\.\,\'\"\\\/\|]+/g, ' ').replace(/\s+/g, ' ').trim();
  const noPunct = rawTitle.replace(/[:\-_—–\.\,\'\"\\\/\|]+/g, ' ').replace(/\s+/g, ' ').trim();
  const compactClean = cleanTitle.replace(/\s+/g, '').toLowerCase();
  const normTokens = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(t => t.length >= 2);
  const targetTokens = normTokens(cleanTitle);

  const userProf = process.env.USERPROFILE || ('C:\\Users\\' + (process.env.USERNAME || 'User'));
  const appData = process.env.APPDATA || path.join(userProf, 'AppData', 'Roaming');
  const localAppData = process.env.LOCALAPPDATA || path.join(userProf, 'AppData', 'Local');
  const localLow = path.join(userProf, 'AppData', 'LocalLow');
  const publicDocs = path.join(process.env.PUBLIC || 'C:\\Users\\Public', 'Documents');
  const oneDrive = process.env.OneDrive || process.env.OneDriveConsumer || '';

  const titleVariants = Array.from(new Set([
    cleanTitle,
    noPunct,
    rawTitle,
    cleanTitle.replace(/\s+/g, ''),
    cleanTitle.replace(/\s+/g, '_'),
    cleanTitle.replace(/\s+/g, '-')
  ].filter(Boolean)));

  const docRoots = Array.from(new Set([
    path.join(userProf, 'Documents'),
    path.join(userProf, 'Documentos'),
    oneDrive ? path.join(oneDrive, 'Documents') : '',
    oneDrive ? path.join(oneDrive, 'Documentos') : ''
  ].filter(Boolean)));

  const candidates = new Set();
  const addCand = (p) => { if (p) candidates.add(path.normalize(p)); };

  // 1. Working directory, executable directory & Recomp / Portable save folders
  const baseDirs = Array.from(new Set([
    exePath ? path.dirname(exePath) : '',
    workingDir || ''
  ].filter(d => d && fs.existsSync(d)).map(d => path.normalize(d))));

  for (const baseDir of baseDirs) {
    for (const sub of ['saves', 'save', 'SaveData', 'SaveGames', 'Saved', 'user\\save', 'user\\saves', 'data\\saves']) {
      addCand(path.join(baseDir, sub));
    }
  }

  // 2. Direct standard Windows save roots
  for (const tv of titleVariants) {
    addCand(path.join(userProf, 'Saved Games', tv));
    addCand(path.join(appData, tv));
    addCand(path.join(appData, tv, 'Saved', 'SaveGames'));
    addCand(path.join(localAppData, tv));
    addCand(path.join(localAppData, tv, 'Saved', 'SaveGames'));
    addCand(path.join(localLow, tv));
    for (const dr of docRoots) {
      addCand(path.join(dr, 'My Games', tv));
      addCand(path.join(dr, tv));
    }
  }

  // 3. Scan 1-level publisher folders under LocalLow, Roaming, Local, Saved Games, My Games (e.g. Team Cherry\Hollow Knight Silksong)
  const matchesTitleFuzzy = (folderName) => {
    const fnCompact = folderName.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!fnCompact || fnCompact.length < 4) return 0;
    if (fnCompact === compactClean) return 100;
    const fTokens = normTokens(folderName);
    if (targetTokens.length === 0 || fTokens.length === 0) return 0;
    let hits = 0;
    for (const t of targetTokens) {
      if (fTokens.includes(t)) hits++;
    }
    const ratio = hits / Math.max(targetTokens.length, fTokens.length);
    if (hits === targetTokens.length && fTokens.length === targetTokens.length) return 95;
    if (ratio >= 0.75) return Math.round(ratio * 80);
    return 0;
  };

  const scanRoots = [
    localLow,
    appData,
    localAppData,
    path.join(userProf, 'Saved Games'),
    ...docRoots.map(dr => path.join(dr, 'My Games'))
  ];

  const scoredCandidates = [];
  for (const root of scanRoots) {
    if (!fs.existsSync(root)) continue;
    let level1 = [];
    try { level1 = fs.readdirSync(root, { withFileTypes: true }); } catch { continue; }
    for (const d1 of level1) {
      if (!d1.isDirectory()) continue;
      const p1 = path.join(root, d1.name);
      const s1 = matchesTitleFuzzy(d1.name);
      if (s1 >= 70) {
        addCand(p1);
        scoredCandidates.push({ path: p1, score: s1 });
        // Check Unreal Saved\SaveGames inside
        const ueSave = path.join(p1, 'Saved', 'SaveGames');
        if (fs.existsSync(ueSave)) {
          addCand(ueSave);
          scoredCandidates.push({ path: ueSave, score: s1 + 10 });
        }
      }
      // Check level-2 (Studio\Game)
      if (/^(microsoft|windows|temp|cache|packages|programs|google|mozilla|discord|nvidia|amd|intel|electron|node)/i.test(d1.name)) continue;
      let level2 = [];
      try { level2 = fs.readdirSync(p1, { withFileTypes: true }); } catch { continue; }
      for (const d2 of level2) {
        if (!d2.isDirectory()) continue;
        const s2 = matchesTitleFuzzy(d2.name);
        if (s2 >= 70) {
          const p2 = path.join(p1, d2.name);
          addCand(p2);
          scoredCandidates.push({ path: p2, score: s2 + 5 });
        }
      }
    }
  }

  // 4. Steam AppID based saves (Goldberg / GSE / CODEX / EMPRESS / Steam userdata)
  try {
    let matchedAppId = null;
    const appIdCache = getSteamAppIdsCache();
    const cleanLower = cleanTitle.toLowerCase();
    for (const [k, v] of Object.entries(appIdCache || {})) {
      if (v && k.toLowerCase() === cleanLower) {
        matchedAppId = String(v);
        break;
      }
    }
    if (matchedAppId) {
      addCand(path.join(appData, 'Goldberg SteamEmu Saves', matchedAppId));
      addCand(path.join(appData, 'GSE Saves', matchedAppId));
      addCand(path.join(publicDocs, 'Steam', 'CODEX', matchedAppId));
      addCand(path.join(publicDocs, 'EMPRESS', matchedAppId));
      addCand(path.join(appData, 'Steam', 'CODEX', matchedAppId));
      for (const steamDir of ['C:\\Program Files (x86)\\Steam\\userdata', 'D:\\Steam\\userdata']) {
        if (fs.existsSync(steamDir)) {
          for (const uid of fs.readdirSync(steamDir)) {
            addCand(path.join(steamDir, uid, matchedAppId, 'remote'));
          }
        }
      }
    }
  } catch {}

  const scoreMap = new Map(scoredCandidates.map(x => [path.normalize(x.path), x.score]));
  const detected = [];
  const seen = new Set();

  for (const c of candidates) {
    const norm = path.normalize(c);
    if (seen.has(norm.toLowerCase())) continue;
    seen.add(norm.toLowerCase());
    try {
      if (!fs.existsSync(norm)) continue;
      const stat = fs.statSync(norm);
      if (!stat.isDirectory()) continue;
      let hasFiles = false;
      try {
        const entries = fs.readdirSync(norm);
        hasFiles = entries.length > 0;
      } catch {}
      if (!hasFiles) continue;
      detected.push({
        path: norm,
        isDirectory: true,
        sizeBytes: stat.size,
        lastModified: stat.mtime.toISOString(),
        _score: (scoreMap.get(norm) || 80) + (workingDir && norm.startsWith(path.normalize(workingDir)) ? 20 : 0),
        _mtime: stat.mtimeMs
      });
    } catch {}
  }

  detected.sort((a, b) => (b._score - a._score) || (b._mtime - a._mtime));
  return detected.map(({ _score, _mtime, ...rest }) => rest);
}

function rotateSnapshots(gameId, maxSnapshots = 5) {
  const safeId = gameId.replace(/[^a-zA-Z0-9_\-]/g, '_');
  const gameSaveDir = path.join(SAVES_DIR, safeId);
  if (!fs.existsSync(gameSaveDir)) return [];
  const meta = getGameSaveMeta(safeId);
  const pinnedSet = new Set(Array.isArray(meta.pinned) ? meta.pinned : []);
  const files = fs.readdirSync(gameSaveDir)
    .filter(f => f.endsWith('.zip'))
    .map(f => {
      const fp = path.join(gameSaveDir, f);
      const stat = fs.statSync(fp);
      return {
        file: f,
        path: fp,
        time: stat.mtime.getTime(),
        created_at: stat.mtime.toISOString(),
        size: stat.size,
        pinned: pinnedSet.has(f),
        sha256: (meta.hashes && meta.hashes[f]) || null
      };
    })
    .sort((a, b) => b.time - a.time);

  // Never delete pinned milestone snapshots or pre-restore backups during normal rotation beyond limit unless total unpinned > maxSnapshots
  const unpinned = files.filter(f => !f.pinned);
  while (unpinned.length > maxSnapshots) {
    const toRemove = unpinned.pop();
    try { fs.unlinkSync(toRemove.path); } catch {}
    if (meta.hashes && meta.hashes[toRemove.file]) delete meta.hashes[toRemove.file];
    const idx = files.findIndex(x => x.file === toRemove.file);
    if (idx !== -1) files.splice(idx, 1);
  }
  saveGameSaveMeta(safeId, meta);
  return files;
}

// ============================================================================
// MULTI-ACCOUNT GOOGLE DRIVE & CLOUD SAVES ENGINE (OAuth2 PKCE + Drive v3)
// ============================================================================
const GDRIVE_REDIRECT_URI = `http://127.0.0.1:${PORT}/api/cloud/gdrive/oauth/callback`;
const GDRIVE_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile'
].join(' ');
const pendingOAuthSessions = new Map(); // state -> { verifier, label, createdAt, status, accountId, error }

function getMachineCipherKey() {
  const material = `${os.hostname()}|${os.userInfo().username}|${__dirname}|AZMEUS_CLOUD_V1`;
  return crypto.createHash('sha256').update(material).digest();
}

function encryptSecretObj(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getMachineCipherKey(), iv);
  const plain = Buffer.from(JSON.stringify(obj), 'utf8');
  const enc = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

function decryptSecretObj(payload) {
  if (!payload || typeof payload !== 'string') return null;
  const parts = payload.split(':');
  if (parts.length !== 3) return null;
  try {
    const iv = Buffer.from(parts[0], 'hex');
    const tag = Buffer.from(parts[1], 'hex');
    const enc = Buffer.from(parts[2], 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', getMachineCipherKey(), iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(enc), decipher.final()]);
    return JSON.parse(plain.toString('utf8'));
  } catch {
    return null;
  }
}

function readBundledGDriveOAuthConfig() {
  let clientId = (process.env.AZMEUS_GDRIVE_CLIENT_ID || '').trim();
  let clientSecret = (process.env.AZMEUS_GDRIVE_CLIENT_SECRET || '').trim();
  if (!clientId) {
    try {
      const cfgPath = path.join(__dirname, 'oauth_config.json');
      if (fs.existsSync(cfgPath)) {
        const j = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
        if (j.clientId) clientId = String(j.clientId).trim();
        if (j.clientSecret) clientSecret = String(j.clientSecret).trim();
      }
    } catch {}
  }
  if (!clientId) {
    try {
      const envPath = path.join(__dirname, '.env');
      if (fs.existsSync(envPath)) {
        const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
        for (const l of lines) {
          const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
          if (!m) continue;
          const val = m[2].replace(/^["']|["']$/g, '');
          if (m[1] === 'AZMEUS_GDRIVE_CLIENT_ID' && val) clientId = val;
          if (m[1] === 'AZMEUS_GDRIVE_CLIENT_SECRET' && val) clientSecret = val;
        }
      }
    } catch {}
  }
  return { clientId, clientSecret };
}

function defaultCloudAccountsState() {
  const bundled = readBundledGDriveOAuthConfig();
  return {
    oauthClient: {
      clientId: bundled.clientId,
      clientSecret: bundled.clientSecret
    },
    defaultAccountId: null,
    settings: {
      autoSyncOnExit: true,
      checkBeforeLaunch: true,
      maxSnapshotsPerGame: 3,
      maxSaveSizeMB: 250,
      excludeTempFiles: true
    },
    accounts: [],
    gameAccountMap: {}
  };
}

function loadCloudAccountsState() {
  let state = defaultCloudAccountsState();
  if (fs.existsSync(CLOUD_ACCOUNTS_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(CLOUD_ACCOUNTS_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        const mergedOAuth = {
          clientId: (parsed.oauthClient?.clientId || '').trim() || state.oauthClient.clientId,
          clientSecret: (parsed.oauthClient?.clientSecret || '').trim() || state.oauthClient.clientSecret
        };
        state = {
          ...state,
          ...parsed,
          oauthClient: mergedOAuth,
          settings: { ...state.settings, ...(parsed.settings || {}) },
          accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
          gameAccountMap: (parsed.gameAccountMap && typeof parsed.gameAccountMap === 'object') ? parsed.gameAccountMap : {}
        };
      }
    } catch {}
  } else if (fs.existsSync(CLOUD_CONFIG_FILE)) {
    // Migrate legacy single cloud_config.json smoothly
    try {
      const legacy = JSON.parse(fs.readFileSync(CLOUD_CONFIG_FILE, 'utf8'));
      if (legacy && legacy.connected && legacy.email) {
        const accId = 'acc_local_legacy';
        state.defaultAccountId = accId;
        state.accounts.push({
          id: accId,
          provider: 'local_folder',
          label: 'Cloud Local',
          email: legacy.email,
          name: legacy.email,
          avatar: null,
          syncFolder: legacy.syncFolder || '',
          rootFolderId: null,
          encryptedTokens: null,
          quotaUsed: null,
          quotaTotal: null,
          connectedAt: new Date().toISOString(),
          lastSyncAt: legacy.lastSync || null,
          status: 'connected',
          lastError: null
        });
        saveCloudAccountsState(state);
      }
    } catch {}
  }
  return state;
}

function saveCloudAccountsState(state) {
  try {
    fs.writeFileSync(CLOUD_ACCOUNTS_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.error('[Cloud Accounts Save Error]', err.message);
  }
}

function sanitizeAccountForClient(acc, defaultId) {
  return {
    id: acc.id,
    provider: acc.provider,
    label: acc.label || acc.email || 'Google Drive',
    email: acc.email || '',
    name: acc.name || acc.email || 'Conta Cloud',
    avatar: acc.avatar || null,
    syncFolder: acc.syncFolder || '',
    rootFolderId: acc.rootFolderId || null,
    quotaUsed: acc.quotaUsed || null,
    quotaTotal: acc.quotaTotal || null,
    connectedAt: acc.connectedAt || null,
    lastSyncAt: acc.lastSyncAt || null,
    status: acc.status || 'connected',
    lastError: acc.lastError || null,
    isDefault: acc.id === defaultId
  };
}

function tokenizeWindowsPath(p) {
  if (!p) return '';
  let out = String(p);
  const userProf = process.env.USERPROFILE || '';
  const oneDrive = process.env.OneDrive || process.env.OneDriveConsumer || '';
  const pairs = [
    [process.env.APPDATA, '%APPDATA%'],
    [process.env.LOCALAPPDATA, '%LOCALAPPDATA%'],
    [oneDrive ? path.join(oneDrive, 'Documents') : '', '%DOCUMENTS%'],
    [oneDrive ? path.join(oneDrive, 'Documentos') : '', '%DOCUMENTS%'],
    [userProf ? path.join(userProf, 'OneDrive', 'Documents') : '', '%DOCUMENTS%'],
    [userProf ? path.join(userProf, 'OneDrive', 'Documentos') : '', '%DOCUMENTS%'],
    [userProf ? path.join(userProf, 'Documents') : '', '%DOCUMENTS%'],
    [userProf ? path.join(userProf, 'Documentos') : '', '%DOCUMENTS%'],
    [userProf, '%USERPROFILE%'],
    [process.env.PUBLIC, '%PUBLIC%']
  ];
  for (const [val, tok] of pairs) {
    if (val && out.toLowerCase().startsWith(val.toLowerCase())) {
      out = tok + out.slice(val.length);
      break;
    }
  }
  return out;
}

function expandPortablePath(p) {
  if (!p) return '';
  let out = String(p);
  const userProf = process.env.USERPROFILE || ('C:\\Users\\' + (process.env.USERNAME || 'User'));
  const stdDocs = path.join(userProf, 'Documents');
  const oneDrive = process.env.OneDrive || process.env.OneDriveConsumer || '';
  const odDocs = oneDrive ? path.join(oneDrive, 'Documents') : '';
  const resolvedDocs = (odDocs && fs.existsSync(odDocs) && !fs.existsSync(stdDocs)) ? odDocs : stdDocs;
  const map = {
    '%APPDATA%': process.env.APPDATA || path.join(userProf, 'AppData', 'Roaming'),
    '%LOCALAPPDATA%': process.env.LOCALAPPDATA || path.join(userProf, 'AppData', 'Local'),
    '%DOCUMENTS%': resolvedDocs,
    '%USERPROFILE%': userProf,
    '%PUBLIC%': process.env.PUBLIC || 'C:\\Users\\Public'
  };
  for (const [tok, val] of Object.entries(map)) {
    if (out.toUpperCase().startsWith(tok)) {
      out = val + out.slice(tok.length);
      break;
    }
  }
  return out;
}

function loadSaveMappings() {
  if (fs.existsSync(SAVE_MAPPINGS_FILE)) {
    try { return JSON.parse(fs.readFileSync(SAVE_MAPPINGS_FILE, 'utf8')) || {}; } catch {}
  }
  return {};
}

function saveSaveMappings(data) {
  try { fs.writeFileSync(SAVE_MAPPINGS_FILE, JSON.stringify(data || {}, null, 2), 'utf8'); } catch {}
}

function sanitizeGameFolderName(name, fallback = 'Game_Save') {
  const cleaned = String(name || '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/, '');
  return cleaned || fallback;
}

function getGameSaveMeta(safeId) {
  const metaPath = path.join(SAVES_DIR, safeId, '_meta.json');
  if (fs.existsSync(metaPath)) {
    try { return JSON.parse(fs.readFileSync(metaPath, 'utf8')) || {}; } catch {}
  }
  return { pinned: [], hashes: {}, lastSyncedSha256: null, lastSyncedAt: null };
}

function saveGameSaveMeta(safeId, meta) {
  try {
    const dir = path.join(SAVES_DIR, safeId);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, '_meta.json'), JSON.stringify(meta, null, 2), 'utf8');
  } catch {}
}

function computeFileSha256(filePath) {
  const hash = crypto.createHash('sha256');
  const buf = fs.readFileSync(filePath);
  hash.update(buf);
  return hash.digest('hex');
}

function loadPendingCloudQueue() {
  if (fs.existsSync(PENDING_CLOUD_SYNC_FILE)) {
    try {
      const list = JSON.parse(fs.readFileSync(PENDING_CLOUD_SYNC_FILE, 'utf8'));
      return Array.isArray(list) ? list : [];
    } catch {}
  }
  return [];
}

function savePendingCloudQueue(list) {
  try { fs.writeFileSync(PENDING_CLOUD_SYNC_FILE, JSON.stringify(list || [], null, 2), 'utf8'); } catch {}
}

function enqueuePendingCloudSync(item) {
  const q = loadPendingCloudQueue();
  const filtered = q.filter(x => !(x.gameId === item.gameId && x.accountId === item.accountId));
  filtered.push({ ...item, queuedAt: new Date().toISOString() });
  savePendingCloudQueue(filtered);
  return filtered.length;
}

function httpsRequestBuffer(urlStr, options = {}, bodyBuf = null) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const reqOpts = {
      hostname: parsed.hostname,
      port: parsed.port || 443,
      path: parsed.pathname + parsed.search,
      method: options.method || 'GET',
      headers: options.headers || {}
    };
    const req = https.request(reqOpts, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const buffer = Buffer.concat(chunks);
        resolve({ status: res.statusCode || 0, headers: res.headers, buffer, text: buffer.toString('utf8') });
      });
    });
    req.setTimeout(options.timeoutMs || 20000, () => {
      try { req.destroy(new Error('HTTP timeout')); } catch {}
    });
    req.on('error', reject);
    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

async function googleDriveTokenExchange(params) {
  const form = new URLSearchParams(params).toString();
  const res = await httpsRequestBuffer('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(form) }
  }, Buffer.from(form, 'utf8'));
  let json = {};
  try { json = JSON.parse(res.text); } catch {}
  if (res.status < 200 || res.status >= 300 || json.error) {
    throw new Error(json.error_description || json.error || `OAuth HTTP ${res.status}`);
  }
  return json;
}

async function ensureValidGDriveAccessToken(state, account) {
  const tokens = decryptSecretObj(account.encryptedTokens);
  if (!tokens || !tokens.access_token) {
    account.status = 'reauth_required';
    account.lastError = 'Token ausente ou corrompido. Reconecte a conta.';
    saveCloudAccountsState(state);
    throw new Error(account.lastError);
  }
  const now = Date.now();
  if (tokens.expires_at && now < (tokens.expires_at - 60000)) {
    return tokens.access_token;
  }
  if (!tokens.refresh_token) {
    return tokens.access_token;
  }
  const clientId = (state.oauthClient?.clientId || '').trim();
  const clientSecret = (state.oauthClient?.clientSecret || '').trim();
  if (!clientId) throw new Error('Google OAuth Client ID não configurado.');

  const refreshParams = {
    client_id: clientId,
    refresh_token: tokens.refresh_token,
    grant_type: 'refresh_token'
  };
  if (clientSecret) refreshParams.client_secret = clientSecret;

  try {
    const refreshed = await googleDriveTokenExchange(refreshParams);
    const updatedTokens = {
      access_token: refreshed.access_token,
      refresh_token: refreshed.refresh_token || tokens.refresh_token,
      expires_at: Date.now() + ((Number(refreshed.expires_in) || 3600) * 1000),
      scope: refreshed.scope || tokens.scope
    };
    account.encryptedTokens = encryptSecretObj(updatedTokens);
    account.status = 'connected';
    account.lastError = null;
    saveCloudAccountsState(state);
    return updatedTokens.access_token;
  } catch (err) {
    account.status = 'reauth_required';
    account.lastError = `Falha ao renovar sessão Google: ${err.message}`;
    saveCloudAccountsState(state);
    throw err;
  }
}

async function gdriveFetchJson(accessToken, urlStr, options = {}, bodyBuf = null) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await httpsRequestBuffer(urlStr, {
      ...options,
      headers: { ...(options.headers || {}), Authorization: `Bearer ${accessToken}` }
    }, bodyBuf);
    if (res.status === 429 || (res.status >= 500 && res.status < 600)) {
      await new Promise(r => setTimeout(r, 400 * Math.pow(2, attempt)));
      continue;
    }
    let json = {};
    try { json = res.text ? JSON.parse(res.text) : {}; } catch {}
    if (res.status < 200 || res.status >= 300) {
      throw new Error(json?.error?.message || `Google Drive API HTTP ${res.status} (${new URL(urlStr).pathname})`);
    }
    return json;
  }
  throw new Error('Google Drive API indisponível após tentativas');
}

async function gdriveFindOrCreateFolder(accessToken, name, parentId = null) {
  const escaped = String(name).replace(/'/g, "\\'");
  const parentClause = parentId ? ` and '${parentId}' in parents` : ` and 'root' in parents`;
  const q = encodeURIComponent(`mimeType='application/vnd.google-apps.folder' and name='${escaped}' and trashed=false${parentClause}`);
  const search = await gdriveFetchJson(accessToken, `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&spaces=drive`);
  if (Array.isArray(search.files) && search.files.length > 0) {
    return search.files[0].id;
  }
  const meta = { name, mimeType: 'application/vnd.google-apps.folder' };
  if (parentId) meta.parents = [parentId];
  const body = Buffer.from(JSON.stringify(meta), 'utf8');
  const created = await gdriveFetchJson(accessToken, 'https://www.googleapis.com/drive/v3/files?fields=id,name', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': body.length }
  }, body);
  return created.id;
}

async function gdriveEnsureNestedFolder(accessToken, rootFolderId, relDir) {
  let currentId = rootFolderId;
  const parts = String(relDir || '').split(/[\\/]+/).filter(Boolean);
  for (const part of parts) {
    currentId = await gdriveFindOrCreateFolder(accessToken, part, currentId);
  }
  return currentId;
}

async function gdriveCollectFolderFiles(accessToken, folderId, prefix = '') {
  const entries = await gdriveListFilesInFolder(accessToken, folderId);
  const files = [];
  for (const ent of entries) {
    if (ent.mimeType === 'application/vnd.google-apps.folder') {
      const sub = await gdriveCollectFolderFiles(accessToken, ent.id, prefix ? `${prefix}/${ent.name}` : ent.name);
      files.push(...sub);
    } else {
      files.push({ ...ent, relPath: prefix ? `${prefix}/${ent.name}` : ent.name, folderId });
    }
  }
  return files;
}

async function ensureAzmeusSavesRoot(accessToken, account) {
  if (!account.azmeusFolderId) {
    account.azmeusFolderId = await gdriveFindOrCreateFolder(accessToken, 'Azmeus', null);
  }
  if (!account.rootFolderId) {
    account.rootFolderId = await gdriveFindOrCreateFolder(accessToken, 'Saves', account.azmeusFolderId);
  }
  return account.rootFolderId;
}

async function gdriveListFilesInFolder(accessToken, folderId) {
  const q = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
  const data = await gdriveFetchJson(accessToken, `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType,size,modifiedTime,sha256Checksum)&pageSize=200`);
  return Array.isArray(data.files) ? data.files : [];
}

async function gdriveDownloadFileBuffer(accessToken, fileId) {
  const res = await httpsRequestBuffer(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
    timeoutMs: 60000
  });
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Falha ao baixar arquivo do Drive (HTTP ${res.status})`);
  }
  return res.buffer;
}

async function gdriveUploadBuffer(accessToken, { name, parentId, mimeType, buffer, existingFileId = null }) {
  const size = buffer.length;
  // Use multipart for <= 5MB, resumable for > 5MB
  if (size <= 5 * 1024 * 1024) {
    const boundary = 'azmeus_boundary_' + crypto.randomBytes(8).toString('hex');
    const meta = existingFileId ? { name } : { name, parents: [parentId] };
    const head = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n` +
      `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
      'utf8'
    );
    const tail = Buffer.from(`\r\n--${boundary}--`, 'utf8');
    const body = Buffer.concat([head, buffer, tail]);
    const url = existingFileId
      ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingFileId)}?uploadType=multipart&fields=id,name,size,modifiedTime,sha256Checksum`
      : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,modifiedTime,sha256Checksum';
    return await gdriveFetchJson(accessToken, url, {
      method: existingFileId ? 'PATCH' : 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': body.length
      },
      timeoutMs: 60000
    }, body);
  }

  // Resumable upload for large saves
  const meta = existingFileId ? { name } : { name, parents: [parentId] };
  const metaBuf = Buffer.from(JSON.stringify(meta), 'utf8');
  const initUrl = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingFileId)}?uploadType=resumable`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable';
  const initRes = await httpsRequestBuffer(initUrl, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': mimeType,
      'X-Upload-Content-Length': String(size),
      'Content-Length': metaBuf.length
    }
  }, metaBuf);
  if (initRes.status < 200 || initRes.status >= 300 || !initRes.headers.location) {
    throw new Error(`Falha ao iniciar upload resumable (HTTP ${initRes.status})`);
  }
  const putRes = await httpsRequestBuffer(initRes.headers.location, {
    method: 'PUT',
    headers: {
      'Content-Type': mimeType,
      'Content-Length': size
    },
    timeoutMs: 120000
  }, buffer);
  if (putRes.status < 200 || putRes.status >= 300) {
    throw new Error(`Falha no upload resumable (HTTP ${putRes.status})`);
  }
  return JSON.parse(putRes.text || '{}');
}

// Top-level Cloud Save & Sync Engine (shared by HTTP routes and Companion watcher)
async function createLocalSaveZip(savePath, zipPath, excludeTemp = true) {
  const runCompress = (src, dest, wildcard) => new Promise((resolve, reject) => {
    const cmd = wildcard
      ? 'Compress-Archive -Path (Join-Path $env:AZ_SRC "*") -DestinationPath $env:AZ_DEST -Force'
      : 'Compress-Archive -LiteralPath $env:AZ_SRC -DestinationPath $env:AZ_DEST -Force';
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], {
      windowsHide: true,
      env: { ...process.env, AZ_SRC: src, AZ_DEST: dest }
    }, (err) => err ? reject(err) : resolve());
  });
  if (!excludeTemp || (fs.existsSync(savePath) && !fs.statSync(savePath).isDirectory())) {
    try {
      await runCompress(savePath, zipPath, false);
    } catch {
      await runCompress(savePath, zipPath, true);
    }
    return;
  }

  // Filter out *.log, *.tmp, Cache/, CrashDumps/ into temp staging before compressing
  const stageDir = path.join(os.tmpdir(), `azmeus_save_stage_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const copyFiltered = (srcDir, dstDir) => {
    if (!fs.existsSync(dstDir)) fs.mkdirSync(dstDir, { recursive: true });
    const entries = fs.readdirSync(srcDir, { withFileTypes: true });
    for (const ent of entries) {
      const lower = ent.name.toLowerCase();
      if (ent.isDirectory()) {
        if (lower === 'cache' || lower === 'crashdumps' || lower === 'gpucache' || lower === 'shadercache') continue;
        copyFiltered(path.join(srcDir, ent.name), path.join(dstDir, ent.name));
      } else if (ent.isFile()) {
        if (lower.endsWith('.log') || lower.endsWith('.tmp') || lower === 'thumbs.db') continue;
        try { fs.copyFileSync(path.join(srcDir, ent.name), path.join(dstDir, ent.name)); } catch {}
      }
    }
  };
  try {
    copyFiltered(savePath, stageDir);
    await runCompress(stageDir, zipPath, true);
  } finally {
    try { fs.rmSync(stageDir, { recursive: true, force: true }); } catch {}
  }
}

function resolveCloudSyncTarget(cloudCfg) {
  const userProf = process.env.USERPROFILE || 'C:\\Users\\' + (process.env.USERNAME || 'User');
  const appendAzmeusSaves = (base) => {
    const clean = String(base || '').replace(/[\\/]+$/, '');
    if (/[\\/]Azmeus[\\/]Saves$/i.test(clean)) return clean;
    if (/[\\/]Azmeus$/i.test(clean)) return path.join(clean, 'Saves');
    return path.join(clean, 'Azmeus', 'Saves');
  };
  if (cloudCfg && cloudCfg.syncFolder && cloudCfg.syncFolder.trim()) {
    const custom = cloudCfg.syncFolder.trim();
    const target = appendAzmeusSaves(custom);
    const provider = /onedrive/i.test(custom) ? 'OneDrive' : (/google\s*drive|my drive/i.test(custom) ? 'Google Drive' : 'Cloud Folder');
    return { provider, syncFolder: target, exists: fs.existsSync(custom) };
  }
  const candidates = [
    { provider: 'Google Drive', dir: 'G:\\My Drive' },
    { provider: 'Google Drive', dir: path.join(userProf, 'Google Drive', 'My Drive') },
    { provider: 'Google Drive', dir: path.join(userProf, 'Google Drive') },
    { provider: 'OneDrive', dir: process.env.OneDrive || path.join(userProf, 'OneDrive') },
    { provider: 'OneDrive', dir: process.env.OneDriveConsumer || '' }
  ].filter(c => c.dir && fs.existsSync(c.dir));

  if (candidates.length > 0) {
    const chosen = candidates[0];
    return { provider: chosen.provider, syncFolder: path.join(chosen.dir, 'Azmeus', 'Saves'), exists: true };
  }
  return { provider: 'Google Drive', syncFolder: path.join(userProf, 'Google Drive', 'Azmeus', 'Saves'), exists: false };
}

function collectLiveSaveFiles(saveTarget, excludeTemp = true) {
  if (!saveTarget || !fs.existsSync(saveTarget)) return [];
  const results = [];
  const stat = fs.statSync(saveTarget);
  if (stat.isFile()) {
    results.push({
      relPath: path.basename(saveTarget),
      fullPath: saveTarget,
      size: stat.size,
      mtime: stat.mtimeMs,
      sha256: computeFileSha256(saveTarget)
    });
    return results;
  }
  const walk = (dir, relBase) => {
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const ent of entries) {
      const lower = ent.name.toLowerCase();
      if (ent.isDirectory()) {
        if (excludeTemp && (lower === 'cache' || lower === 'crashdumps' || lower === 'gpucache' || lower === 'shadercache')) continue;
        walk(path.join(dir, ent.name), relBase ? `${relBase}/${ent.name}` : ent.name);
      } else if (ent.isFile()) {
        if (excludeTemp && (lower.endsWith('.log') || lower.endsWith('.tmp') || lower === 'thumbs.db' || lower === 'desktop.ini')) continue;
        const fullPath = path.join(dir, ent.name);
        const fStat = fs.statSync(fullPath);
        results.push({
          relPath: relBase ? `${relBase}/${ent.name}` : ent.name,
          fullPath,
          size: fStat.size,
          mtime: fStat.mtimeMs,
          sha256: computeFileSha256(fullPath)
        });
      }
    }
  };
  walk(saveTarget, '');
  return results.sort((a, b) => a.relPath.localeCompare(b.relPath));
}

function computeFilesTreeHash(items) {
  if (!items || !items.length) return null;
  const h = crypto.createHash('sha256');
  const sorted = [...items].sort((a, b) => (a.relPath || '').localeCompare(b.relPath || ''));
  for (const it of sorted) {
    h.update(`${it.relPath}:${it.sha256 || ''}:${it.size || 0}\n`);
  }
  return h.digest('hex');
}

async function syncGameWithAccount({ state, account, safeId, rawGameId = null, title = null, savePath = null, resolution = 'auto' }) {
  const localDir = path.join(SAVES_DIR, safeId);
  if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
  const meta = getGameSaveMeta(safeId);
  const mappings = loadSaveMappings();
  let mappedEntry = (rawGameId && mappings[rawGameId]) || mappings[safeId] || null;
  if (!mappedEntry) {
    for (const [k, v] of Object.entries(mappings)) {
      if (k.replace(/[^a-zA-Z0-9_\-]/g, '_') === safeId) {
        mappedEntry = v;
        break;
      }
    }
  }

  const resolvedTitle = (title && String(title).trim()) || meta.title || mappedEntry?.title || safeId;
  const cleanCanonicalTitle = (t) => String(t || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^\)]*\)/g, ' ')
    .replace(/\b(v|ver|version|build|update)\s*\.?\s*\d+([._]\d+)*/gi, ' ')
    .replace(/\b(repack|fitgirl|dodi|steamrip|online[-_ ]fix|gog|empress|skidrow|codex|rune|tenoke|goldberg|deluxe|complete|goty|edition)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const canonicalTitle = cleanCanonicalTitle(resolvedTitle) || resolvedTitle;
  let gameFolderName = sanitizeGameFolderName(canonicalTitle, safeId);
  let resolvedSavePath = (savePath && String(savePath).trim() ? expandPortablePath(String(savePath).trim()) : null) ||
    (mappedEntry?.savePath ? expandPortablePath(mappedEntry.savePath) : null) ||
    (meta.portableSavePath ? expandPortablePath(meta.portableSavePath) : null);
  if (!resolvedSavePath && resolvedTitle) {
    try {
      const autoDet = detectSavePathsForGame(resolvedTitle, '', '');
      if (autoDet && autoDet[0]?.path) resolvedSavePath = autoDet[0].path;
    } catch {}
  }

  if (resolvedTitle && meta.title !== resolvedTitle) meta.title = resolvedTitle;
  if (resolvedSavePath && !meta.portableSavePath) meta.portableSavePath = tokenizeWindowsPath(resolvedSavePath);
  saveGameSaveMeta(safeId, meta);

  const excludeTemp = state.settings?.excludeTempFiles !== false;
  let liveFiles = resolvedSavePath ? collectLiveSaveFiles(resolvedSavePath, excludeTemp) : [];
  let liveTreeSha = computeFilesTreeHash(liveFiles);

  const localZips = fs.readdirSync(localDir)
    .filter(f => f.endsWith('.zip'))
    .map(f => {
      const fp = path.join(localDir, f);
      const st = fs.statSync(fp);
      return { file: f, path: fp, mtime: st.mtimeMs, size: st.size, sha256: (meta.hashes && meta.hashes[f]) || computeFileSha256(fp) };
    })
    .sort((a, b) => b.mtime - a.mtime);
  const latestLocalZip = localZips[0] || null;

  if (account.provider === 'local_folder') {
    const resolved = resolveCloudSyncTarget({ syncFolder: account.syncFolder });
    const cloudRoot = resolved.syncFolder; // <Base>/Azmeus/Saves
    if (!fs.existsSync(cloudRoot)) fs.mkdirSync(cloudRoot, { recursive: true });
    const remoteDir = path.join(cloudRoot, gameFolderName);
    if (!fs.existsSync(remoteDir)) fs.mkdirSync(remoteDir, { recursive: true });

    let pushed = 0;
    let pulled = 0;

    if (liveFiles.length > 0 || resolvedSavePath) {
      const remoteFiles = collectLiveSaveFiles(remoteDir, false).filter(f => path.basename(f.relPath) !== '_azmeus_manifest.json' && !f.relPath.endsWith('.zip'));
      const latestRemoteMtime = remoteFiles.reduce((m, f) => Math.max(m, f.mtime), 0);
      const latestLocalMtime = liveFiles.reduce((m, f) => Math.max(m, f.mtime), 0);

      const pushToRemote = resolution === 'use_local' || (liveFiles.length > 0 && (remoteFiles.length === 0 || latestLocalMtime >= latestRemoteMtime));
      if (pushToRemote) {
        const localRelSet = new Set(liveFiles.map(lf => lf.relPath));
        for (const lf of liveFiles) {
          const dst = path.join(remoteDir, ...lf.relPath.split('/'));
          const dstParent = path.dirname(dst);
          if (!fs.existsSync(dstParent)) fs.mkdirSync(dstParent, { recursive: true });
          const existing = fs.existsSync(dst) ? computeFileSha256(dst) : null;
          if (existing !== lf.sha256) {
            fs.copyFileSync(lf.fullPath, dst);
            pushed++;
          }
        }
        // Remove stale remote files that were deleted locally
        for (const rf of remoteFiles) {
          if (!localRelSet.has(rf.relPath)) {
            try { fs.unlinkSync(rf.fullPath); } catch {}
          }
        }
      } else if (remoteFiles.length > 0 && resolvedSavePath) {
        const targetIsFile = fs.existsSync(resolvedSavePath) && fs.statSync(resolvedSavePath).isFile();
        const restoreBase = targetIsFile ? path.dirname(resolvedSavePath) : resolvedSavePath;
        if (!fs.existsSync(restoreBase)) fs.mkdirSync(restoreBase, { recursive: true });
        for (const rf of remoteFiles) {
          const dst = targetIsFile && remoteFiles.length === 1 ? resolvedSavePath : path.join(restoreBase, ...rf.relPath.split('/'));
          const dstParent = path.dirname(dst);
          if (!fs.existsSync(dstParent)) fs.mkdirSync(dstParent, { recursive: true });
          const existing = fs.existsSync(dst) ? computeFileSha256(dst) : null;
          if (existing !== rf.sha256) {
            fs.copyFileSync(rf.fullPath, dst);
            pulled++;
          }
        }
      }
    }

    // Also sync backup zips if no live files exist or zips exist locally
    if (liveFiles.length === 0) {
      for (const lz of localZips) {
        const dst = path.join(remoteDir, lz.file);
        if (!fs.existsSync(dst) || lz.mtime > fs.statSync(dst).mtimeMs) {
          fs.copyFileSync(lz.path, dst);
          pushed++;
        }
      }
      for (const f of fs.readdirSync(remoteDir)) {
        if (!f.endsWith('.zip')) continue;
        const src = path.join(remoteDir, f);
        const dst = path.join(localDir, f);
        if (!fs.existsSync(dst) || fs.statSync(src).mtimeMs > fs.statSync(dst).mtimeMs) {
          fs.copyFileSync(src, dst);
          pulled++;
        }
      }
    }
    return { pushed, pulled, skippedDedupe: 0, provider: resolved.provider, destination: remoteDir };
  }

  // Real Google Drive REST API v3 sync -> Azmeus/Saves/<Game Name>/<Save Files>
  const accessToken = await ensureValidGDriveAccessToken(state, account);
  await ensureAzmeusSavesRoot(accessToken, account);

  // Cross-device folder matching: match existing folder by exact, case-insensitive, or canonical title
  let gameFolderId = null;
  try {
    const existingFolders = await gdriveListFilesInFolder(accessToken, account.rootFolderId);
    const normKey = (s) => sanitizeGameFolderName(cleanCanonicalTitle(s), '').toLowerCase();
    const targetKey = normKey(resolvedTitle);
    const exactKey = sanitizeGameFolderName(resolvedTitle, safeId).toLowerCase();
    const matched = existingFolders.find(f =>
      f.mimeType === 'application/vnd.google-apps.folder' && (
        f.name.toLowerCase() === gameFolderName.toLowerCase() ||
        f.name.toLowerCase() === exactKey ||
        (targetKey && normKey(f.name) === targetKey)
      )
    );
    if (matched) {
      gameFolderId = matched.id;
      gameFolderName = matched.name;
    }
  } catch {}
  if (!gameFolderId) {
    gameFolderId = await gdriveFindOrCreateFolder(accessToken, gameFolderName, account.rootFolderId);
  }

  const remoteAllFiles = await gdriveCollectFolderFiles(accessToken, gameFolderId);
  const manifestFile = remoteAllFiles.find(f => f.relPath === '_manifest.json' || f.relPath === '_azmeus_manifest.json');
  let remoteManifest = null;
  if (manifestFile) {
    try {
      const mBuf = await gdriveDownloadFileBuffer(accessToken, manifestFile.id);
      remoteManifest = JSON.parse(mBuf.toString('utf8'));
    } catch {}
  }

  // Cross-device save path recovery: if new PC has no local save path yet, expand portableSavePath from remote manifest
  if (!resolvedSavePath && remoteManifest?.portableSavePath) {
    const expandedRemote = expandPortablePath(remoteManifest.portableSavePath);
    if (expandedRemote) {
      resolvedSavePath = expandedRemote;
      meta.portableSavePath = remoteManifest.portableSavePath;
      saveGameSaveMeta(safeId, meta);
      const mapKey = rawGameId || safeId;
      if (!mappings[mapKey]) {
        mappings[mapKey] = { savePath: remoteManifest.portableSavePath, title: resolvedTitle, updatedAt: new Date().toISOString() };
        saveSaveMappings(mappings);
      }
      liveFiles = collectLiveSaveFiles(resolvedSavePath, excludeTemp);
      liveTreeSha = computeFilesTreeHash(liveFiles);
    }
  }

  const remoteSaveFiles = remoteAllFiles.filter(f => f.relPath !== '_manifest.json' && f.relPath !== '_azmeus_manifest.json' && !f.relPath.endsWith('.zip'));
  const remoteZips = remoteAllFiles.filter(f => f.relPath.endsWith('.zip')).sort((a, b) => new Date(b.modifiedTime).getTime() - new Date(a.modifiedTime).getTime());

  // Live file mode: sync real save files directly inside Azmeus/Saves/<Game Name>/
  if (liveFiles.length > 0 || remoteSaveFiles.length > 0) {
    const localSha = liveTreeSha || null;
    const remoteSha = remoteManifest?.mode === 'live_files'
      ? (remoteManifest.treeSha256 || null)
      : (remoteSaveFiles.length > 0 ? computeFilesTreeHash(remoteSaveFiles.map(f => ({ relPath: f.relPath, sha256: f.sha256Checksum || '', size: Number(f.size) || 0 }))) : null);

    if (localSha && remoteSha && localSha === remoteSha && resolution === 'auto') {
      meta.lastSyncedSha256 = localSha;
      meta.lastSyncedAt = new Date().toISOString();
      saveGameSaveMeta(safeId, meta);
      return { pushed: 0, pulled: 0, skippedDedupe: 1, provider: 'Google Drive', destination: `Google Drive/Azmeus/Saves/${gameFolderName}` };
    }

    const lastKnown = meta.lastSyncedSha256 || null;
    const localChanged = !!(localSha && lastKnown && localSha !== lastKnown);
    const remoteChanged = !!(remoteSha && lastKnown && remoteSha !== lastKnown);
    const isFirstSyncDivergence = !lastKnown && liveFiles.length > 0 && remoteSaveFiles.length > 0 && localSha && remoteSha && localSha !== remoteSha;
    const latestLocalMtime = liveFiles.reduce((m, f) => Math.max(m, f.mtime), 0);
    const latestRemoteMtime = remoteSaveFiles.reduce((m, f) => Math.max(m, new Date(f.modifiedTime || 0).getTime()), 0);
    const totalLocalSize = liveFiles.reduce((s, f) => s + f.size, 0);
    const totalRemoteSize = remoteSaveFiles.reduce((s, f) => s + (Number(f.size) || 0), 0);

    if (resolution === 'auto' && liveFiles.length > 0 && remoteSaveFiles.length > 0 && localSha !== remoteSha && ((localChanged && remoteChanged) || isFirstSyncDivergence)) {
      return {
        conflict: true,
        gameId: safeId,
        title: resolvedTitle,
        accountId: account.id,
        accountEmail: account.email,
        localSnapshot: { file: `${liveFiles.length} ficheiro(s) locais`, sha256: localSha, updatedAt: new Date(latestLocalMtime).toISOString(), size: totalLocalSize },
        remoteSnapshot: { file: `${remoteSaveFiles.length} ficheiro(s) na Drive`, sha256: remoteSha, updatedAt: new Date(latestRemoteMtime || Date.now()).toISOString(), size: totalRemoteSize, device: remoteManifest?.deviceName || 'Outro PC' }
      };
    }

    let pushed = 0;
    let pulled = 0;
    let quotaWarning = null;
    const canRestoreInto = resolvedSavePath || path.join(SAVES_DIR, safeId, 'restored_saves');
    const shouldPull = resolution === 'use_cloud' ||
      (resolution === 'auto' && liveFiles.length === 0 && remoteSaveFiles.length > 0) ||
      (resolution === 'auto' && remoteSaveFiles.length > 0 && latestRemoteMtime > (latestLocalMtime + 2000) && !localChanged);

    if (resolution === 'keep_both' && liveFiles.length > 0 && resolvedSavePath && fs.existsSync(resolvedSavePath)) {
      const safetyName = `${safeId}_pre_cloud_${Date.now()}.zip`;
      await createLocalSaveZip(resolvedSavePath, path.join(localDir, safetyName), true).catch(() => {});
    }

    if (shouldPull && remoteSaveFiles.length > 0) {
      if (resolvedSavePath && fs.existsSync(resolvedSavePath) && liveFiles.length > 0) {
        const preRestoreZip = path.join(localDir, `${safeId}_pre_restore_${Date.now()}.zip`);
        await createLocalSaveZip(resolvedSavePath, preRestoreZip, true).catch(() => {});
      }
      const targetIsFile = fs.existsSync(canRestoreInto) && fs.statSync(canRestoreInto).isFile();
      const restoreBase = targetIsFile ? path.dirname(canRestoreInto) : canRestoreInto;
      if (!fs.existsSync(restoreBase)) fs.mkdirSync(restoreBase, { recursive: true });

      for (const rf of remoteSaveFiles) {
        const buf = await gdriveDownloadFileBuffer(accessToken, rf.id);
        const dlSha = crypto.createHash('sha256').update(buf).digest('hex');
        if (rf.sha256Checksum && dlSha !== rf.sha256Checksum) {
          throw new Error(`Falha na verificação SHA-256 do ficheiro ${rf.relPath}.`);
        }
        const dstPath = (targetIsFile && remoteSaveFiles.length === 1)
          ? canRestoreInto
          : path.join(restoreBase, ...rf.relPath.split('/'));
        const dstDir = path.dirname(dstPath);
        if (!fs.existsSync(dstDir)) fs.mkdirSync(dstDir, { recursive: true });
        fs.writeFileSync(dstPath, buf);
        pulled++;
      }
      const pulledSha = remoteManifest?.treeSha256 || computeFilesTreeHash(remoteSaveFiles.map(f => ({ relPath: f.relPath, sha256: f.sha256Checksum || '', size: Number(f.size) || 0 })));
      meta.lastSyncedSha256 = pulledSha;
      meta.lastSyncedAt = new Date().toISOString();
      saveGameSaveMeta(safeId, meta);
    } else if (liveFiles.length > 0 && (resolution === 'use_local' || resolution === 'keep_both' || resolution === 'auto')) {
      if (account.quotaTotal && account.quotaUsed !== null && (account.quotaUsed + totalLocalSize) >= account.quotaTotal) {
        throw new Error(`Espaço insuficiente na conta Google Drive (${account.email}). Escolha outra conta ligada ou liberte espaço.`);
      }
      if (account.quotaTotal && account.quotaUsed !== null && ((account.quotaUsed + totalLocalSize) / account.quotaTotal) > 0.9) {
        quotaWarning = `A conta ${account.email} está com mais de 90% do armazenamento ocupado.`;
      }

      const remoteByRel = new Map(remoteSaveFiles.map(f => [f.relPath, f]));
      const localRelSet = new Set(liveFiles.map(f => f.relPath));
      const folderCache = new Map([['', gameFolderId]]);
      for (const lf of liveFiles) {
        const existing = remoteByRel.get(lf.relPath);
        if (existing && existing.sha256Checksum === lf.sha256) continue;
        const relDir = lf.relPath.includes('/') ? lf.relPath.slice(0, lf.relPath.lastIndexOf('/')) : '';
        let parentFolderId = folderCache.get(relDir);
        if (!parentFolderId) {
          parentFolderId = await gdriveEnsureNestedFolder(accessToken, gameFolderId, relDir);
          folderCache.set(relDir, parentFolderId);
        }
        const buf = fs.readFileSync(lf.fullPath);
        await gdriveUploadBuffer(accessToken, {
          name: path.posix.basename(lf.relPath),
          parentId: parentFolderId,
          mimeType: 'application/octet-stream',
          buffer: buf,
          existingFileId: existing?.id || null
        });
        pushed++;
      }

      // Prune remote files that were deleted locally so old save slots don't resurrect on another PC
      for (const rf of remoteSaveFiles) {
        if (!localRelSet.has(rf.relPath) && rf.id) {
          await gdriveFetchJson(accessToken, `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(rf.id)}`, { method: 'DELETE' }).catch(() => {});
        }
      }

      const newManifest = {
        mode: 'live_files',
        gameId: safeId,
        title: resolvedTitle,
        gameFolderName,
        treeSha256: liveTreeSha,
        files: liveFiles.map(f => ({ relPath: f.relPath, size: f.size, sha256: f.sha256 })),
        portableSavePath: meta.portableSavePath || '',
        deviceName: os.hostname(),
        updatedAt: new Date().toISOString()
      };
      await gdriveUploadBuffer(accessToken, {
        name: '_azmeus_manifest.json',
        parentId: gameFolderId,
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(newManifest, null, 2), 'utf8'),
        existingFileId: manifestFile?.id || null
      });
      meta.lastSyncedSha256 = liveTreeSha;
      meta.lastSyncedAt = new Date().toISOString();
      saveGameSaveMeta(safeId, meta);
    }

    return { pushed, pulled, skippedDedupe: 0, quotaWarning, provider: 'Google Drive', destination: `Google Drive/Azmeus/Saves/${gameFolderName}` };
  }

  // Fallback: Snapshot ZIP sync when no live save path exists yet
  const latestRemote = remoteZips[0] || null;
  const remoteSha = remoteManifest?.latestSha256 || latestRemote?.sha256Checksum || null;

  if (latestLocalZip && remoteSha && latestLocalZip.sha256 === remoteSha && resolution === 'auto') {
    meta.lastSyncedSha256 = latestLocalZip.sha256;
    meta.lastSyncedAt = new Date().toISOString();
    saveGameSaveMeta(safeId, meta);
    return { pushed: 0, pulled: 0, skippedDedupe: 1, provider: 'Google Drive', destination: `Google Drive/Azmeus/Saves/${gameFolderName}` };
  }

  const lastKnown = meta.lastSyncedSha256 || null;
  const localChanged = latestLocalZip && lastKnown && latestLocalZip.sha256 !== lastKnown;
  const remoteChanged = remoteSha && lastKnown && remoteSha !== lastKnown;
  const isFirstZipDivergence = !lastKnown && latestLocalZip && latestRemote && remoteSha && latestLocalZip.sha256 !== remoteSha;
  if (resolution === 'auto' && latestLocalZip && latestRemote && latestLocalZip.sha256 !== remoteSha && ((localChanged && remoteChanged) || isFirstZipDivergence)) {
    return {
      conflict: true,
      gameId: safeId,
      title: resolvedTitle,
      accountId: account.id,
      accountEmail: account.email,
      localSnapshot: { file: latestLocalZip.file, sha256: latestLocalZip.sha256, updatedAt: new Date(latestLocalZip.mtime).toISOString(), size: latestLocalZip.size },
      remoteSnapshot: { file: latestRemote.name, sha256: remoteSha, updatedAt: latestRemote.modifiedTime, size: Number(latestRemote.size) || 0, device: remoteManifest?.deviceName || 'Outro PC' }
    };
  }

  let pushed = 0;
  let pulled = 0;
  let quotaWarning = null;
  const shouldPull = resolution === 'use_cloud' || (resolution === 'auto' && !latestLocalZip && !!latestRemote) || (resolution === 'auto' && latestRemote && (!latestLocalZip || new Date(latestRemote.modifiedTime).getTime() > latestLocalZip.mtime + 2000) && !localChanged);

  if (resolution === 'keep_both' && latestRemote) {
    const buf = await gdriveDownloadFileBuffer(accessToken, latestRemote.id);
    const keepName = `cloud_${Date.now()}_${latestRemote.name}`;
    fs.writeFileSync(path.join(localDir, keepName), buf);
    if (!meta.hashes) meta.hashes = {};
    meta.hashes[keepName] = crypto.createHash('sha256').update(buf).digest('hex');
    pulled++;
  }

  if (shouldPull && latestRemote) {
    const buf = await gdriveDownloadFileBuffer(accessToken, latestRemote.id);
    const dlSha = crypto.createHash('sha256').update(buf).digest('hex');
    if (remoteSha && dlSha !== remoteSha) {
      throw new Error('Falha na verificação SHA-256 do save descarregado do Google Drive.');
    }
    const dstPath = path.join(localDir, latestRemote.name);
    fs.writeFileSync(dstPath, buf);
    if (!meta.hashes) meta.hashes = {};
    meta.hashes[latestRemote.name] = dlSha;
    meta.lastSyncedSha256 = dlSha;
    meta.lastSyncedAt = new Date().toISOString();
    saveGameSaveMeta(safeId, meta);
    pulled++;
  } else if (latestLocalZip && (resolution === 'use_local' || resolution === 'keep_both' || resolution === 'auto')) {
    if (account.quotaTotal && account.quotaUsed !== null && (account.quotaUsed + latestLocalZip.size) >= account.quotaTotal) {
      throw new Error(`Espaço insuficiente na conta Google Drive (${account.email}). Escolha outra conta ligada ou liberte espaço.`);
    }
    if (account.quotaTotal && account.quotaUsed !== null && ((account.quotaUsed + latestLocalZip.size) / account.quotaTotal) > 0.9) {
      quotaWarning = `A conta ${account.email} está com mais de 90% do armazenamento ocupado.`;
    }

    const existingRemoteSameName = remoteAllFiles.find(f => f.relPath === latestLocalZip.file);
    const fileBuf = fs.readFileSync(latestLocalZip.path);
    await gdriveUploadBuffer(accessToken, {
      name: latestLocalZip.file,
      parentId: gameFolderId,
      mimeType: 'application/zip',
      buffer: fileBuf,
      existingFileId: existingRemoteSameName?.id || null
    });
    const newManifest = {
      mode: 'snapshot_zip',
      gameId: safeId,
      title: resolvedTitle,
      gameFolderName,
      latestFile: latestLocalZip.file,
      latestSha256: latestLocalZip.sha256,
      portableSavePath: meta.portableSavePath || '',
      deviceName: os.hostname(),
      updatedAt: new Date().toISOString()
    };
    await gdriveUploadBuffer(accessToken, {
      name: '_azmeus_manifest.json',
      parentId: gameFolderId,
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(newManifest, null, 2), 'utf8'),
      existingFileId: manifestFile?.id || null
    });
    meta.lastSyncedSha256 = latestLocalZip.sha256;
    meta.lastSyncedAt = new Date().toISOString();
    saveGameSaveMeta(safeId, meta);
    pushed++;
  }

  return { pushed, pulled, skippedDedupe: 0, quotaWarning, provider: 'Google Drive', destination: `Google Drive/Azmeus/Saves/${gameFolderName}` };
}

async function refreshGDriveQuotaAndProfile(state, account) {
  const accessToken = await ensureValidGDriveAccessToken(state, account);
  const about = await gdriveFetchJson(accessToken, 'https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress,photoLink),storageQuota(limit,usage)');
  if (about.user) {
    account.name = about.user.displayName || account.name;
    account.email = about.user.emailAddress || account.email;
    account.avatar = about.user.photoLink || account.avatar;
  }
  if (about.storageQuota) {
    account.quotaUsed = Number(about.storageQuota.usage) || 0;
    account.quotaTotal = Number(about.storageQuota.limit) || (15 * 1024 * 1024 * 1024);
  }
  await ensureAzmeusSavesRoot(accessToken, account);
  account.syncFolder = 'Google Drive / Azmeus / Saves';
  account.status = 'connected';
  account.lastError = null;
  saveCloudAccountsState(state);
  return accessToken;
}

// ============================================================================
// POST-DOWNLOAD AUTOMATION (Agente 5)
// ============================================================================
function inspectGameFolderArtifacts(dirPath) {
  const result = { executables: [], installers: [], isos: [], archives: [], roms: [] };
  if (!dirPath || !fs.existsSync(dirPath)) return result;
  const romExts = new Set(['.iso', '.bin', '.cue', '.chd', '.cso', '.nsp', '.xci', '.z64', '.n64', '.v64', '.sfc', '.smc', '.gba', '.pkg']);
  const archExts = new Set(['.zip', '.rar', '.7z', '.tar', '.gz', '.tgz']);

  const walk = (dir, depth = 0) => {
    if (depth > 3) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (!/^(node_modules|\.git|__MACOSX|_CommonRedist|DirectX|Redist)$/i.test(ent.name)) {
          walk(full, depth + 1);
        }
      } else if (ent.isFile()) {
        const lower = ent.name.toLowerCase();
        const ext = path.extname(lower);
        if (ext === '.exe') {
          if (/^(setup|install|unins|redist|vcredist|dxsetup|crashreporter|unitycrash)/i.test(lower)) {
            if (/^(setup|install)/i.test(lower)) result.installers.push(full);
          } else {
            result.executables.push(full);
          }
        } else if (ext === '.iso') {
          result.isos.push(full);
        } else if (archExts.has(ext)) {
          result.archives.push(full);
        } else if (romExts.has(ext)) {
          result.roms.push(full);
        }
      }
    }
  };
  walk(dirPath, 0);
  return result;
}

function extractArchiveAsync(archivePath, targetDir) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(archivePath)) return reject(new Error('Arquivo compactado não encontrado'));
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

    const ext = path.extname(archivePath).toLowerCase();
    if (ext === '.zip') {
      execFile('powershell.exe', [
        '-NoProfile', '-NonInteractive', '-Command',
        'Expand-Archive -LiteralPath $env:AZ_SRC -DestinationPath $env:AZ_DEST -Force'
      ], { windowsHide: true, env: { ...process.env, AZ_SRC: archivePath, AZ_DEST: targetDir } }, (err) => {
        if (err) return reject(err);
        resolve({ success: true, targetDir, artifacts: inspectGameFolderArtifacts(targetDir) });
      });
    } else {
      execFile('tar', ['-xf', archivePath, '-C', targetDir], (err) => {
        if (!err) return resolve({ success: true, targetDir, artifacts: inspectGameFolderArtifacts(targetDir) });
        // Fallback para 7-Zip / WinRAR se instalados no Windows
        const sevenZ = ['C:\\Program Files\\7-Zip\\7z.exe', 'C:\\Program Files (x86)\\7-Zip\\7z.exe'].find(p => fs.existsSync(p));
        if (sevenZ) {
          execFile(sevenZ, ['x', archivePath, `-o${targetDir}`, '-y'], (err7) => {
            if (err7) return reject(err7);
            resolve({ success: true, targetDir, artifacts: inspectGameFolderArtifacts(targetDir) });
          });
        } else {
          reject(err);
        }
      });
    }
  });
}

function mountIsoAsync(isoPath) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(isoPath)) return reject(new Error('Imagem ISO não encontrada'));
    execFile('powershell.exe', [
      '-NoProfile', '-NonInteractive', '-Command',
      'Mount-DiskImage -ImagePath $env:AZ_ISO -PassThru | Get-Volume | Select-Object -ExpandProperty DriveLetter'
    ], { windowsHide: true, env: { ...process.env, AZ_ISO: isoPath } }, (err, stdout) => {
      if (err) return reject(err);
      const letter = (stdout || '').trim().replace(/[:\r\n]/g, '');
      const driveRoot = letter ? letter + ':\\' : 'D:\\';
      resolve({ success: true, driveLetter: letter ? letter + ':' : 'D:', driveRoot, artifacts: inspectGameFolderArtifacts(driveRoot) });
    });
  });
}

function dismountIsoAsync(isoPath) {
  return new Promise((resolve, reject) => {
    if (!isoPath || !fs.existsSync(isoPath)) return reject(new Error('Imagem ISO não encontrada'));
    execFile('powershell.exe', [
      '-NoProfile', '-NonInteractive', '-Command',
      'Dismount-DiskImage -ImagePath $env:AZ_ISO'
    ], { windowsHide: true, env: { ...process.env, AZ_ISO: isoPath } }, (err) => {
      if (err) return reject(err);
      resolve({ success: true });
    });
  });
}

function loadConfig() {
  if (fs.existsSync(CONFIG_FILE)) {
    try { return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch {}
  }
  return { steamgridApiKey: '', downloadDir: DOWNLOADS_DIR };
}

const DEFAULT_STEAMGRID_API_KEY = '2e70f3a24381e0eddea8c6d35b9e84ad';

function getSteamGridApiKey(overrideKey = '') {
  const override = String(overrideKey || '').trim();
  if (override) return override;
  const cfg = loadConfig();
  return String(cfg.steamgridApiKey || process.env.STEAMGRID_API_KEY || DEFAULT_STEAMGRID_API_KEY).trim();
}

function saveConfig(cfg) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
}

function getEffectiveDownloadsDir() {
  const cfg = loadConfig();
  if (cfg.downloadDir && fs.existsSync(cfg.downloadDir)) return cfg.downloadDir;
  return DOWNLOADS_DIR;
}

const recompTasks = new Map();

function addLog(taskState, msg) {
  if (!taskState) return;
  const line = `[${new Date().toLocaleTimeString()}] ${msg}`;
  taskState.lastLog = msg;
  if (!taskState.recentLogs) taskState.recentLogs = [];
  taskState.recentLogs.push(line);
  if (taskState.recentLogs.length > 60) taskState.recentLogs.shift();
}

function autoDetectRomForGame(gameTitle = '', gameId = '') {
  const userProfile = process.env.USERPROFILE || process.env.HOME || '';
  const userDownloads = userProfile ? path.join(userProfile, 'Downloads') : '';
  const searchDirs = [
    getEffectiveDownloadsDir(),
    DOWNLOADS_DIR,
    path.join(__dirname, 'downloads'),
    userDownloads,
    'D:\\Games',
    'C:\\Games',
    'D:\\RecompLauncher\\Games',
    'C:\\RecompLauncher\\Games'
  ].filter(d => Boolean(d));
  const validExts = ['.nup', '.nsp', '.xci', '.z64', '.n64', '.v64', '.iso', '.chd', '.cso', '.bin', '.wbfs', '.pkg'];

  const stopWords = new Set(['the', 'legend', 'game', 'edition', 'repack', 'recomp', 'pack', 'version', 'iso', 'rom', 'and', 'for', 'hub', 'collection', 'series']);
  const titleKeywords = (gameTitle + ' ' + gameId).toLowerCase()
    .split(/[\s:;,-_\(\)\[\]]+/)
    .filter(w => w.length > 2 && !stopWords.has(w));

  let bestMatch = null;
  let bestScore = 0;

  function scan(dir, depth = 0) {
    if (depth > 4 || !fs.existsSync(dir)) return;
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const ent of entries) {
        if (ent.isFile()) {
          const ext = path.extname(ent.name).toLowerCase();
          if (validExts.includes(ext)) {
            const nameLower = ent.name.toLowerCase();
            let score = 0;

            for (const k of titleKeywords) {
              if (nameLower.includes(k)) score += 3;
            }

            // Regras de distinção específica para franquias como Zelda, Wipeout e Mario
            const targetStr = (gameTitle + ' ' + gameId).toLowerCase();
            if (/longshot|ocarina/i.test(targetStr)) {
              if (nameLower.includes('ocarina') || nameLower.includes('0400486024dec000')) score += 12;
            } else if (/wipeout/i.test(targetStr)) {
              if (nameLower.includes('wipeout') || nameLower.includes('cusa05670') || nameLower.includes('cusa07671')) score += 15;
            } else if (/twilight/i.test(targetStr)) {
              if (nameLower.includes('twilight')) score += 15;
            } else if (/majora/i.test(targetStr)) {
              if (nameLower.includes('majora')) score += 15;
            } else if (/wind\s*waker/i.test(targetStr)) {
              if (nameLower.includes('wind') && nameLower.includes('waker')) score += 15;
            } else if (/mario\s*64/i.test(targetStr)) {
              if (nameLower.includes('mario') && nameLower.includes('64')) score += 15;
            }

            if (score > bestScore && score >= 3) {
              bestScore = score;
              bestMatch = path.join(dir, ent.name);
            }
          }
        } else if (ent.isDirectory() && !ent.name.startsWith('.') && !/^(node_modules|\.git|\.gemini|src-tauri|target|recompdata|cache)/i.test(ent.name)) {
          const subDirPath = path.join(dir, ent.name);
          if (fs.existsSync(path.join(subDirPath, 'eboot.bin'))) {
            let dirScore = 5;
            const dirLower = ent.name.toLowerCase();
            for (const k of titleKeywords) {
              if (dirLower.includes(k)) dirScore += 3;
            }
            if (dirScore > bestScore && dirScore >= 5) {
              bestScore = dirScore;
              bestMatch = subDirPath;
            }
          }
          scan(subDirPath, depth + 1);
        }
      }
    } catch {}
  }

  for (const d of searchDirs) {
    scan(d);
  }
  return bestMatch;
}

function findRecompApp(gameId = '', gameTitle = '') {
  const cleanId = (gameId || '').replace(/^src_recomp_/, '').trim().toLowerCase();
  const tLower = (gameTitle || '').trim().toLowerCase();

  // 1. Verificar COMMUNITY_RECOMPS
  for (const cr of COMMUNITY_RECOMPS) {
    if ((cr.id && cr.id.toLowerCase() === cleanId) || 
        (cr.name && cr.name.toLowerCase() === tLower) || 
        (cr.game && cr.game.toLowerCase() === tLower)) {
      return cr;
    }
  }

  // 2. Verificar src_recomp.json
  const srcRecompFile = path.join(SOURCES_DIR, 'src_recomp.json');
  if (fs.existsSync(srcRecompFile)) {
    try {
      const raw = JSON.parse(fs.readFileSync(srcRecompFile, 'utf8'));
      if (Array.isArray(raw.apps)) {
        let m = raw.apps.find(a => (a.id || '').toLowerCase() === cleanId);
        if (m) return m;

        m = raw.apps.find(a => (a.name || '').toLowerCase() === tLower || (a.game || '').toLowerCase() === tLower);
        if (m) return m;

        m = raw.apps.find(a => a.game && tLower.includes(a.game.toLowerCase()) && a.game.length > 4);
        if (m) return m;

        m = raw.apps.find(a => a.name && tLower.includes(a.name.toLowerCase()) && a.name.length > 4);
        if (m) return m;

        m = raw.apps.find(a => (a.id && cleanId.includes(a.id.toLowerCase())) || (a.id && a.id.toLowerCase().includes(cleanId)));
        if (m) return m;
      }
    } catch (e) {
      console.warn('[findRecompApp] Erro ao ler src_recomp.json:', e.message);
    }
  }

  // 3. Verificar recomp.json
  const recompFile = path.join(SOURCES_DIR, 'recomp.json');
  if (fs.existsSync(recompFile)) {
    try {
      const raw = JSON.parse(fs.readFileSync(recompFile, 'utf8'));
      const dls = Array.isArray(raw.downloads) ? raw.downloads : [];
      let m = dls.find(d => (d.title || '').toLowerCase() === tLower || (tLower && (d.title || '').toLowerCase().includes(tLower)));
      if (m) return m;
    } catch {}
  }

  return null;
}

function getRecompDownloadUrl(app, passedUrl) {
  if (passedUrl && typeof passedUrl === 'string' && passedUrl.startsWith('http')) return passedUrl;
  if (!app) return null;

  if (app.assets && app.assets.download_url) return app.assets.download_url;
  if (app.builder_url && typeof app.builder_url === 'string' && app.builder_url.startsWith('http')) return app.builder_url;

  if (Array.isArray(app.uris) && app.uris.length > 0) {
    const archiveUri = app.uris.find(u => typeof u === 'string' && (u.endsWith('.zip') || u.endsWith('.7z') || u.endsWith('.tar.gz') || u.endsWith('.exe')));
    if (archiveUri) return archiveUri;
    if (typeof app.uris[0] === 'string' && app.uris[0].startsWith('http')) return app.uris[0];
  }

  if (app.repo && app.tag) {
    let winFile = (app.files && app.files.windows && app.files.windows.name) 
      || (app.assets && app.assets.windows ? app.assets.windows.replace(/\*/g, app.tag) : null);
    if (!winFile && app.assets && typeof app.assets.windows === 'string') {
      winFile = app.assets.windows;
    }
    if (winFile) {
      return `https://github.com/${app.repo}/releases/download/${app.tag}/${winFile}`;
    }
  }

  return null;
}

function findGameExecutable(dir, app) {
  if (!dir || !fs.existsSync(dir)) return null;

  const candidates = [];
  if (app && app.boot && app.boot.start) {
    candidates.push(path.join(dir, app.boot.start));
    candidates.push(path.join(dir, 'bin', app.boot.start));
  }

  const rjson = path.join(dir, 'recomplauncher.json');
  if (fs.existsSync(rjson)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(rjson, 'utf8'));
      if (cfg.start && cfg.start.program) {
        const progs = Array.isArray(cfg.start.program) ? cfg.start.program : [cfg.start.program];
        for (const p of progs) {
          if (p.endsWith('.exe')) {
            candidates.push(path.join(dir, p));
            candidates.push(path.join(dir, 'bin', p));
          }
        }
      }
    } catch {}
  }

  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }

  try {
    const files = fs.readdirSync(dir);
    const exes = files.filter(f => f.endsWith('.exe') && !/unins|crashpad|vcredist|setup/i.test(f));
    
    const playExe = exes.find(f => /^play\s+/i.test(f));
    if (playExe) return path.join(dir, playExe);

    if (app && (app.name || app.id)) {
      const key = (app.id || app.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const match = exes.find(f => f.toLowerCase().replace(/[^a-z0-9]/g, '').includes(key));
      if (match) return path.join(dir, match);
    }

    const nonBuilders = exes.filter(f => !/builder/i.test(f));
    if (nonBuilders.length > 0) return path.join(dir, nonBuilders[0]);
    if (exes.length > 0) return path.join(dir, exes[0]);
  } catch {}

  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const ent of entries) {
      if (ent.isDirectory() && !ent.name.startsWith('.')) {
        const subDir = path.join(dir, ent.name);
        const subFiles = fs.readdirSync(subDir);
        const subExes = subFiles.filter(f => f.endsWith('.exe') && !/unins|crashpad|vcredist|setup/i.test(f));
        if (subExes.length > 0) return path.join(subDir, subExes[0]);
      }
    }
  } catch {}

  return null;
}

async function downloadAndExtractRecompArchive(downloadUrl, finalDir, taskState) {
  taskState.phase = 'Baixando';
  taskState.details = 'Conectando ao repositório do recomp...';
  taskState.progress = 0.05;
  taskState.percent = 5;
  addLog(taskState, `A transferir pacote do motor recompilado: ${downloadUrl}`);

  const res = await fetch(downloadUrl, {
    redirect: 'follow',
    headers: { 'User-Agent': 'AZMEUS-Launcher/2.0' }
  });

  if (!res.ok) {
    throw new Error(`Falha no download (${res.status} ${res.statusText}) de: ${downloadUrl}`);
  }

  const contentLength = parseInt(res.headers.get('content-length') || '0', 10);
  const totalMB = contentLength ? (contentLength / (1024 * 1024)).toFixed(1) : '?';
  const zipPath = path.join(finalDir, '_temp_recomp_package.zip');
  const fileStream = fs.createWriteStream(zipPath);

  let downloadedBytes = 0;
  let lastUpdate = Date.now();

  const reader = res.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    fileStream.write(value);
    downloadedBytes += value.length;

    const now = Date.now();
    if (now - lastUpdate > 300) {
      lastUpdate = now;
      const downloadedMB = (downloadedBytes / (1024 * 1024)).toFixed(1);
      if (contentLength > 0) {
        const ratio = downloadedBytes / contentLength;
        taskState.progress = 0.05 + (ratio * 0.45);
        taskState.percent = Math.round(taskState.progress * 100);
        taskState.details = `A transferir motor recompilado (${downloadedMB} / ${totalMB} MB)...`;
      } else {
        taskState.percent = Math.min(48, Math.round(5 + downloadedBytes / (1024 * 1024)));
        taskState.details = `A transferir motor recompilado (${downloadedMB} MB)...`;
      }
    }
  }

  await new Promise((resolve, reject) => {
    fileStream.end((err) => err ? reject(err) : resolve());
  });

  addLog(taskState, `Download concluído com sucesso (${(downloadedBytes / (1024 * 1024)).toFixed(1)} MB).`);

  taskState.phase = 'Extraindo';
  taskState.percent = 52;
  taskState.progress = 0.52;
  taskState.details = 'A extrair pacote e preparar binários...';
  addLog(taskState, 'A descompactar arquivos para a pasta de instalação...');

  await new Promise((resolve, reject) => {
    execFile('tar', ['-xf', zipPath, '-C', finalDir], { windowsHide: true }, (err) => {
      if (err) {
        execFile('powershell.exe', [
          '-NoProfile', '-NonInteractive', '-Command',
          'Expand-Archive -LiteralPath $env:AZ_ZIP -DestinationPath $env:AZ_DEST -Force'
        ], { windowsHide: true, env: { ...process.env, AZ_ZIP: zipPath, AZ_DEST: finalDir } }, (err2) => {
          if (err2) return reject(new Error('Falha ao extrair arquivo zip: ' + (err2.message || err.message)));
          resolve();
        });
      } else {
        resolve();
      }
    });
  });

  try { fs.unlinkSync(zipPath); } catch {}

  try {
    const entries = fs.readdirSync(finalDir);
    if (entries.length === 1) {
      const singleSub = path.join(finalDir, entries[0]);
      if (fs.statSync(singleSub).isDirectory()) {
        const subFiles = fs.readdirSync(singleSub);
        for (const f of subFiles) {
          const src = path.join(singleSub, f);
          const dst = path.join(finalDir, f);
          if (!fs.existsSync(dst)) {
            fs.renameSync(src, dst);
          }
        }
        try { fs.rmdirSync(singleSub); } catch {}
      }
    }
  } catch {}

  addLog(taskState, 'Extração concluída com sucesso.');
}

function runRecompProcess(builderExe, cliArgs, finalDir, taskState) {
  return new Promise((resolve, reject) => {
    const { spawn } = require('child_process');
    const child = spawn(builderExe, cliArgs, {
      cwd: finalDir,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe']
    });

    taskState.pid = child.pid;

    const onData = (data) => {
      const text = data.toString();
      const lines = text.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const clean = trimmed.replace(/^\[STDOUT\]\s*/, '');
        addLog(taskState, clean);

        const pMatch = trimmed.match(/(?:progress|@@progress)\s+([0-9.]+)\s*(.*)/i);
        if (pMatch) {
          taskState.progress = parseFloat(pMatch[1]);
        }
        const eMatch = trimmed.match(/@@eta\s+([0-9]+)/i);
        if (eMatch) {
          taskState.eta = parseInt(eMatch[1]);
        }
        const formatted = formatRecompStatus(taskState.phase, trimmed, taskState.progress, taskState.eta);
        taskState.phase = formatted.phase;
        taskState.details = formatted.details;
        taskState.percent = formatted.percent;
        taskState.etaFormatted = formatted.etaFormatted;
      }
    };

    child.stdout.on('data', onData);
    child.stderr.on('data', onData);

    child.on('exit', (code) => {
      console.log(`[Recomp Process] Terminou com código: ${code}`);
      resolve(code);
    });

    child.on('error', (err) => {
      reject(err);
    });
  });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function loadSources() {
  if (!fs.existsSync(SOURCES_FILE)) {
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(SOURCES_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function saveSources(sources) {
  fs.writeFileSync(SOURCES_FILE, JSON.stringify(sources, null, 2), 'utf8');
}

const COMMUNITY_RECOMPS = [
  {
    id: 'longshot',
    name: 'Longshot PC Recomp',
    game: 'The Legend of Zelda: Ocarina of Time',
    origin: 'n64',
    repo: 'MagicBeanDev/Longshot',
    version: '1.2.0',
    released: '2026-11-15',
    size: '45 MB',
    downloads: 485000,
    stars: 8420,
    blurb: 'Ocarina of Time as a native PC recompilation: 60/120+ FPS, ultrawide, 4K rendering, Gyro aiming and modern controller support.',
    description: 'Longshot is a native PC recompilation of The Legend of Zelda: Ocarina of Time developed by Team MagicBean. Features ultra-smooth 60/120+ FPS, ultrawide displays, instant shader caching, modern gamepad controls with gyro aiming, and an automated setup wizard using your legally dumped ROM.',
    needs: 'Your own copy of The Legend of Zelda: Ocarina of Time (.z64, .n64, .wad, or legal Switch dump).',
    credits: 'Team MagicBean, Hookshot contributors, Zelda64Recomp team',
    author: 'MagicBeanDev',
    icon: 'https://cdn2.steamgriddb.com/thumb/f711cc70dbdab88f32389ec84e56a242.jpg',
    cover: 'https://cdn2.steamgriddb.com/thumb/f711cc70dbdab88f32389ec84e56a242.jpg',
    hero: 'https://cdn2.steamgriddb.com/hero/f3d0c38aba71c170a70fc61c71db4e6f.png',
    logo: 'https://cdn2.steamgriddb.com/logo/e440113dde9d989caff2c0f405ad1334.png',
    systems: ['windows', 'linux'],
    assets: {
      windows: 'LongshotBuilder-nightly-*-windows-x64.zip',
      download_url: 'https://git.magicbean.dev/MagicBeanDev/Longshot/releases/download/nightly-695-96caf2f2/LongshotBuilder-nightly-695-96caf2f2-windows-x64.zip'
    },
    tags: ['High FPS', 'Widescreen', 'Native Recomp', 'Gyro', 'HD Textures', 'Ocarina of Time', 'Longshot', 'Zelda'],
    features: [
      'Native PC 60/120/144+ FPS gameplay',
      'Ultrawide and 4K resolution support',
      'Modern gamepad with dual-analog camera control and Gyro aiming',
      'Vulkan backend with zero emulation latency',
      'Automated setup from original ROM dump'
    ],
    genre: 'adventure',
    about: {
      name: 'The Legend of Zelda: Ocarina of Time',
      rating: 99
    },
    boot: {
      kind: 'portable',
      start: 'Longshot.exe',
      start_is: 'game',
      files: {
        what: 'Your Ocarina of Time ROM: North American or European .z64 or .n64 file.'
      }
    },
    launcher: {
      format: 1,
      name: 'Longshot',
      game: {
        kind: 'iso_or_folder',
        label: 'Your copy of The Legend of Zelda: Ocarina of Time (.z64 / .n64 ROM file)'
      }
    }
  },
  {
    id: 'hookshot',
    name: 'Hookshot PC Recomp',
    game: 'The Legend of Zelda: Ocarina of Time',
    origin: 'n64',
    repo: 'NotRexed/Hookshot',
    version: '1.0.4',
    size: '42 MB',
    downloads: 320000,
    stars: 5600,
    blurb: 'Original Hookshot static recompilation of Ocarina of Time for PC.',
    description: 'Hookshot is the pioneering static recompilation project that brought The Legend of Zelda: Ocarina of Time natively to modern PCs.',
    needs: 'Your own copy of The Legend of Zelda: Ocarina of Time (.z64 or .n64 ROM).',
    author: 'NotRexed',
    icon: 'https://cdn2.steamgriddb.com/thumb/f711cc70dbdab88f32389ec84e56a242.jpg',
    cover: 'https://cdn2.steamgriddb.com/thumb/f711cc70dbdab88f32389ec84e56a242.jpg',
    hero: 'https://cdn2.steamgriddb.com/hero/f3d0c38aba71c170a70fc61c71db4e6f.png',
    logo: 'https://cdn2.steamgriddb.com/logo/e440113dde9d989caff2c0f405ad1334.png',
    systems: ['windows', 'linux'],
    assets: {
      windows: 'Hookshot-*-Windows.zip',
      download_url: 'https://github.com/NotRexed/Hookshot/releases/latest'
    },
    tags: ['High FPS', 'Widescreen', 'Native Recomp', 'Ocarina of Time', 'Hookshot'],
    genre: 'adventure',
    about: { name: 'The Legend of Zelda: Ocarina of Time', rating: 98 },
    boot: { kind: 'portable', start: 'Hookshot.exe', start_is: 'game' },
    launcher: { name: 'Hookshot' }
  }
];

function extractDownloadsFromRawJson(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.downloads)) return raw.downloads;
  if (Array.isArray(raw.games)) return raw.games;
  if (Array.isArray(raw.items)) return raw.items;
  if (Array.isArray(raw.data)) return raw.data;
  if (Array.isArray(raw.list)) return raw.list;
  if (Array.isArray(raw.torrents)) return raw.torrents;
  if (Array.isArray(raw.apps)) {
    let apps = raw.apps.slice();
    for (const extra of COMMUNITY_RECOMPS) {
      if (!apps.some(a => a.id === extra.id || (a.name && a.name.toLowerCase().includes(extra.id)))) {
        apps.unshift(extra);
      }
    }
    return apps.map((app, idx) => {
      const title = app.game && app.name ? `${app.game} (${app.name})` : (app.name || app.game || app.id || 'Recomp Game');
      const uris = [];
      if (app.assets && app.assets.download_url) {
        uris.push(app.assets.download_url);
      }
      if (app.repo && app.tag && app.assets && app.assets.windows) {
        const winFile = app.assets.windows.replace(/\*/g, app.tag);
        uris.push(`https://github.com/${app.repo}/releases/download/${app.tag}/${winFile}`);
      }
      if (app.repo) {
        uris.push(`https://github.com/${app.repo}/releases/latest`);
        uris.push(`https://github.com/${app.repo}`);
      }
      const coverUrl = app.cover || app.hero || app.icon || null;
      let rating = 4.8;
      if (app.about && typeof app.about.rating === 'number') {
        rating = parseFloat((app.about.rating / 20).toFixed(1));
      } else if (app.stars) {
        rating = Math.min(5.0, parseFloat((4.0 + (app.stars / 5000)).toFixed(1)));
      }
      const rawDownloads = app.downloads || (app.stars ? app.stars * 20 : 1500);
      // Equilibrar recompilações para 12.000 - 25.000 (não eclipsando os blockbusters AAA)
      const popularity = Math.min(25000, Math.max(12000, Math.round(rawDownloads / 10) + 12000));
      const genre = app.genre || (app.about && app.about.genres ? app.about.genres[0] : 'Recomp');

      const needsRom = !!(app.needs || (app.boot && app.boot.files) || (app.launcher && app.launcher.game));
      const romReqs = app.needs || (app.boot && app.boot.files ? app.boot.files.what : null) || 'Requires original game dump / ROM file to extract legal game assets.';
      const builderUrl = (app.assets && app.assets.download_url) ? app.assets.download_url : (uris.length > 0 ? uris[0] : null);

      return {
        id: app.id || `recomp_${idx}`,
        title: title,
        name: title,
        uris: uris,
        platform: 'recomp',
        is_recomp: true,
        needs_rom: needsRom,
        rom_requirements: romReqs,
        boot: app.boot || (app.launcher ? app.launcher.game : null),
        builder_url: builderUrl,
        coverUrl: coverUrl,
        posterUrl: coverUrl,
        bannerUrl: app.hero || null,
        logoUrl: app.logo || null,
        fileSize: app.size || (needsRom ? 'PC Recomp' : 'Native PC'),
        uploadDate: app.released || app.added || '2025',
        year: app.released ? parseInt(app.released.slice(0, 4), 10) : (app.about && app.about.released ? parseInt(app.about.released.slice(0, 4), 10) : 2024),
        rating: rating,
        popularity: popularity,
        genre: genre,
        descriptionHtml: app.blurb || (app.about ? app.about.summary : '') || 'Native PC recompilation project.',
        sourceName: 'RecompLauncher Hub',
        sourceType: 'direct'
      };
    });
  }
  return [];
}

function detectGenre(title, tags) {
  const text = ((title || '') + ' ' + (tags || []).join(' ')).toLowerCase();
  if (text.includes('rpg') || text.includes('role-playing') || text.includes('fantasy') || text.includes('souls') || text.includes('witcher') || text.includes('elder scrolls') || text.includes('fallout') || text.includes('final fantasy')) return 'RPG';
  if (text.includes('shooter') || text.includes('fps') || text.includes('tiro') || text.includes('call of duty') || text.includes('battlefield') || text.includes('doom') || text.includes('sniper') || text.includes('counter-strike') || text.includes('halo')) return 'Tiro / FPS';
  if (text.includes('racing') || text.includes('corrida') || text.includes('forza') || text.includes('need for speed') || text.includes('gran turismo') || text.includes('grid') || text.includes('f1') || text.includes('moto') || text.includes('rally')) return 'Corrida';
  if (text.includes('fighting') || text.includes('luta') || text.includes('mortal kombat') || text.includes('tekken') || text.includes('street fighter') || text.includes('smash') || text.includes('ufc') || text.includes('guilty')) return 'Luta';
  if (text.includes('horror') || text.includes('terror') || text.includes('resident evil') || text.includes('silent hill') || text.includes('dead space') || text.includes('outlast') || text.includes('amnesia') || text.includes('fnaf')) return 'Terror';
  if (text.includes('strategy') || text.includes('estratégia') || text.includes('estrategia') || text.includes('civilization') || text.includes('age of') || text.includes('total war') || text.includes('starcraft') || text.includes('warcraft') || text.includes('tactics')) return 'Estratégia';
  if (text.includes('platform') || text.includes('plataforma') || text.includes('mario') || text.includes('sonic') || text.includes('crash') || text.includes('spyro') || text.includes('rayman') || text.includes('donkey kong')) return 'Plataforma';
  if (text.includes('sports') || text.includes('esportes') || text.includes('fifa') || text.includes('pes') || text.includes('ea sports fc') || text.includes('nba') || text.includes('nfl') || text.includes('wwe') || text.includes('tennis')) return 'Esportes';
  if (text.includes('simulator') || text.includes('simulation') || text.includes('simulador') || text.includes('simulação') || text.includes('simulacao') || text.includes('flight') || text.includes('euro truck') || text.includes('farming') || text.includes('the sims')) return 'Simulação';
  if (text.includes('adventure') || text.includes('aventura') || text.includes('tomb raider') || text.includes('uncharted') || text.includes('zelda') || text.includes('assassin') || text.includes('batman') || text.includes('spider-man') || text.includes('god of war')) return 'Aventura';
  if (text.includes('puzzle') || text.includes('quebra-cabeça') || text.includes('tetris') || text.includes('portal') || text.includes('witness')) return 'Quebra-Cabeça';
  return 'Ação';
}

function extractYear(title, dateStr) {
  if (title) {
    const match = title.match(/\b(19[89]\d|20[0-2]\d)\b/);
    if (match) {
      const y = parseInt(match[1], 10);
      if (y >= 1980 && y <= 2026) return y;
    }
  }
  if (dateStr) {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      if (y >= 1980 && y <= 2026) return y;
    }
  }
  return 2020;
}

const BLOCKBUSTER_RULES = [
  { regex: /\b(grand theft auto\s*(v|iv|5|4|san andreas|vice city)|gta\s*(v|iv|5|4|san andreas|vice city))\b/i, score: 99500 },
  { regex: /\b(cyberpunk\s*2077|phantom liberty)\b/i, score: 98900 },
  { regex: /\b(red dead redemption|rdr\s*2)\b/i, score: 98400 },
  { regex: /\b(elden ring|shadow of the erdtree)\b/i, score: 97800 },
  { regex: /\b(the witcher\s*3|witcher\s*3|wild hunt)\b/i, score: 97200 },
  { regex: /\b(god of war|ragnarok)\b/i, score: 96800 },
  { regex: /\b(baldur'?s gate\s*3)\b/i, score: 96400 },
  { regex: /\b(black myth\s*:\s*wukong|black myth wukong)\b/i, score: 96000 },
  { regex: /\b(marvel'?s spider-man|spider-man\s*(remastered|miles morales|2))\b/i, score: 95500 },
  { regex: /\b(the last of us\s*(part\s*(i|1|ii|2))?)\b/i, score: 95000 },
  { regex: /\b(hogwarts legacy)\b/i, score: 94500 },
  { regex: /\b(resident evil\s*(4|village|2|7|biohazard|3|remake))\b/i, score: 94000 },
  { regex: /\b(ghost of tsushima)\b/i, score: 93500 },
  { regex: /\b(horizon (forbidden west|zero dawn))\b/i, score: 93000 },
  { regex: /\b(forza horizon\s*(5|4))\b/i, score: 92500 },
  { regex: /\b(monster hunter\s*(world|wilds|rise))\b/i, score: 92000 },
  { regex: /\b(dark souls\s*(3|iii|remastered)|bloodborne|sekiro)\b/i, score: 91500 },
  { regex: /\b(fallout\s*(4|new vegas)|skyrim|starfield)\b/i, score: 91000 },
  { regex: /\b(call of duty|modern warfare|black ops|warzone)\b/i, score: 90500 },
  { regex: /\b(doom eternal|doom\s*2016)\b/i, score: 90000 },
  { regex: /\b(assassin'?s creed\s*(valhalla|odyssey|mirage|origins|black flag))\b/i, score: 89500 },
  { regex: /\b(minecraft)\b/i, score: 89000 },
  { regex: /\b(ea sports fc|fifa\s*(23|24|22|21))\b/i, score: 88500 },
  { regex: /\b(batman\s*(arkham knight|arkham city))\b/i, score: 88000 },
  { regex: /\b(need for speed\s*(unbound|heat|most wanted))\b/i, score: 87500 },
  { regex: /\b(final fantasy\s*(vii|remake|rebirth|xvi|xv))\b/i, score: 87000 },
  { regex: /\b(silent hill\s*2)\b/i, score: 86500 },
  { regex: /\b(half-life\s*(2|alyx))\b/i, score: 86000 },
  { regex: /\b(devil may cry\s*5|dmc\s*5)\b/i, score: 85500 },
  { regex: /\b(tekken\s*8|street fighter\s*6|mortal kombat\s*(1|11))\b/i, score: 85000 },
  { regex: /\b(persona\s*(5|3 reload))\b/i, score: 84500 },
  { regex: /\b(helldivers\s*2)\b/i, score: 84000 },
  { regex: /\b(palworld)\b/i, score: 83500 },
  { regex: /\b(s\.?t\.?a\.?l\.?k\.?e\.?r\.?\s*2)\b/i, score: 83000 },
  { regex: /\b(death stranding)\b/i, score: 82500 },
  { regex: /\b(alan wake\s*2)\b/i, score: 82000 },
  { regex: /\b(lies of p)\b/i, score: 81500 },
  { regex: /\b(dragon'?s dogma\s*2)\b/i, score: 81000 },
  { regex: /\b(kingdom come\s*deliverance)\b/i, score: 80500 },
  { regex: /\b(mass effect\s*(legendary|andromeda))\b/i, score: 80000 },
  { regex: /\b(halo\s*(infinite|master chief))\b/i, score: 79500 },
  { regex: /\b(uncharted\s*legacy of thieves)\b/i, score: 79000 },
  { regex: /\b(tomb raider|shadow of the tomb raider)\b/i, score: 78500 },
  { regex: /\b(far cry\s*(6|5|4|3))\b/i, score: 78000 },
  { regex: /\b(dying light\s*(2|following))\b/i, score: 77500 },
  { regex: /\b(dead space\s*remake|dead space)\b/i, score: 77000 },
  { regex: /\b(star wars jedi\s*(survivor|fallen order))\b/i, score: 76500 },
  { regex: /\b(it takes two)\b/i, score: 76000 },
  { regex: /\b(hollow knight)\b/i, score: 75500 },
  { regex: /\b(cuphead)\b/i, score: 75000 }
];

function calculateDeterministicPopularity(title, sizeStr, sourceName) {
  let hash = 0;
  const str = (title || '') + (sourceName || '') + (sizeStr || '');
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) & 0xffffffff;
  }
  const positive = Math.abs(hash);

  for (const b of BLOCKBUSTER_RULES) {
    if (b.regex.test(title || '')) {
      return b.score + (positive % 300);
    }
  }

  let sizeBonus = 0;
  if (/(\d+)\s*gb/i.test(sizeStr || '')) {
    const gb = parseFloat(sizeStr);
    if (gb > 40) sizeBonus = 15000;
    else if (gb > 15) sizeBonus = 8000;
    else if (gb > 5) sizeBonus = 3000;
  }

  return 1000 + sizeBonus + (positive % 5000);
}

function calculateDeterministicRating(title) {
  let hash = 0;
  for (let i = 0; i < (title || '').length; i++) {
    hash = (hash * 37 + title.charCodeAt(i)) & 0xffffffff;
  }
  const score = 3.8 + (Math.abs(hash) % 13) * 0.1;
  return Math.min(5.0, parseFloat(score.toFixed(1)));
}

function normalizeGame(item, sourceId, sourceName, indexInSource = 0) {
  let uris = [];
  if (Array.isArray(item.uris)) uris = item.uris;
  else if (Array.isArray(item.magnets)) uris = item.magnets;
  else if (Array.isArray(item.links)) uris = item.links;
  else if (item.uri) uris = [item.uri];
  else if (item.magnet) uris = [item.magnet];
  else if (item.link) uris = [item.link];
  else if (item.url) uris = [item.url];
  uris = uris.filter(Boolean);

  const primaryUri = uris[0] || '';
  const hashMatch = primaryUri.match(/urn:btih:([a-fA-F0-9]{32,40})/i);
  const hash = hashMatch ? hashMatch[1].toUpperCase() : '';
  const stableId = hash ? `${sourceId}_${hash}` : (item.id ? `${sourceId}_${item.id}` : `${sourceId}_${indexInSource}`);

  const rawTitle = item.title || item.name || item.game || 'Sem título';
  const lowerTitle = rawTitle.toLowerCase();
  const lowerSource = (sourceName || '').toLowerCase();

  let platform = (item.platform || item.console || item.category || '').toLowerCase().trim();
  const isRecomp = lowerSource.includes('recomp') ||
                   platform === 'recomp' ||
                   lowerTitle.includes('recompiled') ||
                   lowerTitle.includes('ship of harkinian') ||
                   lowerTitle.includes('opengoal');

  if (isRecomp) {
    platform = 'recomp';
  } else if (!platform || platform === 'outros' || platform === 'undefined') {
    if (lowerTitle.includes('[ps1]') || lowerTitle.includes('(ps1)')) platform = 'ps1';
    else if (lowerTitle.includes('[ps2]') || lowerTitle.includes('(ps2)')) platform = 'ps2';
    else if (lowerTitle.includes('[ps3]') || lowerTitle.includes('(ps3)')) platform = 'ps3';
    else if (lowerTitle.includes('[ps4]') || lowerTitle.includes('(ps4)')) platform = 'ps4';
    else if (lowerTitle.includes('[psp]') || lowerTitle.includes('(psp)')) platform = 'psp';
    else if (lowerTitle.includes('[switch]') || lowerTitle.includes('(switch)')) platform = 'switch';
    else if (lowerTitle.includes('[wii]') || lowerTitle.includes('(wii)')) platform = 'wii';
    else if (lowerTitle.includes('[gamecube]') || lowerTitle.includes('(gamecube)') || lowerTitle.includes('[gc]')) platform = 'gamecube';
    else if (lowerTitle.includes('[n64]') || lowerTitle.includes('(n64)')) platform = 'n64';
    else if (lowerTitle.includes('[snes]') || lowerTitle.includes('(snes)')) platform = 'snes';
    else if (lowerTitle.includes('[gba]') || lowerTitle.includes('(gba)')) platform = 'gba';
    else if (lowerTitle.includes('[nds]') || lowerTitle.includes('(nds)')) platform = 'nds';
    else if (lowerTitle.includes('[3ds]') || lowerTitle.includes('(3ds)')) platform = '3ds';
    else if (lowerTitle.includes('[xbox]') || lowerTitle.includes('(xbox)')) platform = 'xbox';
    else if (lowerTitle.includes('[xbox 360]') || lowerTitle.includes('(xbox 360)') || lowerTitle.includes('[x360]')) platform = 'xbox360';
    else platform = 'pc';
  }

  const uploadDate = item.uploadDate || item.date || item.created_at || new Date().toISOString();
  const fileSize = item.fileSize || item.size || '0 B';
  const year = item.year || extractYear(rawTitle, uploadDate);
  const genre = item.genre || detectGenre(rawTitle, item.tags);
  const popularity = typeof item.popularity === 'number' ? item.popularity : calculateDeterministicPopularity(rawTitle, fileSize, sourceName);
  const rating = typeof item.rating === 'number' ? item.rating : calculateDeterministicRating(rawTitle);
  const cleanTitle = cleanTitleForSearch(rawTitle);
  const coverUrl = item.coverUrl || item.posterUrl || item.cover || coversCache[rawTitle] || (cleanTitle ? coversCache[cleanTitle] : null) || null;
  const bannerUrl = item.bannerUrl || item.hero || heroesCache[rawTitle] || (cleanTitle ? heroesCache[cleanTitle] : null) || null;

  return {
    id: stableId,
    title: rawTitle,
    uris: uris,
    uploadDate: uploadDate,
    fileSize: fileSize,
    platform: platform,
    is_recomp: isRecomp,
    needs_rom: !!(item.needs_rom || isRecomp),
    rom_requirements: item.rom_requirements || (isRecomp ? 'Requer ficheiro original / ROM legal do jogo para extração.' : null),
    builder_url: item.builder_url || (uris.length > 0 ? uris[0] : null),
    boot: item.boot || null,
    repo: item.repo || null,
    year: year,
    genre: genre,
    popularity: popularity,
    rating: rating,
    coverUrl: coverUrl,
    bannerUrl: bannerUrl,
    descriptionHtml: item.descriptionHtml || item.description || (item.url ? `<a href="${item.url}">Link</a>` : ''),
    sourceId: sourceId,
    sourceName: sourceName
  };
}

let combinedDownloadsCount = 0;
let combinedJsonBuffer = null;
let combinedGzipBuffer = null;

function regenerateCombinedData() {
  const sources = loadSources();
  const allDownloads = [];

  for (const source of sources) {
    if (!source.enabled) continue;
    const filePath = path.join(SOURCES_DIR, source.fileName);
    if (fs.existsSync(filePath)) {
      try {
        const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        const items = extractDownloadsFromRawJson(raw);
        items.forEach((item, idx) => {
          allDownloads.push(normalizeGame(item, source.id, source.name, idx));
        });
      } catch (err) {
        console.error(`[Data Merge] Erro ao processar arquivo da fonte ${source.name}:`, err);
      }
    }
  }

  const combined = {
    name: 'GameLinker Combined Vault',
    sources: sources,
    downloads: allDownloads
  };

  combinedDownloadsCount = allDownloads.length;
  const jsonBuf = Buffer.from(JSON.stringify(combined), 'utf8');
  try {
    combinedGzipBuffer = zlib.gzipSync(jsonBuf, { level: 1 });
    combinedJsonBuffer = null;
  } catch {
    combinedGzipBuffer = null;
    combinedJsonBuffer = jsonBuf;
  }
  fs.promises.writeFile(COMBINED_FILE, jsonBuf).catch(e => console.error('[Combined Save Error]', e.message));
  console.log(`[Data Merge] Catálogo atualizado: ${sources.filter(s => s.enabled).length} fontes ativas, ${allDownloads.length} jogos totais.`);
  return { name: combined.name, sources, downloadsCount: combinedDownloadsCount, downloads: { length: combinedDownloadsCount } };
}

function ensureCombinedDataReadyOnBoot() {
  try {
    if (!fs.existsSync(COMBINED_FILE)) return regenerateCombinedData();
    const combinedStat = fs.statSync(COMBINED_FILE);
    if (combinedStat.size < 32) return regenerateCombinedData();
    const sources = loadSources();
    const sourcesStat = fs.existsSync(SOURCES_FILE) ? fs.statSync(SOURCES_FILE) : null;
    if (sourcesStat && sourcesStat.mtimeMs > combinedStat.mtimeMs) {
      return regenerateCombinedData();
    }
    for (const s of sources) {
      if (!s.enabled || !s.fileName) continue;
      const fp = path.join(SOURCES_DIR, s.fileName);
      if (!fs.existsSync(fp) || fs.statSync(fp).mtimeMs > combinedStat.mtimeMs) {
        return regenerateCombinedData();
      }
    }
    const rawBuf = fs.readFileSync(COMBINED_FILE);
    try {
      combinedGzipBuffer = zlib.gzipSync(rawBuf, { level: 1 });
      combinedJsonBuffer = null;
    } catch {
      combinedGzipBuffer = null;
      combinedJsonBuffer = rawBuf;
    }
    combinedDownloadsCount = sources.filter(s => s.enabled).reduce((sum, s) => sum + (Number(s.itemCount || s.gameCount) || 0), 0);
    console.log(`[Fast Boot] rt_ps.json atualizado (${sources.filter(s => s.enabled).length} fontes ativas, ~${combinedDownloadsCount} entradas).`);
    return { sources, downloadsCount: combinedDownloadsCount, downloads: { length: combinedDownloadsCount } };
  } catch {
    return regenerateCombinedData();
  }
}

function getCombinedData() {
  if (combinedGzipBuffer) {
    try { return JSON.parse(zlib.gunzipSync(combinedGzipBuffer).toString('utf8')); } catch {}
  }
  if (combinedJsonBuffer) {
    try { return JSON.parse(combinedJsonBuffer.toString('utf8')); } catch {}
  }
  if (fs.existsSync(COMBINED_FILE)) {
    try {
      const rawBuf = fs.readFileSync(COMBINED_FILE);
      try {
        combinedGzipBuffer = zlib.gzipSync(rawBuf, { level: 1 });
        combinedJsonBuffer = null;
      } catch {
        combinedJsonBuffer = rawBuf;
      }
      const parsed = JSON.parse(rawBuf.toString('utf8'));
      combinedDownloadsCount = Array.isArray(parsed.downloads) ? parsed.downloads.length : 0;
      return parsed;
    } catch (e) {
      console.error('[Combined Data Read Error]', e.message);
    }
  }
  return { name: 'GameLinker Combined Vault', sources: [], downloads: [] };
}

function cleanTitleForSearch(title) {
  if (!title) return '';
  let cleaned = title;
  cleaned = cleaned.replace(/\.(iso|bin|cue|rar|zip|7z|nsp|xci|pkg|cso|chd|wbfs|rvz|torrent)$/i, '');
  cleaned = cleaned.replace(/\[.*?\]/g, ' ');
  cleaned = cleaned.replace(/\(.*?\)/g, ' ');
  if (cleaned.includes(' / ') || cleaned.includes(' | ')) {
    const parts = cleaned.split(/\s*[\/\|]\s*/).map(p => p.trim()).filter(Boolean);
    parts.sort((a, b) => b.length - a.length);
    cleaned = parts[0] || cleaned;
  }
  cleaned = cleaned.replace(/\bfree download\b/gi, ' ');
  cleaned = cleaned.replace(/\b(repack|rip|dodi|fitgirl|xatab|kaoskrew|tinyrepack|decepticon|fpkg|folder|cdda fix|steamrip(?:\s*\.?\s*com)?|elamigos|codex|skidrow|reloaded|rune|tenoke|goldberg)\b/gi, ' ');
  cleaned = cleaned.replace(/[\u0400-\u04FF]+/gu, ' ');
  cleaned = cleaned.replace(/\bv\.?\s*\d+(\.\d+)*\b/gi, ' ');
  cleaned = cleaned.replace(/\bbuild\s*\d+\b/gi, ' ');
  cleaned = cleaned.replace(/\b(portugu[eê]s|pt-br|usa|eur|jpn|rus|eng|update|dlc|steam|direct|crack|empress|goldberg|nonpdrm|ntsc|pal|multi\d*)\b/gi, ' ');
  cleaned = cleaned.replace(/[:\-_—–\.\,\'\"\\\/\|]+/g, ' ');
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  return cleaned || title;
}

const STUDIO_NOISE_TOKENS = new Set(['disney', 'disneys', 'pixar', 'dreamworks', 'nickelodeon', 'marvel', 'marvels', 'cartoon', 'network', 'warner', 'bros']);

function stripStudioPrefixForArt(title) {
  if (!title) return '';
  let out = String(title)
    .replace(/\bdisney\s*[•\-]?\s*pixar\b/gi, ' ')
    .replace(/\bdisney['’]?s\b/gi, ' ')
    .replace(/\bdisney\b/gi, ' ')
    .replace(/\bpixar\b/gi, ' ')
    .replace(/\bdreamworks['’]?s?\b/gi, ' ')
    .replace(/\bnickelodeon['’]?s?\b/gi, ' ')
    .replace(/\bmarvel['’]?s?\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return out.length >= 2 ? out : title;
}

function getCoreTitleTokens(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[•·:\-_—–\.,'’"\\\/\|]+/g, ' ')
    .split(/\s+/)
    .filter(w => w && w.length >= 2 && !STUDIO_NOISE_TOKENS.has(w) && !['the', 'and', 'of', 'game', 'video', 'edition'].includes(w));
}

function buildArtSearchQueries(cleanTitle) {
  const queries = [];
  const pushUnique = (q) => {
    const t = String(q || '').trim();
    if (t && !queries.includes(t)) queries.push(t);
  };
  const stripped = stripStudioPrefixForArt(cleanTitle);
  if (stripped && stripped.toLowerCase() !== cleanTitle.toLowerCase()) {
    pushUnique(stripped);
  }
  pushUnique(cleanTitle);
  if (/\s&\s/.test(stripped || cleanTitle)) {
    pushUnique((stripped || cleanTitle).replace(/\s&\s/g, ' and '));
  } else if (/\sand\s/i.test(stripped || cleanTitle)) {
    pushUnique((stripped || cleanTitle).replace(/\sand\s/gi, ' & '));
  }
  const words = (stripped || cleanTitle).split(/\s+/).filter(Boolean);
  if (words.length > 3) {
    pushUnique(words.slice(0, 3).join(' '));
  }
  return queries;
}

function scoreArtCandidateName(candidateName, referenceTitle) {
  const candTokens = getCoreTitleTokens(candidateName);
  const refTokens = getCoreTitleTokens(referenceTitle);
  if (refTokens.length === 0) return candTokens.length > 0 ? 1 : 0;
  let overlap = 0;
  for (const rt of refTokens) {
    if (candTokens.some(ct => ct === rt || (rt.length >= 4 && ct.includes(rt)) || (ct.length >= 4 && rt.includes(ct)))) {
      overlap++;
    }
  }
  if (overlap === 0) return -1;
  if (refTokens.length >= 2 && overlap < Math.ceil(refTokens.length * 0.6)) return -1;
  const candNorm = candTokens.join(' ');
  const refNorm = refTokens.join(' ');
  const exactBonus = candNorm === refNorm ? 12 : 0;
  return exactBonus + (overlap * 3) - Math.abs(candTokens.length - refTokens.length) * 0.8;
}

async function searchSteamGridDB(gameName, apiKey) {
  if (!apiKey || !gameName) return null;
  const queries = buildArtSearchQueries(gameName);
  for (const q of queries) {
    const url = `https://www.steamgriddb.com/api/v2/search/autocomplete/${encodeURIComponent(q)}`;
    const res = await fetch(url, { headers: { 'Authorization': `Bearer ${apiKey}` } });
    if (!res.ok) continue;
    const data = await res.json();
    if (!data.success || !Array.isArray(data.data) || data.data.length === 0) continue;

    let bestItem = null;
    let bestScore = -1;
    for (const item of data.data) {
      const s = scoreArtCandidateName(item.name || '', gameName);
      if (s > bestScore) {
        bestScore = s;
        bestItem = item;
      }
    }
    if (bestItem && bestScore > 0) return bestItem.id;
  }
  return null;
}

async function searchSteamStoreAppId(cleanTitle) {
  const queries = buildArtSearchQueries(cleanTitle);
  for (const q of queries) {
    try {
      const sUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&l=english&cc=US`;
      const sRes = await fetch(sUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!sRes.ok) continue;
      const sData = await sRes.json();
      if (!Array.isArray(sData.items) || sData.items.length === 0) continue;
      let best = null;
      let bestScore = -1;
      for (const it of sData.items) {
        const s = scoreArtCandidateName(it.name || '', cleanTitle);
        if (s > bestScore) {
          bestScore = s;
          best = it;
        }
      }
      if (best && bestScore > 0) return best.id;
    } catch {}
  }
  return null;
}

async function getSteamGridDBCover(gameId, apiKey) {
  if (!apiKey) return null;
  const url = `https://www.steamgriddb.com/api/v2/grids/game/${gameId}`;
  const res = await fetch(url, { headers: { 'Authorization': `Bearer ${apiKey}` } });
  if (!res.ok) return null;
  const data = await res.json();
  if (data.success && data.data && data.data.length > 0) {
    const vertical = data.data.find(g => (g.width === 600 && g.height === 900) || (g.height > g.width));
    return (vertical || data.data[0]).url;
  }
  return null;
}

async function getSteamGridDBHero(gameId, apiKey) {
  if (!apiKey) return null;
  const url = `https://www.steamgriddb.com/api/v2/heroes/game/${gameId}`;
  const res = await fetch(url, { headers: { 'Authorization': `Bearer ${apiKey}` } });
  if (!res.ok) return null;
  const data = await res.json();
  if (data.success && Array.isArray(data.data) && data.data.length > 0) {
    return data.data[0].url;
  }
  return null;
}

async function getSteamGridDBLogo(gameId, apiKey) {
  if (!apiKey) return null;
  const url = `https://www.steamgriddb.com/api/v2/logos/game/${gameId}`;
  const res = await fetch(url, { headers: { 'Authorization': `Bearer ${apiKey}` } });
  if (!res.ok) return null;
  const data = await res.json();
  if (data.success && Array.isArray(data.data) && data.data.length > 0) {
    return data.data[0].url;
  }
  return null;
}

async function searchDuckDuckGoImage(query) {
  try {
    const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query + ' video game cover art')}`;
    const res = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
      }
    });
    if (!res.ok) return null;
    const html = await res.text();
    const match = html.match(/src="(https?:\/\/external-content\.duckduckgo\.com\/iu\/\?u=[^"]+)"/i);
    return match ? match[1].replace(/&amp;/g, '&') : null;
  } catch {
    return null;
  }
}

async function fetchGameCover(rawTitle) {
  const cleanTitle = cleanTitleForSearch(rawTitle);
  if (!cleanTitle) return null;
  const cached = coversCache[cleanTitle] || coversCache[rawTitle] || coversCache[cleanTitle.toLowerCase()];
  if (cached) {
    if (typeof cached === 'string') return cached;
    if (typeof cached === 'object' && cached.url) return cached.url;
  }

  const apiKey = getSteamGridApiKey();

  let coverUrl = null;
  if (apiKey) {
    try {
      const sgdbId = await searchSteamGridDB(cleanTitle, apiKey);
      if (sgdbId) coverUrl = await getSteamGridDBCover(sgdbId, apiKey);
    } catch (e) {
      console.warn(`[SteamGridDB Error for "${cleanTitle}"]: ${e.message}`);
    }
  }

  // Steam Store fallback search
  if (!coverUrl) {
    const appId = await searchSteamStoreAppId(cleanTitle);
    if (appId) {
      coverUrl = `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_600x900_2x.jpg`;
    }
  }

  if (!coverUrl) {
    try { coverUrl = await searchDuckDuckGoImage(cleanTitle); } catch {}
  }

  if (coverUrl) {
    coversCache[cleanTitle] = coverUrl;
    coversCache[rawTitle] = coverUrl;
    saveCoversCache();
  }
  return coverUrl;
}

async function getSteamGridDBIcon(gameId, apiKey) {
  const url = `https://www.steamgriddb.com/api/v2/icons/game/${gameId}`;
  const res = await fetch(url, { headers: { 'Authorization': `Bearer ${apiKey}` } });
  if (!res.ok) return null;
  const data = await res.json();
  if (data.success && Array.isArray(data.data) && data.data.length > 0) {
    const preferred = data.data.find(i => !String(i.mime || '').includes('svg')) || data.data[0];
    return preferred.url || preferred.thumb || null;
  }
  return null;
}

async function fetchGameIcon(rawTitle) {
  const cleanTitle = cleanTitleForSearch(rawTitle);
  if (!cleanTitle) return null;
  const cached = iconsCache[cleanTitle] || iconsCache[rawTitle] || iconsCache[cleanTitle.toLowerCase()];
  if (cached) {
    if (typeof cached === 'string') return cached;
    if (typeof cached === 'object' && cached.url) return cached.url;
  }

  const apiKey = getSteamGridApiKey();
  let iconUrl = null;
  if (apiKey) {
    try {
      const sgdbId = await searchSteamGridDB(cleanTitle, apiKey);
      if (sgdbId) iconUrl = await getSteamGridDBIcon(sgdbId, apiKey);
    } catch (e) {
      console.warn(`[SteamGridDB Icon Error for "${cleanTitle}"]: ${e.message}`);
    }
  }
  if (iconUrl) {
    iconsCache[cleanTitle] = iconUrl;
    iconsCache[rawTitle] = iconUrl;
    saveIconsCache();
  }
  return iconUrl;
}

async function fetchGameHero(rawTitle) {
  const cleanTitle = cleanTitleForSearch(rawTitle);
  if (!cleanTitle) return null;
  const cached = heroesCache[cleanTitle] || heroesCache[rawTitle] || heroesCache[cleanTitle.toLowerCase()];
  if (cached) {
    if (typeof cached === 'string') return cached;
    if (typeof cached === 'object' && cached.url) return cached.url;
  }

  const apiKey = getSteamGridApiKey();

  let heroUrl = null;
  if (apiKey) {
    try {
      const sgdbId = await searchSteamGridDB(cleanTitle, apiKey);
      if (sgdbId) heroUrl = await getSteamGridDBHero(sgdbId, apiKey);
    } catch (e) {
      console.warn(`[SteamGridDB Hero Error for "${cleanTitle}"]: ${e.message}`);
    }
  }

  // Steam Store fallback search para hero
  if (!heroUrl) {
    const appId = await searchSteamStoreAppId(cleanTitle);
    if (appId) {
      heroUrl = `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_hero.jpg`;
    }
  }

  if (heroUrl) {
    heroesCache[cleanTitle] = heroUrl;
    heroesCache[rawTitle] = heroUrl;
    saveHeroesCache();
  }
  return heroUrl;
}

async function fetchGameLogo(rawTitle) {
  const cleanTitle = cleanTitleForSearch(rawTitle);
  if (!cleanTitle) return null;
  const cached = logosCache[cleanTitle] || logosCache[rawTitle] || logosCache[cleanTitle.toLowerCase()];
  if (cached) {
    if (typeof cached === 'string') return cached;
    if (typeof cached === 'object' && cached.url) return cached.url;
  }

  const apiKey = getSteamGridApiKey();

  let logoUrl = null;
  if (apiKey) {
    try {
      const sgdbId = await searchSteamGridDB(cleanTitle, apiKey);
      if (sgdbId) logoUrl = await getSteamGridDBLogo(sgdbId, apiKey);
    } catch (e) {
      console.warn(`[SteamGridDB Logo Error for "${cleanTitle}"]: ${e.message}`);
    }
  }

  if (logoUrl) {
    logosCache[cleanTitle] = logoUrl;
    logosCache[rawTitle] = logoUrl;
    saveLogosCache();
  }
  return logoUrl;
}

async function fetchSteamGridAssetsForGame(rawTitle) {
  const cleanTitle = cleanTitleForSearch(rawTitle);
  const apiKey = getSteamGridApiKey();
  const grids = [];
  const heroes = [];
  const logos = [];
  const icons = [];
  let sgdbGame = null;

  if (apiKey && cleanTitle) {
    try {
      const matchedId = await searchSteamGridDB(cleanTitle, apiKey);
      if (matchedId) {
        sgdbGame = { id: matchedId };
        const gameId = matchedId;
        const headers = { 'Authorization': `Bearer ${apiKey}` };
        const [gRes, hRes, lRes, iRes] = await Promise.all([
          fetch(`https://www.steamgriddb.com/api/v2/grids/game/${gameId}`, { headers }).catch(() => null),
          fetch(`https://www.steamgriddb.com/api/v2/heroes/game/${gameId}`, { headers }).catch(() => null),
          fetch(`https://www.steamgriddb.com/api/v2/logos/game/${gameId}`, { headers }).catch(() => null),
          fetch(`https://www.steamgriddb.com/api/v2/icons/game/${gameId}`, { headers }).catch(() => null)
        ]);
        const mapAsset = (item) => ({
          id: item.id,
          url: item.url,
          thumb: item.thumb || item.url,
          width: item.width || 0,
          height: item.height || 0,
          style: item.style || '',
          author: item.author?.name || ''
        });
        if (gRes && gRes.ok) {
          const d = await gRes.json();
          if (d.success && Array.isArray(d.data)) grids.push(...d.data.slice(0, 40).map(mapAsset));
        }
        if (hRes && hRes.ok) {
          const d = await hRes.json();
          if (d.success && Array.isArray(d.data)) heroes.push(...d.data.slice(0, 30).map(mapAsset));
        }
        if (lRes && lRes.ok) {
          const d = await lRes.json();
          if (d.success && Array.isArray(d.data)) logos.push(...d.data.slice(0, 30).map(mapAsset));
        }
        if (iRes && iRes.ok) {
          const d = await iRes.json();
          if (d.success && Array.isArray(d.data)) icons.push(...d.data.slice(0, 30).map(mapAsset));
        }
      }
    } catch (err) {
      console.warn('[SteamGridDB Assets Error]', err.message);
    }
  }

  // Fallback oficial da Steam Store caso existam poucos/nenhuns assets
  if (cleanTitle) {
    try {
      const sUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(cleanTitle)}&l=english&cc=US`;
      const sRes = await fetch(sUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (sRes.ok) {
        const sData = await sRes.json();
        if (sData.items && sData.items.length > 0) {
          const appId = sData.items[0].id;
          const steamGrid = `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_600x900_2x.jpg`;
          const steamHero = `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_hero.jpg`;
          const steamLogo = `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/logo.png`;
          if (!grids.some(g => g.url === steamGrid)) grids.push({ id: `steam_g_${appId}`, url: steamGrid, thumb: steamGrid, width: 600, height: 900, style: 'Steam Official' });
          if (!heroes.some(h => h.url === steamHero)) heroes.push({ id: `steam_h_${appId}`, url: steamHero, thumb: steamHero, width: 1920, height: 620, style: 'Steam Official' });
          if (!logos.some(l => l.url === steamLogo)) logos.push({ id: `steam_l_${appId}`, url: steamLogo, thumb: steamLogo, width: 0, height: 0, style: 'Steam Official' });
        }
      }
    } catch {}
  }

  return { cleanTitle, sgdbGame, grids, heroes, logos, icons };
}

// ----------------------------------------------------------------------------
// Servidor HTTP Principal
// ----------------------------------------------------------------------------
const ALLOWED_ORIGINS = new Set([
  `http://localhost:${PORT}`,
  `http://127.0.0.1:${PORT}`,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'tauri://localhost',
  'http://tauri.localhost',
  'https://tauri.localhost'
]);

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost:3000'}`);
  const pathname = parsedUrl.pathname;

  const reqOrigin = req.headers.origin;
  if (reqOrigin) {
    if (ALLOWED_ORIGINS.has(reqOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', reqOrigin);
      res.setHeader('Vary', 'Origin');
    } else {
      if (req.method === 'OPTIONS' || !['GET', 'HEAD'].includes(req.method)) {
        res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: 'Origin não autorizada' }));
        return;
      }
    }
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const sendJson = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
  };

  const MAX_BODY_BYTES = 32 * 1024 * 1024;
  const readBodyJson = () => {
    return new Promise((resolve, reject) => {
      let body = '';
      let size = 0;
      let aborted = false;
      req.on('data', chunk => {
        if (aborted) return;
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
          aborted = true;
          const tooBig = new Error('Payload excede o limite máximo permitido (32MB)');
          tooBig.status = 413;
          req.destroy();
          reject(tooBig);
          return;
        }
        body += chunk;
      });
      req.on('end', () => {
        if (aborted) return;
        try { resolve(body ? JSON.parse(body) : {}); }
        catch (err) {
          const badReq = new Error('JSON malformado no corpo da requisição');
          badReq.status = 400;
          reject(badReq);
        }
      });
      req.on('error', (err) => { if (!aborted) reject(err); });
    });
  };

  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(200, {
      ok: true,
      ready: bootDataReady,
      uptime: process.uptime()
    });
  }

  // ------------------------------------------------------------------------
  // API: Diálogos Nativos do Windows Explorer (OpenFileDialog & FolderBrowserDialog)
  // ------------------------------------------------------------------------
  if (pathname === '/api/dialog/pick-file' && req.method === 'GET') {
    const title = parsedUrl.searchParams.get('title') || 'Select executable or file';
    const filter = parsedUrl.searchParams.get('filter') || 'Executables & Games (*.exe;*.iso;*.bin;*.chd;*.cso;*.bat;*.cmd;*.z64;*.n64;*.nsp;*.xci;*.pkg)|*.exe;*.iso;*.bin;*.chd;*.cso;*.bat;*.cmd;*.z64;*.n64;*.nsp;*.xci;*.pkg|All Files (*.*)|*.*';

    const psScript = `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$dialog = New-Object System.Windows.Forms.OpenFileDialog
$dialog.Title = '${title.replace(/'/g, "''")}'
$dialog.Filter = '${filter.replace(/'/g, "''")}'
$dialog.RestoreDirectory = $true
$res = $dialog.ShowDialog()
if ($res -eq [System.Windows.Forms.DialogResult]::OK -and $dialog.FileName) {
  [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
  Write-Output $dialog.FileName
}
`.trim();

    execFile('powershell', ['-NoProfile', '-Sta', '-WindowStyle', 'Hidden', '-Command', psScript], (err, stdout) => {
      if (err) {
        console.error('[Dialog File Error]', err);
        return sendJson(500, { success: false, error: err.message });
      }
      const selectedPath = (stdout || '').trim();
      sendJson(200, { success: true, path: selectedPath, canceled: !selectedPath });
    });
    return;
  }

  if (pathname === '/api/dialog/save-file' && req.method === 'GET') {
    const title = parsedUrl.searchParams.get('title') || 'Save Backup File';
    const defaultName = parsedUrl.searchParams.get('defaultName') || `AZMEUS-Backup-${new Date().toISOString().split('T')[0]}.json`;
    const filter = parsedUrl.searchParams.get('filter') || 'JSON Files (*.json)|*.json|All Files (*.*)|*.*';

    const psScript = `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$dialog = New-Object System.Windows.Forms.SaveFileDialog
$dialog.Title = '${title.replace(/'/g, "''")}'
$dialog.FileName = '${defaultName.replace(/'/g, "''")}'
$dialog.Filter = '${filter.replace(/'/g, "''")}'
$dialog.DefaultExt = 'json'
$dialog.AddExtension = $true
$dialog.RestoreDirectory = $true
$res = $dialog.ShowDialog()
if ($res -eq [System.Windows.Forms.DialogResult]::OK -and $dialog.FileName) {
  [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
  Write-Output $dialog.FileName
}
`.trim();

    execFile('powershell', ['-NoProfile', '-Sta', '-WindowStyle', 'Hidden', '-Command', psScript], (err, stdout) => {
      if (err) {
        console.error('[Dialog Save Error]', err);
        return sendJson(500, { success: false, error: err.message });
      }
      const selectedPath = (stdout || '').trim();
      sendJson(200, { success: true, path: selectedPath, canceled: !selectedPath });
    });
    return;
  }

  if (pathname === '/api/backup/export-to-path' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const filePath = (body.filePath || '').trim();
      const content = typeof body.content === 'string' ? body.content : JSON.stringify(body.data || {}, null, 2);
      if (!filePath) return sendJson(400, { success: false, error: 'Caminho de destino não especificado.' });
      const resolved = path.resolve(filePath);
      if (path.extname(resolved).toLowerCase() !== '.json') {
        return sendJson(400, { success: false, error: 'Apenas ficheiros .json são permitidos para exportação de backup.' });
      }
      const lowerResolved = resolved.toLowerCase();
      if (lowerResolved.startsWith('\\\\') || /\\windows\\|\\program files|\\startup\\/i.test(lowerResolved)) {
        return sendJson(403, { success: false, error: 'Caminho de destino não permitido por segurança.' });
      }
      fs.mkdirSync(path.dirname(resolved), { recursive: true });
      fs.writeFileSync(resolved, content, 'utf8');
      sendJson(200, { success: true, path: resolved });
    } catch (err) {
      sendJson(err.status || 500, { success: false, error: err.message });
    }
    return;
  }

  if (pathname === '/api/dialog/pick-folder' && req.method === 'GET') {
    const title = parsedUrl.searchParams.get('title') || 'Select folder';

    const psScript = `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$dialog = New-Object System.Windows.Forms.FolderBrowserDialog
$dialog.Description = '${title.replace(/'/g, "''")}'
$dialog.ShowNewFolderButton = $true
$res = $dialog.ShowDialog()
if ($res -eq [System.Windows.Forms.DialogResult]::OK -and $dialog.SelectedPath) {
  [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
  Write-Output $dialog.SelectedPath
}
`.trim();

    execFile('powershell', ['-NoProfile', '-Sta', '-WindowStyle', 'Hidden', '-Command', psScript], (err, stdout) => {
      if (err) {
        console.error('[Dialog Folder Error]', err);
        return sendJson(500, { success: false, error: err.message });
      }
      const selectedPath = (stdout || '').trim();
      sendJson(200, { success: true, path: selectedPath, canceled: !selectedPath });
    });
    return;
  }

  // ------------------------------------------------------------------------
  // API: Cache de Capas e Heroes (Preload instantâneo para UI)
  // ------------------------------------------------------------------------
  if (pathname === '/api/covers/cache' && req.method === 'GET') {
    sendJson(200, { success: true, count: Object.keys(coversCache).length, cache: coversCache });
    return;
  }

  if (pathname === '/api/heroes/cache' && req.method === 'GET') {
    sendJson(200, { success: true, count: Object.keys(heroesCache).length, cache: heroesCache });
    return;
  }

  if (pathname === '/api/logos/cache' && req.method === 'GET') {
    sendJson(200, { success: true, count: Object.keys(logosCache).length, cache: logosCache });
    return;
  }

  // ------------------------------------------------------------------------
  // API: Scanner de Jogos Instalados no PC (Steam, Epic, Pastas de Jogos, Registro)
  // ------------------------------------------------------------------------
  if (pathname === '/api/games/scan' && (req.method === 'GET' || req.method === 'POST')) {
    try {
      let customFolder = parsedUrl.searchParams.get('customFolder') || null;
      if (req.method === 'POST') {
        try {
          const body = await readBodyJson();
          if (body.customFolder) customFolder = body.customFolder;
        } catch {}
      }

      const detectedGames = [];
      const seenExes = new Set();

      function addGame(title, exePath, workdir, platform = 'pc', source = 'PC') {
        if (!exePath || !fs.existsSync(exePath)) return;
        const norm = exePath.toLowerCase().replace(/\\/g, '/');
        if (seenExes.has(norm)) return;
        const base = path.basename(exePath).toLowerCase();
        if (/^(unins\d*|uninstall|setup|crash|report|redist|vcredist|dxsetup|update|patch|helper|service|launcher_helper|installer|log-uploader|ffmpeg|drvinst|unitycrashhandler|chromedriver|nwjc|notification_helper|easyanticheat|battleye|recuva|spotify|copilot|office|word|excel|powerpnt|onenote|outlook|teams|onedrive|acrobat|discord|dropbox|slack|zoom|anydesk|teamviewer|chrome|firefox|msedge|brave|opera|vlc|qbittorrent|utorrent|winrar|7zfm|notepad|calculator|obs64|steam|epicgameslauncher|gog_galaxy|battle\.net|eadestktop|origin)\.exe$/i.test(base)) return;
        if (/(recuva|spotify|copilot|microsoft office|microsoft 365|ms office|discord|dropbox|slack|zoom|anydesk|teamviewer|acrobat|bittorrent|utorrent|qbittorrent|winrar|7-zip|powershell|command prompt|adobe|nvidia app|geforce experience)/i.test(title)) return;
        seenExes.add(norm);

        let cleanTitle = title
          .replace(/[-_]?(SteamRIP\.com|win_gog|build \d+|v?\d+(\.\d+)*|repack|x64|x86|\(\d{4}-\d{4}\)|DIRECTORS CUT|GameCube|ENG|NTSC)+/gi, ' ')
          .replace(/\[.*?\]/g, ' ')
          .replace(/\(.*?\)/g, ' ')
          .replace(/[-_]/g, ' ')
          .replace(/[\._]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        cleanTitle = cleanTitle.replace(/[-–—\s]+$/, '').trim();
        if (!cleanTitle) cleanTitle = title.trim();

        detectedGames.push({
          id: 'detected_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
          title: cleanTitle,
          platform: platform,
          executable_path: exePath,
          working_dir: workdir || path.dirname(exePath),
          source: source
        });
      }

      // Se usuário passou pasta customizada
      if (customFolder && fs.existsSync(customFolder)) {
        try {
          function scanCustomDir(dir, depth = 0) {
            if (depth > 3) return;
            const entries = fs.readdirSync(dir, { withFileTypes: true });
            const exes = [];
            for (const ent of entries) {
              if (ent.isDirectory()) {
                scanCustomDir(path.join(dir, ent.name), depth + 1);
              } else if (ent.isFile() && ent.name.toLowerCase().endsWith('.exe')) {
                const b = ent.name.toLowerCase();
                if (!/^(unins\d*|uninstall|setup|crash|redist|vcredist|dxsetup|update|patch|helper|service|installer|log-uploader|ffmpeg|drvinst|unitycrashhandler|chromedriver|nwjc|notification_helper|easyanticheat|battleye)\.exe$/i.test(b)) {
                  exes.push(path.join(dir, ent.name));
                }
              }
            }
            if (exes.length > 0) {
              const folderName = path.basename(dir);
              addGame(folderName, exes[0], dir, 'pc', 'Custom Folder');
            }
          }
          scanCustomDir(customFolder);
        } catch {}
      } else {
        // 0. RecompLauncher installed games
        const recompLibPath = path.join(process.env.APPDATA || 'C:\\Users\\' + (process.env.USERNAME || 'Faith') + '\\AppData\\Roaming', 'com.recomplauncher.app', 'library.json');
        if (fs.existsSync(recompLibPath)) {
          try {
            const rLib = JSON.parse(fs.readFileSync(recompLibPath, 'utf8'));
            if (rLib.installed) {
              for (const [k, v] of Object.entries(rLib.installed)) {
                if (v.path && v.exe) {
                  const fullExe = path.join(v.path, v.exe);
                  if (fs.existsSync(fullExe)) {
                    addGame(v.name || k, fullExe, v.path, 'recomp', 'RecompLauncher');
                  }
                }
              }
            }
          } catch {}
        }

        // 1. Steam
        const steamBase = 'C:\\Program Files (x86)\\Steam';
        const steamFolders = [path.join(steamBase, 'steamapps', 'common')];
        const vdfPath = path.join(steamBase, 'steamapps', 'libraryfolders.vdf');
        if (fs.existsSync(vdfPath)) {
          try {
            const vdfContent = fs.readFileSync(vdfPath, 'utf8');
            const matches = vdfContent.matchAll(/"path"\s+"([^"]+)"/g);
            for (const m of matches) {
              const p = m[1].replace(/\\\\/g, '\\');
              const cPath = path.join(p, 'steamapps', 'common');
              if (!steamFolders.includes(cPath) && fs.existsSync(cPath)) steamFolders.push(cPath);
            }
          } catch {}
        }

        for (const sDir of steamFolders) {
          if (!fs.existsSync(sDir)) continue;
          try {
            const entries = fs.readdirSync(sDir, { withFileTypes: true });
            for (const ent of entries) {
              if (!ent.isDirectory()) continue;
              if (/wallpaper_engine|steamworks|steamvr/i.test(ent.name)) continue;
              const gameDir = path.join(sDir, ent.name);
              try {
                const files = fs.readdirSync(gameDir);
                const exes = files.filter(f => f.endsWith('.exe') && !/^(unins\d*|uninstall|crash|setup|redist|installer|unitycrash|chromedriver|nwjc|notification_helper|easyanticheat)\.exe$/i.test(f));
                if (exes.length > 0) {
                  exes.sort((a, b) => {
                    const aM = ent.name.toLowerCase().includes(a.replace('.exe', '').toLowerCase()) ? -1 : 0;
                    const bM = ent.name.toLowerCase().includes(b.replace('.exe', '').toLowerCase()) ? -1 : 0;
                    return aM - bM || a.length - b.length;
                  });
                  addGame(ent.name, path.join(gameDir, exes[0]), gameDir, 'pc', 'Steam');
                }
              } catch {}
            }
          } catch {}
        }

        // 2. Epic Games
        const epicManifestDir = 'C:\\ProgramData\\Epic\\EpicGamesLauncher\\Data\\Manifests';
        if (fs.existsSync(epicManifestDir)) {
          try {
            const files = fs.readdirSync(epicManifestDir).filter(f => f.endsWith('.item'));
            for (const f of files) {
              try {
                const item = JSON.parse(fs.readFileSync(path.join(epicManifestDir, f), 'utf8'));
                if (item.DisplayName && item.InstallLocation && item.LaunchExecutable) {
                  const exe = path.join(item.InstallLocation, item.LaunchExecutable);
                  addGame(item.DisplayName, exe, item.InstallLocation, 'pc', 'Epic Games');
                }
              } catch {}
            }
          } catch {}
        }

        // 3. Multi-drive game folders (Deep scan for HydraGames, EpicGames, RecompLauncher, Steam, Ubisoft, etc.)
        function findGameExe(dir, maxDepth = 4, curDepth = 0) {
          if (curDepth > maxDepth || !fs.existsSync(dir)) return null;
          let entries;
          try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return null; }
          const exes = [];
          const dirs = [];
          for (const ent of entries) {
            if (ent.isFile() && ent.name.toLowerCase().endsWith('.exe')) {
              const b = ent.name.toLowerCase();
              if (!/^(unins\d*|uninstall|crash|report|crs-|redist|vcredist|dxsetup|update|patch|helper|service|installer|log-uploader|ffmpeg|drvinst|unitycrash|chromedriver|nwjc|notification_helper|easyanticheat|battleye|cleaner|firewallhelper|vc_redist|epicwebhelper|eosauth|cleanup|recuva|spotify|copilot|office|word|excel|powerpnt|onenote|outlook|teams|onedrive|acrobat|discord|dropbox|slack|zoom|anydesk|teamviewer|chrome|firefox|msedge|brave|opera|vlc|qbittorrent|utorrent|winrar|7zfm|notepad|calculator|obs64)\.exe$/i.test(b)) {
                exes.push(path.join(dir, ent.name));
              }
            } else if (ent.isDirectory()) {
              const n = ent.name.toLowerCase();
              if (!/^(\.|\$|windows|appdata|temp|_commonredist|commonredist|directx|support|battleye|sentinel|cleaner)/i.test(n)) {
                dirs.push(path.join(dir, ent.name));
              }
            }
          }
          if (exes.length > 0) {
            const dirBase = path.basename(dir).toLowerCase();
            const matched = exes.find(e => {
              const eb = path.basename(e, '.exe').toLowerCase();
              return eb.includes(dirBase) || dirBase.includes(eb);
            });
            if (matched) return matched;
            const nonSetup = exes.find(e => !/setup/i.test(path.basename(e)));
            return nonSetup || exes[0];
          }
          for (const d of dirs) {
            const found = findGameExe(d, maxDepth, curDepth + 1);
            if (found) return found;
          }
          return null;
        }

        const scanRoots = [
          'C:\\Games', 'D:\\Games', 'E:\\Games', 'C:\\Jogos', 'D:\\Jogos',
          'C:\\Program Files\\Epic Games', 'C:\\Program Files\\GOG Galaxy\\Games',
          'C:\\Program Files (x86)\\GOG Galaxy\\Games', 'C:\\RecompLauncher\\Games'
        ];

        for (const root of scanRoots) {
          if (!fs.existsSync(root)) continue;
          try {
            const entries = fs.readdirSync(root, { withFileTypes: true });
            for (const ent of entries) {
              if (!ent.isDirectory() || ent.name.startsWith('.')) continue;
              const itemPath = path.join(root, ent.name);
              const lowerName = ent.name.toLowerCase();
              if (['epicgames', 'hydragames', 'recomplauncher', 'ubisoft', 'games', 'jogos', 'nintendo switch', 'playstation', 'recompilations', 'emulators'].includes(lowerName)) {
                try {
                  const subEntries = fs.readdirSync(itemPath, { withFileTypes: true });
                  for (const sub of subEntries) {
                    if (!sub.isDirectory() || sub.name.startsWith('.')) continue;
                    const subPath = path.join(itemPath, sub.name);
                    const subLower = sub.name.toLowerCase();
                    if (['nintendo switch', 'playstation', 'games'].includes(subLower)) {
                      try {
                        const deepSubs = fs.readdirSync(subPath, { withFileTypes: true });
                        for (const deep of deepSubs) {
                          if (!deep.isDirectory() || deep.name.startsWith('.')) continue;
                          const deepPath = path.join(subPath, deep.name);
                          const exe = findGameExe(deepPath);
                          if (exe) {
                            addGame(deep.name, exe, path.dirname(exe), 'recomp', 'RecompLauncher');
                          }
                        }
                      } catch {}
                    } else {
                      const exe = findGameExe(subPath);
                      if (exe) {
                        const plat = (lowerName.includes('recomp') || subLower.includes('recomp')) ? 'recomp' : 'pc';
                        addGame(sub.name, exe, path.dirname(exe), plat, ent.name);
                      }
                    }
                  }
                } catch {}
              } else {
                const exe = findGameExe(itemPath);
                if (exe) {
                  addGame(ent.name, exe, path.dirname(exe), 'pc', path.basename(root));
                }
              }
            }
          } catch {}
        }

        // 4. Registry Uninstall Keys
        try {
          const { execSync } = require('child_process');
          const psCmd = `Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -and $_.InstallLocation -and (Test-Path $_.InstallLocation) } | Select-Object DisplayName, InstallLocation, DisplayIcon | ConvertTo-Json -Compress`;
          const psOut = execSync(`powershell -NoProfile -Command "${psCmd}"`, { timeout: 8000, maxBuffer: 10 * 1024 * 1024 }).toString();
          if (psOut) {
            const parsed = JSON.parse(psOut);
            const list = Array.isArray(parsed) ? parsed : [parsed];
            for (const item of list) {
              if (!item.DisplayName || !item.InstallLocation) continue;
              const name = item.DisplayName.trim();
              if (/7-zip|winrar|vlc|media player|bittorrent|utorrent|qbittorrent|brave|chrome|firefox|edge|cpuid|crystaldisk|firealpaca|vanguard|localsend|radmin|filmora|minitool|wallpaper_engine|antigravity|notepad|git|visual studio|code|obs studio|discord|wand|stoat|gemini|medal|nvidia|driver|bluetooth/i.test(name)) continue;
              let exe = null;
              if (item.DisplayIcon && item.DisplayIcon.endsWith('.exe') && fs.existsSync(item.DisplayIcon)) {
                exe = item.DisplayIcon;
              } else if (fs.existsSync(item.InstallLocation)) {
                try {
                  const files = fs.readdirSync(item.InstallLocation);
                  const exes = files.filter(f => f.endsWith('.exe') && !/^(unins\d*|uninstall|crash|setup|patch|update|installer|chromedriver|nwjc|notification_helper)\.exe$/i.test(f));
                  if (exes.length > 0) exe = path.join(item.InstallLocation, exes[0]);
                } catch {}
              }
              if (exe) {
                addGame(name, exe, item.InstallLocation, 'pc', 'Windows');
              }
            }
          }
        } catch {}
      }

      // Anexar capas do coversCache se disponíveis
      const currentCache = getCoversCache();
      for (const g of detectedGames) {
        const clean = cleanTitleForSearch(g.title);
        const raw = (g.title || '').trim();
        const cached = currentCache[clean] || currentCache[raw] || currentCache[clean.toLowerCase()] || currentCache[raw.toLowerCase()];
        g.cover_url = typeof cached === 'string' ? cached : (cached?.url || '');
      }

      sendJson(200, { success: true, count: detectedGames.length, games: detectedGames });
    } catch (err) {
      console.error('[Scan Games Error]', err);
      sendJson(500, { success: false, error: err.message });
    }
    return;
  }

  // ------------------------------------------------------------------------
  // API: Detect ROM automatically for any game
  // ------------------------------------------------------------------------
  if (pathname === '/api/recomp/detect-rom' && req.method === 'GET') {
    const title = parsedUrl.searchParams.get('title') || '';
    const gameId = parsedUrl.searchParams.get('gameId') || '';
    const detected = autoDetectRomForGame(title, gameId);
    return sendJson(200, {
      success: true,
      found: !!detected,
      romPath: detected || null,
      fileName: detected ? path.basename(detected) : null
    });
  }

  // ------------------------------------------------------------------------
  // Helper: Format Recomp Status into Human-Friendly Phases & Details
  // ------------------------------------------------------------------------
  function formatRecompStatus(rawPhase = '', line = '', prog = 0, eta = 0) {
    let phase = 'A inicializar';
    let details = line || 'A configurar ambiente de compilação...';
    let percent = Math.min(100, Math.max(0, Math.round(prog * 100)));

    if (/reading your game files/i.test(line) || prog < 0.12) {
      phase = 'Extração de Ficheiros';
      details = 'A extrair e verificar ficheiros da imagem original (.nup/.z64)...';
      if (percent === 0) percent = 5;
    } else if (/translating the game/i.test(line) || /module\s+functions/i.test(line) || (prog >= 0.12 && prog < 0.23)) {
      phase = 'Tradução Binária de Código';
      details = 'A traduzir instruções da arquitetura original para código nativo PC (x86_64)...';
    } else if (/vk:|pipeline|shader/i.test(line) || /noted pipelines/i.test(line)) {
      phase = 'Pipelines Gráficos & Shaders (Vulkan)';
      const pipeMatch = line.match(/noted pipelines:\s*(\d+)\s*of\s*(\d+)/i);
      if (pipeMatch) {
        details = `A compilar pipelines gráficos Vulkan: ${parseInt(pipeMatch[1]).toLocaleString()} de ${parseInt(pipeMatch[2]).toLocaleString()} shaders`;
      } else {
        details = 'A compilar pipelines gráficos e shaders de iluminação Vulkan...';
      }
    } else if (/compiling/i.test(rawPhase) || (prog >= 0.23 && prog < 0.95)) {
      phase = 'Compilação Nativa (LLVM Clang)';
      const fileMatch = line.match(/(?:@@file\s+|code_[\w_]+\.c|[\w_]+\.cpp)/i);
      if (fileMatch) {
        details = `A compilar ficheiro fonte nativo: ${fileMatch[0].replace('@@file', '').trim()}`;
      } else {
        details = 'A compilar blocos C/C++ em paralelo com Clang para arquitetura nativa...';
      }
    } else if (prog >= 0.95 || /done/i.test(line) || /done/i.test(rawPhase)) {
      phase = 'Pronto para Jogar! ⚡';
      details = 'Recompilação concluída com sucesso. Imagem binária nativa pronta!';
      percent = 100;
    }

    let etaFormatted = '';
    if (eta && eta > 0) {
      const mins = Math.floor(eta / 60);
      const secs = eta % 60;
      etaFormatted = mins > 0 ? `~${mins} min ${secs}s restantes` : `~${secs}s restantes`;
    }

    return { phase, details, percent, etaFormatted };
  }

  // ------------------------------------------------------------------------
  // API: Get Live Recompilation Task Progress / Status
  // ------------------------------------------------------------------------
  if (pathname === '/api/recomp/status' && req.method === 'GET') {
    const gameId = parsedUrl.searchParams.get('gameId') || '';
    const installDir = parsedUrl.searchParams.get('installDir') || '';

    // 1. Verificar se há tarefa ativa em memória para ESTE jogo específico
    const activeTask = recompTasks.get(gameId);
    if (activeTask && (activeTask.status === 'building' || activeTask.status === 'completed' || activeTask.status === 'error')) {
      const formatted = formatRecompStatus(activeTask.phase, activeTask.lastLog, activeTask.progress, activeTask.eta);
      return sendJson(200, {
        success: true,
        status: activeTask.status,
        progress: activeTask.progress || 0,
        percent: activeTask.percent !== undefined ? activeTask.percent : formatted.percent,
        phase: activeTask.phase || formatted.phase,
        details: activeTask.details || formatted.details,
        eta: activeTask.eta || 0,
        etaFormatted: activeTask.etaFormatted || formatted.etaFormatted,
        lastLog: activeTask.lastLog || '',
        recentLogs: activeTask.recentLogs || [activeTask.lastLog],
        done: activeTask.status === 'completed',
        error: activeTask.error || null,
        installation: activeTask.installation || null
      });
    }

    // 2. Verificar se o jogo específico está construído em installDir
    const isLongshot = /longshot|ocarina/i.test(gameId);
    if (isLongshot) {
      const checkPaths = [
        installDir ? path.join(installDir, 'Longshot', 'image.bin') : null,
        installDir ? path.join(installDir, 'image.bin') : null,
        'D:\\Games\\Longshot\\image.bin'
      ].filter(Boolean);
      for (const cp of checkPaths) {
        if (fs.existsSync(cp)) {
          return sendJson(200, {
            success: true,
            status: 'completed',
            progress: 1.0,
            percent: 100,
            phase: 'Pronto para Jogar! ⚡',
            details: 'Recompilação concluída com sucesso. Imagem binária nativa pronta!',
            eta: 0,
            etaFormatted: '',
            lastLog: 'Compilação concluída com sucesso. Imagem do jogo pronta.',
            recentLogs: ['Compilação concluída com sucesso.', 'image.bin gerado (100 MB).', 'Pronto para jogar!'],
            done: true
          });
        }
      }
    } else if (installDir && fs.existsSync(installDir)) {
      // Para outros jogos, verificar recomplauncher.json ou se já está registrado e com executável
      const recompLauncherJsonPath = path.join(installDir, 'recomplauncher.json');
      if (fs.existsSync(recompLauncherJsonPath)) {
        try {
          const cfg = JSON.parse(fs.readFileSync(recompLauncherJsonPath, 'utf8'));
          if (cfg.prepare && cfg.prepare.done) {
            const doneFiles = Array.isArray(cfg.prepare.done) ? cfg.prepare.done : [cfg.prepare.done];
            const allDone = doneFiles.every(df => fs.existsSync(df.replace('{install}', installDir)));
            if (allDone) {
              return sendJson(200, {
                success: true,
                status: 'completed',
                progress: 1.0,
                percent: 100,
                phase: 'Pronto para Jogar! ⚡',
                details: 'Recompilação concluída com sucesso.',
                eta: 0,
                etaFormatted: '',
                lastLog: 'Arquivos gerados com sucesso.',
                recentLogs: ['Pronto para jogar!'],
                done: true
              });
            }
          }
        } catch {}
      }

      // Verificar biblioteca para jogos portáteis instalados
      try {
        const libFile = path.join(__dirname, 'library_installations.json');
        if (fs.existsSync(libFile)) {
          const libItems = JSON.parse(fs.readFileSync(libFile, 'utf8'));
          const found = libItems.find(i => (i.game_id === String(gameId) || (i.working_dir && path.resolve(i.working_dir) === path.resolve(installDir))) && i.status === 'ready');
          if (found && found.executable_path && fs.existsSync(found.executable_path)) {
            return sendJson(200, {
              success: true,
              status: 'completed',
              progress: 1.0,
              percent: 100,
              phase: 'Pronto para Jogar! ⚡',
              details: 'Recomp pronto para inicialização.',
              eta: 0,
              etaFormatted: '',
              lastLog: 'Executável configurado e pronto.',
              recentLogs: ['Executável pronto para jogar!'],
              done: true,
              installation: found
            });
          }
        }
      } catch {}
    }

    return sendJson(200, {
      success: true,
      status: 'idle',
      progress: 0,
      percent: 0,
      phase: 'Aguardando',
      details: 'Aguardando início da instalação...',
      eta: 0,
      etaFormatted: '',
      lastLog: '',
      recentLogs: [],
      done: false
    });
  }

  if ((pathname === '/api/game-icon' || pathname === '/api/icon') && req.method === 'GET') {
    const title = parsedUrl.searchParams.get('title') || '';
    if (!title) return sendJson(400, { success: false, error: 'title required' });
    try {
      const iconUrl = await fetchGameIcon(title);
      return sendJson(200, { success: true, iconUrl: iconUrl || null });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/companion/status' && req.method === 'GET') {
    const cfg = loadConfig();
    return sendJson(200, {
      success: true,
      enabled: !!cfg.companionEnabled,
      activeSessions: Array.from(companionActiveExes.entries()).map(([id, s]) => ({
        id,
        title: s.title,
        exeName: s.exeName,
        startedAt: s.startedAt
      }))
    });
  }

  if (pathname === '/api/companion/config' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const enabled = !!body.enabled;
      const cfg = loadConfig();
      cfg.companionEnabled = enabled;
      saveConfig(cfg);
      if (enabled) startCompanionWatcher();
      else stopCompanionWatcher();
      return sendJson(200, { success: true, enabled });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Native PS4 .PKG Inspector & Unpacker (PKGInstall port)
  // ------------------------------------------------------------------------
  if (pathname === '/api/pkg/inspect' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { pkgPath } = body;
      if (!pkgPath) return sendJson(400, { success: false, error: 'Caminho do ficheiro .PKG é obrigatório.' });
      const info = await pkgUnpacker.inspectPkg(pkgPath);
      return sendJson(200, { success: true, info });
    } catch (e) {
      return sendJson(400, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/pkg/unpack' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { pkgPath, outputDir } = body;
      if (!pkgPath || !fs.existsSync(pkgPath)) {
        return sendJson(400, { success: false, error: 'Ficheiro .PKG não encontrado no caminho especificado.' });
      }
      const targetOut = (outputDir && String(outputDir).trim()) || path.join(path.dirname(pkgPath), 'Unpacked');
      fs.mkdirSync(targetOut, { recursive: true });

      if (activePkgTasks.size > 20) {
        const firstKey = activePkgTasks.keys().next().value;
        if (firstKey) activePkgTasks.delete(firstKey);
      }

      const taskId = `pkg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const taskState = {
        taskId,
        status: 'running',
        progress: 1,
        phase: 'init',
        message: 'A iniciar descompactação do .PKG...',
        extractedFiles: 0,
        totalFiles: 0,
        extractPath: null,
        titleId: null,
        title: null,
        error: null
      };
      activePkgTasks.set(taskId, taskState);

      pkgUnpacker.extractPkg(pkgPath, targetOut, (prog) => {
        Object.assign(taskState, prog);
      }).then((result) => {
        Object.assign(taskState, {
          status: 'completed',
          progress: 100,
          phase: 'done',
          extractPath: result.extractPath,
          titleId: result.titleId,
          title: result.title,
          extractedFiles: result.extractedFiles,
          totalFiles: result.totalFiles || result.extractedFiles,
          message: `Descompactado com sucesso em ${result.extractPath}`
        });
      }).catch((err) => {
        Object.assign(taskState, {
          status: 'error',
          error: err.message,
          message: `Erro: ${err.message}`
        });
      });

      return sendJson(200, { success: true, taskId, outputDir: targetOut });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/pkg/status' && req.method === 'GET') {
    const taskId = parsedUrl.searchParams.get('taskId') || '';
    const task = activePkgTasks.get(taskId);
    if (!task) return sendJson(404, { success: false, error: 'Tarefa PKG não encontrada' });
    return sendJson(200, { success: true, task });
  }

  // ------------------------------------------------------------------------
  // API: Automated Recomp Setup Pipeline (Universal & Autonomous for All Games)
  // ------------------------------------------------------------------------
  if (pathname === '/api/recomp/setup' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { gameId, gameTitle, recompZipUrl, targetDir } = body;
      let { romFilePath } = body;

      if (!gameId) return sendJson(400, { success: false, error: 'gameId é obrigatório' });

      // Localizar metadados do Recomp em todos os catálogos disponíveis
      const app = findRecompApp(gameId, gameTitle);

      // Auto-detecção de ROM se não selecionado
      if (!romFilePath || !fs.existsSync(romFilePath)) {
        romFilePath = autoDetectRomForGame(gameTitle || '', gameId || '');
      }

      const slug = (app?.id || gameId || 'recomp').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
      let finalDir = targetDir;
      if (!finalDir) {
        let baseGamesDir = 'D:\\Games';
        if (!fs.existsSync('D:\\') && !fs.existsSync('D:\\Games')) {
          const userProf = process.env.USERPROFILE || process.env.HOME || __dirname;
          baseGamesDir = fs.existsSync('C:\\Games') ? 'C:\\Games' : path.join(userProf, 'Games');
        }
        if (/longshot|ocarina/i.test(gameId + ' ' + (gameTitle || '')) && fs.existsSync(path.join(baseGamesDir, 'recomplauncher.json'))) {
          finalDir = baseGamesDir;
        } else {
          finalDir = path.join(baseGamesDir, slug);
        }
      }
      fs.mkdirSync(finalDir, { recursive: true });

      // Verificar se já está construído/pronto previamente
      let detectedExe = findGameExecutable(finalDir, app);
      const recompLauncherJsonPath = path.join(finalDir, 'recomplauncher.json');
      let recomplauncherCfg = null;
      if (fs.existsSync(recompLauncherJsonPath)) {
        try { recomplauncherCfg = JSON.parse(fs.readFileSync(recompLauncherJsonPath, 'utf8')); } catch {}
      }

      let isAlreadyDone = false;
      if (recomplauncherCfg && recomplauncherCfg.prepare && recomplauncherCfg.prepare.done) {
        const doneFiles = Array.isArray(recomplauncherCfg.prepare.done) ? recomplauncherCfg.prepare.done : [recomplauncherCfg.prepare.done];
        isAlreadyDone = doneFiles.every(df => fs.existsSync(df.replace('{install}', finalDir)));
      } else if (fs.existsSync(path.join(finalDir, 'Longshot', 'image.bin'))) {
        isAlreadyDone = true;
      } else if (detectedExe) {
        const libFile = path.join(__dirname, 'library_installations.json');
        try {
          if (fs.existsSync(libFile)) {
            const items = JSON.parse(fs.readFileSync(libFile, 'utf8'));
            if (items.some(i => (i.game_id === String(gameId) || (i.working_dir && path.resolve(i.working_dir) === path.resolve(finalDir))) && i.status === 'ready')) {
              isAlreadyDone = true;
            }
          }
        } catch {}
      }

      let launchArgs = '';
      if (recomplauncherCfg && recomplauncherCfg.start && recomplauncherCfg.start.args) {
        launchArgs = recomplauncherCfg.start.args.map(a => a.replace('{install}', finalDir).replace('{game}', romFilePath || '')).map(a => a.includes(' ') ? `"${a}"` : a).join(' ');
      } else if (app?.boot?.files?.how === 'flag' && romFilePath) {
        launchArgs = `${app.boot.files.flag} "${romFilePath}"`;
      } else if (/longshot/i.test(gameId + ' ' + (gameTitle || ''))) {
        launchArgs = `--play "${path.join(finalDir, 'Longshot')}"`;
      }

      // Se já está pronto, registrar na biblioteca e retornar imediatamente
      if (isAlreadyDone && detectedExe) {
        let coverUrl = null;
        let heroUrl = null;
        try {
          const art = await fetchGameCover(gameTitle || gameId);
          coverUrl = art?.coverUrl || art;
          heroUrl = art?.heroUrl;
        } catch {}

        const installation = {
          id: 'recomp_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
          game_id: String(gameId),
          title: gameTitle || 'PC Recomp Game',
          platform: 'recomp',
          executable_path: detectedExe,
          working_dir: finalDir,
          launch_arguments: launchArgs,
          cover_url: coverUrl || app?.cover || '',
          banner_url: heroUrl || app?.hero || '',
          added_at: new Date().toISOString(),
          total_play_time_seconds: 0,
          status: 'ready'
        };

        const libFile = path.join(__dirname, 'library_installations.json');
        let libItems = [];
        try { if (fs.existsSync(libFile)) libItems = JSON.parse(fs.readFileSync(libFile, 'utf8')); } catch {}
        const existingIdx = libItems.findIndex(i => i.game_id === String(gameId) || (i.title && (i.title.toLowerCase() === (gameTitle || '').toLowerCase())));
        if (existingIdx >= 0) {
          libItems[existingIdx] = { ...libItems[existingIdx], ...installation, id: libItems[existingIdx].id };
        } else {
          libItems.unshift(installation);
        }
        fs.writeFileSync(libFile, JSON.stringify(libItems, null, 2), 'utf8');

        return sendJson(200, {
          success: true,
          ready: true,
          status: 'completed',
          message: 'Recompilação já está pronta para jogar!',
          installation: installation,
          executable_path: detectedExe,
          launch_arguments: launchArgs
        });
      }

      // Verificar se tarefa já está ativa
      const existingTask = recompTasks.get(gameId);
      if (existingTask && existingTask.status === 'building') {
        return sendJson(200, {
          success: true,
          building: true,
          status: 'building',
          message: 'Instalação já está em andamento.'
        });
      }

      // Iniciar estado da tarefa em segundo plano
      const taskState = {
        gameId,
        gameTitle,
        status: 'building',
        progress: 0.05,
        percent: 5,
        phase: 'A iniciar',
        details: 'A verificar motor e requisitos do jogo...',
        eta: 0,
        etaFormatted: '',
        lastLog: 'A iniciar instalação automatizada do Recomp...',
        recentLogs: ['A iniciar instalação automatizada do Recomp...'],
        startedAt: Date.now()
      };
      recompTasks.set(gameId, taskState);

      // Responder imediatamente para liberar o cliente e permitir progresso reativo
      sendJson(200, {
        success: true,
        building: true,
        status: 'building',
        message: 'Instalação do Recomp iniciada em segundo plano com sucesso.',
        detectedRom: romFilePath
      });

      // Pipeline autônomo em segundo plano
      (async () => {
        try {
          console.log(`[Recomp Universal] Iniciando pipeline para: ${gameTitle} (${gameId})`);
          addLog(taskState, `Iniciando configuração do Recomp para ${gameTitle}...`);

          // 1. Garantir que os arquivos do motor recompilado estão no disco
          detectedExe = findGameExecutable(finalDir, app);
          if (!detectedExe) {
            const downloadUrl = getRecompDownloadUrl(app, recompZipUrl);
            if (!downloadUrl) {
              throw new Error(`Não foi localizado link de download do motor recomp para "${gameTitle}". Verifique sua conexão ou adicione arquivos manualmente em ${finalDir}`);
            }
            addLog(taskState, `Localizado link oficial do motor: ${downloadUrl}`);
            await downloadAndExtractRecompArchive(downloadUrl, finalDir, taskState);
            detectedExe = findGameExecutable(finalDir, app);
          } else {
            addLog(taskState, `Binários do motor já presentes em ${finalDir}`);
          }

          // 2. Verificar recomplauncher.json
          const rPath = path.join(finalDir, 'recomplauncher.json');
          if (fs.existsSync(rPath)) {
            try { recomplauncherCfg = JSON.parse(fs.readFileSync(rPath, 'utf8')); } catch {}
          }

          // 3. Executar etapa de preparação (compile/prepare) ou posicionar ROM
          if (recomplauncherCfg && recomplauncherCfg.prepare && Array.isArray(recomplauncherCfg.prepare.program)) {
            taskState.phase = 'Compilando';
            taskState.details = 'A compilar assets do jogo através do builder oficial...';
            addLog(taskState, 'A executar o preparador oficial do Recomp...');

            let builderExe = null;
            for (const prog of recomplauncherCfg.prepare.program) {
              if (prog.endsWith('.exe')) {
                const cand = path.join(finalDir, prog);
                if (fs.existsSync(cand)) { builderExe = cand; break; }
              }
            }
            if (!builderExe) {
              const searchBuilder = (d, depth = 0) => {
                if (depth > 3 || !fs.existsSync(d)) return null;
                try {
                  const entries = fs.readdirSync(d, { withFileTypes: true });
                  for (const e of entries) {
                    if (e.isFile() && e.name.endsWith('.exe') && /builder/i.test(e.name)) return path.join(d, e.name);
                  }
                  for (const e of entries) {
                    if (e.isDirectory() && !e.name.startsWith('.')) {
                      const found = searchBuilder(path.join(d, e.name), depth + 1);
                      if (found) return found;
                    }
                  }
                } catch {}
                return null;
              };
              builderExe = searchBuilder(finalDir);
              if (!builderExe) {
                const exes = fs.readdirSync(finalDir).filter(f => f.endsWith('.exe'));
                builderExe = exes.find(f => /builder/i.test(f)) ? path.join(finalDir, exes.find(f => /builder/i.test(f))) : null;
              }
            }

            if (!builderExe && detectedExe) {
              addLog(taskState, `Motor principal ${path.basename(detectedExe)} pronto para execução direta.`);
            } else if (!builderExe) {
              throw new Error(`Builder executável não encontrado na pasta ${finalDir}. Certifique-se de que o pacote do motor recompilado foi descompactado corretamente.`);
            } else {
              const rawArgs = recomplauncherCfg.prepare.args || [];
              const cliArgs = rawArgs.map(arg => {
                return arg
                  .replace('{game}', romFilePath || '')
                  .replace('{install}', finalDir)
                  .replace('{work}', path.join(finalDir, 'recompdata', 'cache', 'work'));
              });

              addLog(taskState, `Comando: ${path.basename(builderExe)} ${cliArgs.join(' ')}`);
              await runRecompProcess(builderExe, cliArgs, finalDir, taskState);
            }
          } else {
            // Motores portáteis / execução direta (Wipeout, Shipwright, Zelda 64 Recomp, etc.)
            taskState.phase = 'Configurando';
            taskState.percent = 85;
            taskState.progress = 0.85;
            taskState.details = 'A configurar diretórios e arquivos do jogo...';

            if (romFilePath && fs.existsSync(romFilePath)) {
              const romStat = fs.statSync(romFilePath);
              if (app?.boot?.files?.how === 'folder') {
                const targetSub = path.join(finalDir, app.boot.files.folder || '.');
                fs.mkdirSync(targetSub, { recursive: true });
                if (romStat.isFile()) {
                  const destRom = path.join(targetSub, path.basename(romFilePath));
                  if (!fs.existsSync(destRom)) {
                    addLog(taskState, `A copiar ROM para pasta do jogo: ${path.basename(romFilePath)}...`);
                    fs.copyFileSync(romFilePath, destRom);
                  }
                }
              } else if (app?.boot?.files?.how === 'self' || app?.boot?.files?.how === 'setup') {
                if (romStat.isFile()) {
                  const destRom = path.join(finalDir, path.basename(romFilePath));
                  if (!fs.existsSync(destRom)) {
                    addLog(taskState, `A vincular arquivo ROM na pasta do jogo: ${path.basename(romFilePath)}...`);
                    fs.copyFileSync(romFilePath, destRom);
                  }
                }
              }
            }
          }

          // 4. Detecção final do executável principal
          detectedExe = findGameExecutable(finalDir, app);
          if (!detectedExe) {
            const exes = fs.readdirSync(finalDir).filter(f => f.endsWith('.exe') && !/unins/i.test(f));
            if (exes.length > 0) detectedExe = path.join(finalDir, exes[0]);
          }

          if (!detectedExe) {
            throw new Error(`Instalação concluída, mas nenhum executável .exe foi localizado em ${finalDir}`);
          }

          // 5. Configurar argumentos de lançamento
          if (recomplauncherCfg && recomplauncherCfg.start && recomplauncherCfg.start.args) {
            launchArgs = recomplauncherCfg.start.args.map(a => a.replace('{install}', finalDir).replace('{game}', romFilePath || '')).map(a => a.includes(' ') ? `"${a}"` : a).join(' ');
          } else if (app?.boot?.files?.how === 'flag' && romFilePath) {
            launchArgs = `${app.boot.files.flag} "${romFilePath}"`;
          } else if (/longshot/i.test(gameId + ' ' + (gameTitle || ''))) {
            launchArgs = `--play "${path.join(finalDir, 'Longshot')}"`;
          }

          // 6. Buscar capas e registrar na biblioteca
          let coverUrl = null;
          let heroUrl = null;
          try {
            const art = await fetchGameCover(gameTitle || gameId);
            coverUrl = art?.coverUrl || art;
            heroUrl = art?.heroUrl;
          } catch {}

          const inst = {
            id: 'recomp_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
            game_id: String(gameId),
            title: gameTitle || 'PC Recomp Game',
            platform: 'recomp',
            executable_path: detectedExe,
            working_dir: finalDir,
            launch_arguments: launchArgs,
            cover_url: coverUrl || app?.cover || '',
            banner_url: heroUrl || app?.hero || '',
            added_at: new Date().toISOString(),
            total_play_time_seconds: 0,
            status: 'ready'
          };

          const libFile = path.join(__dirname, 'library_installations.json');
          let libItems = [];
          try { if (fs.existsSync(libFile)) libItems = JSON.parse(fs.readFileSync(libFile, 'utf8')); } catch {}
          const idx = libItems.findIndex(i => i.game_id === String(gameId) || (i.title && (i.title.toLowerCase() === (gameTitle || '').toLowerCase())));
          if (idx >= 0) libItems[idx] = { ...libItems[idx], ...inst, id: libItems[idx].id };
          else libItems.unshift(inst);
          fs.writeFileSync(libFile, JSON.stringify(libItems, null, 2), 'utf8');

          // 7. Marcar tarefa como concluída
          taskState.status = 'completed';
          taskState.progress = 1.0;
          taskState.percent = 100;
          taskState.phase = 'Pronto';
          taskState.details = 'Recompilação instalada com sucesso! Pronto para jogar.';
          taskState.eta = 0;
          taskState.etaFormatted = '';
          taskState.done = true;
          taskState.installation = inst;
          addLog(taskState, `Instalação concluída com sucesso! Executável: ${detectedExe}`);
          console.log(`[Recomp Universal] Concluído com sucesso para ${gameTitle} (${gameId})`);
        } catch (err) {
          console.error('[Recomp Pipeline Error]', err);
          taskState.status = 'error';
          taskState.error = err.message || 'Erro inesperado durante a instalação do Recomp';
          taskState.phase = 'Erro';
          taskState.details = err.message;
          addLog(taskState, `ERRO: ${err.message}`);
        }
      })();

      return;
    } catch (err) {
      console.error('[Recomp Setup Error]', err);
      sendJson(500, { success: false, error: err.message });
      return;
    }
  }

  // ------------------------------------------------------------------------
  // API: Get Library Installations
  // ------------------------------------------------------------------------
  if (pathname === '/api/library' && req.method === 'GET') {
    const libFile = path.join(__dirname, 'library_installations.json');
    let libItems = [];
    try {
      if (fs.existsSync(libFile)) libItems = JSON.parse(fs.readFileSync(libFile, 'utf8'));
    } catch {}
    return sendJson(200, libItems);
  }

  // ------------------------------------------------------------------------
  // API: Save Library Installation
  // ------------------------------------------------------------------------
  if (pathname === '/api/library/save' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const installation = body.installation || body;
      if (!installation || typeof installation !== 'object' || Array.isArray(installation) || !installation.title) {
        return sendJson(400, { success: false, error: 'Instalação inválida ou ausente no corpo da requisição' });
      }
      const libFile = path.join(__dirname, 'library_installations.json');
      let libItems = [];
      try {
        if (fs.existsSync(libFile)) libItems = JSON.parse(fs.readFileSync(libFile, 'utf8'));
      } catch {}
      const existingIdx = libItems.findIndex(i => (installation.id && i.id === installation.id) || (installation.game_id && i.game_id === installation.game_id) || (i.title && installation.title && i.title.toLowerCase() === installation.title.toLowerCase()));
      let savedItem;
      if (existingIdx >= 0) {
        savedItem = { ...libItems[existingIdx], ...installation, id: libItems[existingIdx].id };
        libItems[existingIdx] = savedItem;
      } else {
        const newId = installation.id || `inst_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
        savedItem = { ...installation, id: newId };
        libItems.unshift(savedItem);
      }
      fs.writeFileSync(libFile, JSON.stringify(libItems, null, 2), 'utf8');
      return sendJson(200, { success: true, installation: savedItem });
    } catch (err) {
      return sendJson(err.status || 500, { success: false, error: err.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Delete Library Installation
  // ------------------------------------------------------------------------
  if ((pathname.startsWith('/api/library/') && req.method === 'DELETE') || (pathname === '/api/library/delete' && req.method === 'POST')) {
    try {
      let targetId = null;
      if (req.method === 'DELETE') {
        targetId = decodeURIComponent(pathname.replace(/^\/api\/library\//, ''));
      } else {
        const body = await readBodyJson();
        targetId = body.id;
      }
      if (!targetId) {
        return sendJson(400, { success: false, error: 'ID da instalação ausente' });
      }
      const libFile = path.join(__dirname, 'library_installations.json');
      let libItems = [];
      if (fs.existsSync(libFile)) {
        try { libItems = JSON.parse(fs.readFileSync(libFile, 'utf8')); } catch {}
      }
      const initialLen = libItems.length;
      libItems = libItems.filter(i => i.id !== targetId && i.game_id !== targetId);
      fs.writeFileSync(libFile, JSON.stringify(libItems, null, 2), 'utf8');
      return sendJson(200, { success: true, deleted: initialLen - libItems.length });
    } catch (err) {
      return sendJson(err.status || 500, { success: false, error: err.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Running Games Status (Agente 3 - Live Process Tracker)
  // ------------------------------------------------------------------------
  if (pathname === '/api/library/running-status' && req.method === 'GET') {
    try {
      const running = [];
      for (const [id, session] of activeGameSessions.entries()) {
        running.push({
          id: session.id,
          title: session.title,
          pid: session.rootPid,
          startTime: session.startTime,
          elapsedSeconds: session.elapsedSeconds || Math.round((Date.now() - session.startTime) / 1000)
        });
      }
      return sendJson(200, { success: true, running });
    } catch (err) {
      return sendJson(500, { success: false, error: err.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Kill Game Process & Process Tree (Agente 3)
  // ------------------------------------------------------------------------
  if (pathname === '/api/library/kill' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { id, pid } = body;
      let killed = false;

      // Localizar sessão ativa
      let targetSession = null;
      let targetId = id;

      if (id && activeGameSessions.has(id)) {
        targetSession = activeGameSessions.get(id);
      } else {
        for (const [sId, sess] of activeGameSessions.entries()) {
          if ((pid && String(sess.rootPid) === String(pid)) || (id && sess.id === id)) {
            targetSession = sess;
            targetId = sId;
            break;
          }
        }
      }

      if (targetSession) {
        killed = await killProcessTreeWindows(targetSession.rootPid);
        const durationSec = Math.round((Date.now() - targetSession.startTime) / 1000);
        activeGameSessions.delete(targetId);
        finalizeGameSession(targetId, durationSec);
      } else if (pid) {
        // Fallback para PID solto se fornecido
        killed = await killProcessTreeWindows(pid);
      }

      return sendJson(200, { success: true, killed });
    } catch (err) {
      return sendJson(err.status || 500, { success: false, error: err.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Detect Installed Emulators
  // ------------------------------------------------------------------------
  if (pathname === '/api/emulators/detect' && req.method === 'GET') {
    try {
      const userProf = process.env.USERPROFILE || 'C:\\Users\\' + (process.env.USERNAME || 'User');
      const localApp = process.env.LOCALAPPDATA || path.join(userProf, 'AppData', 'Local');
      const appData = process.env.APPDATA || path.join(userProf, 'AppData', 'Roaming');
      const progFiles = process.env.ProgramFiles || 'C:\\Program Files';
      const progFiles86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';

      const searchRoots = [
        'C:\\Emulators', 'D:\\Emulators', 'C:\\Games\\Emulators', 'D:\\Games\\Emulators',
        path.join(userProf, 'Emulators'), path.join(userProf, 'Desktop'),
        localApp, appData, progFiles, progFiles86
      ].filter(p => fs.existsSync(p));

      const targets = {
        ps1: ['duckstation-qt-x64-ReleaseLTCG.exe', 'duckstation-nogui-x64-ReleaseLTCG.exe', 'duckstation.exe', 'ePSXe.exe'],
        ps2: ['pcsx2-qt.exe', 'pcsx2-qtx64-avx2.exe', 'pcsx2-qtx64.exe', 'pcsx2.exe'],
        ps3: ['rpcs3.exe'],
        switch: ['Ryujinx.exe', 'ryujinx.exe', 'yuzu.exe', 'suyu.exe', 'eden.exe'],
        snes: ['retroarch.exe', 'snes9x-x64.exe', 'snes9x.exe', 'mGBA.exe']
      };
      const found = {};

      for (const root of searchRoots) {
        let entries = [];
        try { entries = fs.readdirSync(root, { withFileTypes: true }); } catch { continue; }
        for (const ent of entries) {
          const full = path.join(root, ent.name);
          if (ent.isFile()) {
            const lower = ent.name.toLowerCase();
            for (const [k, exes] of Object.entries(targets)) {
              if (!found[k] && exes.some(x => x.toLowerCase() === lower)) found[k] = full;
            }
          } else if (ent.isDirectory() && /^(duckstation|pcsx2|rpcs3|ryujinx|yuzu|suyu|retroarch|snes9x|mgba|emulators)/i.test(ent.name)) {
            let sub = [];
            try { sub = fs.readdirSync(full, { withFileTypes: true }); } catch { continue; }
            for (const s of sub) {
              if (s.isFile()) {
                const lower = s.name.toLowerCase();
                for (const [k, exes] of Object.entries(targets)) {
                  if (!found[k] && exes.some(x => x.toLowerCase() === lower)) found[k] = path.join(full, s.name);
                }
              }
            }
          }
        }
      }
      return sendJson(200, { success: true, emulators: found });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Launch Game Process with Process Tree Tracking (Agente 3)
  // ------------------------------------------------------------------------
  if (pathname === '/api/library/launch' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { id, emulatorPath, emulatorArgs } = body;
      const libFile = path.join(__dirname, 'library_installations.json');
      let libItems = [];
      if (fs.existsSync(libFile)) {
        try { libItems = JSON.parse(fs.readFileSync(libFile, 'utf8')); } catch {}
      }
      const item = libItems.find(i => i.id === id);
      if (!item) return sendJson(404, { success: false, error: 'Jogo não encontrado na biblioteca' });

      // Prevenção rigorosa de arranque duplicado acidental do mesmo jogo
      if (activeGameSessions.has(item.id)) {
        const existingSession = activeGameSessions.get(item.id);
        if (checkWindowsProcessAlive(existingSession.rootPid)) {
          return sendJson(409, {
            success: false,
            error: 'O jogo já se encontra em execução!',
            pid: existingSession.rootPid,
            elapsedSeconds: existingSession.elapsedSeconds
          });
        } else {
          activeGameSessions.delete(item.id);
        }
      }
      
      // Auto-recuperação do executável se o caminho registrado não existir
      let exePath = item.executable_path;
      let workingDir = item.working_dir;

      if (!exePath || !fs.existsSync(exePath)) {
        let resolved = null;
        if (workingDir && fs.existsSync(workingDir)) {
          try {
            const files = fs.readdirSync(workingDir);
            const found = files.find(f => f.endsWith('.exe'));
            if (found) resolved = { exe: path.join(workingDir, found), wd: workingDir };
            if (!resolved) {
              for (const f of files) {
                const sub = path.join(workingDir, f);
                if (fs.statSync(sub).isDirectory()) {
                  const subFiles = fs.readdirSync(sub);
                  const subExe = subFiles.find(sf => sf.endsWith('.exe'));
                  if (subExe) { resolved = { exe: path.join(sub, subExe), wd: sub }; break; }
                }
              }
            }
          } catch {}
        }

        if (!resolved) {
          const tLower = (item.title || '').toLowerCase();
          if (tLower.includes('zelda') || tLower.includes('ocarina')) {
            const cand = 'D:\\Games\\RecompLauncher\\Nintendo Switch\\Zelda Ocarina of Time\\Longshot\\longshot.exe';
            if (fs.existsSync(cand)) resolved = { exe: cand, wd: path.dirname(cand) };
          } else if (tLower.includes('wipeout')) {
            const cand = 'D:\\Games\\RecompLauncher\\Playstation\\wipeout\\WipEout.exe';
            if (fs.existsSync(cand)) resolved = { exe: cand, wd: path.dirname(cand) };
          }
        }

        if (resolved) {
          exePath = resolved.exe;
          workingDir = resolved.wd;
          item.executable_path = exePath;
          item.working_dir = workingDir;
          item.status = 'ready';
          try { fs.writeFileSync(libFile, JSON.stringify(libItems, null, 2), 'utf8'); } catch {}
        } else {
          return sendJson(400, { success: false, error: 'Executável não encontrado: ' + item.executable_path });
        }
      }

      const args = [];
      if (item.launch_arguments && item.launch_arguments.trim()) {
        const matches = item.launch_arguments.trim().match(/(?:[^\s"]+|"[^"]*")+/g) || [];
        for (const m of matches) {
          args.push(m.replace(/^"|"$/g, ''));
        }
      }

      let launchTarget = exePath;
      let effectiveWd = path.dirname(exePath);
      if (workingDir && fs.existsSync(workingDir)) {
        if (workingDir.toLowerCase() === path.dirname(exePath).toLowerCase() || fs.existsSync(path.join(workingDir, path.basename(exePath)))) {
          effectiveWd = workingDir;
        }
      }

      if (emulatorPath && fs.existsSync(emulatorPath)) {
        const emuArgs = [];
        if (emulatorArgs && String(emulatorArgs).trim()) {
          const emuMatches = String(emulatorArgs).trim().match(/(?:[^\s"]+|"[^"]*")+/g) || [];
          for (const m of emuMatches) emuArgs.push(m.replace(/^"|"$/g, ''));
        }
        args.unshift(...emuArgs);
        args.push(exePath);
        launchTarget = emulatorPath;
        effectiveWd = path.dirname(emulatorPath);
      }

      console.log(`[Launch Game] Spawning Process Tree Root: ${launchTarget} args:`, args, `cwd: ${effectiveWd}`);
      const { spawn } = require('child_process');
      const child = spawn(launchTarget, args, {
        cwd: effectiveWd,
        detached: true,
        stdio: 'ignore'
      });
      child.unref();

      const startTime = Date.now();
      const sessionObj = {
        id: item.id,
        title: item.title,
        exePath: exePath,
        workingDir: effectiveWd,
        exeBasename: path.basename(exePath).toLowerCase(),
        rootPid: child.pid,
        childPids: new Set(),
        startTime: startTime,
        elapsedSeconds: 0,
        lastChildCheck: Date.now()
      };

      activeGameSessions.set(item.id, sessionObj);

      // Atualizar presença no Discord
      updateDiscordPresence({
        title: item.title,
        platform: item.platform || 'PC',
        startTime: startTime
      });

      child.on('error', (err) => {
        console.error(`[Launch Game Error] Failed to start ${exePath}:`, err.message);
        activeGameSessions.delete(item.id);
        updateDiscordPresence(null);
      });

      return sendJson(200, {
        success: true,
        pid: child.pid,
        title: item.title,
        message: `Iniciando ${item.title}...`
      });
    } catch (err) {
      console.error('[Launch Game Error]', err);
      return sendJson(500, { success: false, error: err.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Authentication & Accounts (Agente 4)
  // ------------------------------------------------------------------------
  if (pathname === '/api/auth/current' && req.method === 'GET') {
    try {
      const accData = getAccountsData();
      const profData = getProfilesData();
      const activeAcc = accData.accounts.find(a => a.id === accData.activeAccountId) || accData.accounts[0];
      const activeProf = profData.profiles.find(p => p.id === (activeAcc?.profileId || profData.activeProfileId)) || profData.profiles[0];
      const safeAcc = activeAcc ? {
        id: activeAcc.id,
        provider: activeAcc.provider || 'local',
        isGoogle: activeAcc.provider === 'google',
        cloudAccountId: activeAcc.cloudAccountId || null,
        useForSaves: activeAcc.useForSaves !== false,
        username: activeAcc.username,
        name: activeAcc.username,
        email: activeAcc.email,
        avatar: activeAcc.avatar || 'icons/icon.png',
        profileId: activeAcc.profileId,
        createdAt: activeAcc.createdAt
      } : null;
      return sendJson(200, { success: true, account: safeAcc, profile: activeProf });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/auth/google/account-data' && req.method === 'DELETE') {
    try {
      const accData = getAccountsData();
      const activeAcc = accData.accounts.find(a => a.id === accData.activeAccountId) || accData.accounts[0];
      const state = loadCloudAccountsState();
      const cloudAcc = (activeAcc?.cloudAccountId && state.accounts.find(a => a.id === activeAcc.cloudAccountId))
        || state.accounts.find(a => a.provider === 'gdrive_oauth' && (a.email || '').toLowerCase() === (activeAcc?.email || '').toLowerCase())
        || (activeAcc?.provider === 'google' ? state.accounts.find(a => a.provider === 'gdrive_oauth') : null);
      if (!cloudAcc) {
        return sendJson(404, { success: false, error: 'Nenhuma conta Google associada.' });
      }
      const deletedCount = await deleteAccountStateFromDrive({ state, cloudAccount: cloudAcc });
      const cfg = loadConfig();
      delete cfg.accountSyncAt;
      saveConfig(cfg);
      return sendJson(200, { success: true, deletedCount });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/auth/google/sync' && req.method === 'POST') {
    try {
      const body = await readBodyJson().catch(() => ({}));
      const mode = body.mode === 'push' ? 'push' : 'startup';
      const accData = getAccountsData();
      const activeAcc = accData.accounts.find(a => a.id === accData.activeAccountId) || accData.accounts[0];
      const state = loadCloudAccountsState();
      const cloudAcc = (activeAcc?.cloudAccountId && state.accounts.find(a => a.id === activeAcc.cloudAccountId))
        || state.accounts.find(a => a.provider === 'gdrive_oauth' && (a.email || '').toLowerCase() === (activeAcc?.email || '').toLowerCase())
        || (activeAcc?.provider === 'google' ? state.accounts.find(a => a.provider === 'gdrive_oauth') : null);
      if (!cloudAcc) {
        return sendJson(200, { success: false, skipped: true, reason: 'Nenhuma conta Google associada para sincronizar.' });
      }
      const result = await syncAccountStateWithDrive({
        state,
        cloudAccount: cloudAcc,
        mode,
        clientPreferences: body.preferences || null
      });
      return sendJson(200, { success: true, ...result });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/auth/register' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const username = (body.username || body.name || '').trim();
      const email = (body.email || '').trim().toLowerCase();
      const password = (body.password || '').trim();
      const avatar = body.avatar || 'icons/icon.png';

      if (!username) return sendJson(400, { success: false, error: 'Nome de utilizador é obrigatório' });
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return sendJson(400, { success: false, error: 'Endereço de email inválido' });
      }
      if (!password || password.length < 4) {
        return sendJson(400, { success: false, error: 'A palavra-passe deve ter pelo menos 4 caracteres' });
      }

      const accData = getAccountsData();
      if (accData.accounts.some(a => a.email === email)) {
        return sendJson(409, { success: false, error: 'Já existe uma conta registada com este endereço de email' });
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const hash = hashPassword(password, salt);
      const newAccId = 'acc_' + Date.now();
      const newProfId = 'prof_' + Date.now();

      const newAccount = {
        id: newAccId,
        username,
        email,
        passwordSalt: salt,
        passwordHash: hash,
        avatar,
        profileId: newProfId,
        createdAt: new Date().toISOString()
      };

      const profData = getProfilesData();
      const newProf = {
        id: newProfId,
        name: username,
        avatar,
        avatarUrl: null,
        createdAt: new Date().toISOString(),
        level: 1,
        xp: 0,
        totalPlaytimeSeconds: 0,
        gamesPlayedCount: 0,
        favorites: [],
        achievements: [],
        gameAchievements: {}
      };

      accData.accounts.push(newAccount);
      accData.activeAccountId = newAccId;
      profData.profiles.push(newProf);
      profData.activeProfileId = newProfId;

      saveAccountsData(accData);
      saveProfilesData(profData);

      const safeAcc = {
        id: newAccount.id,
        username: newAccount.username,
        name: newAccount.username,
        email: newAccount.email,
        avatar: newAccount.avatar,
        profileId: newAccount.profileId,
        createdAt: newAccount.createdAt
      };

      return sendJson(200, { success: true, message: 'Conta criada com sucesso!', user: safeAcc, account: safeAcc, profile: newProf });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const identifier = (body.email || body.username || '').trim().toLowerCase();
      const password = (body.password || '').trim();

      if (!identifier || !password) {
        return sendJson(400, { success: false, error: 'Email/Nome de utilizador e palavra-passe são obrigatórios' });
      }

      const accData = getAccountsData();
      const account = accData.accounts.find(a => a.email.toLowerCase() === identifier || a.username.toLowerCase() === identifier);
      if (!account) {
        return sendJson(401, { success: false, error: 'Credenciais incorretas. Conta não encontrada.' });
      }

      const computedHash = hashPassword(password, account.passwordSalt);
      const bufA = Buffer.from(String(computedHash), 'hex');
      const bufB = Buffer.from(String(account.passwordHash || ''), 'hex');
      if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
        return sendJson(401, { success: false, error: 'Palavra-passe incorreta.' });
      }

      accData.activeAccountId = account.id;
      const profData = getProfilesData();
      if (account.profileId && profData.profiles.some(p => p.id === account.profileId)) {
        profData.activeProfileId = account.profileId;
      }
      saveAccountsData(accData);
      saveProfilesData(profData);

      const activeProf = profData.profiles.find(p => p.id === profData.activeProfileId) || profData.profiles[0];
      const safeAcc = {
        id: account.id,
        username: account.username,
        name: account.username,
        email: account.email,
        avatar: account.avatar,
        profileId: account.profileId,
        createdAt: account.createdAt
      };

      return sendJson(200, { success: true, message: 'Sessão iniciada com sucesso!', user: safeAcc, account: safeAcc, profile: activeProf });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/auth/accounts' && req.method === 'GET') {
    try {
      const accData = getAccountsData();
      const profData = getProfilesData();
      const safeAccounts = accData.accounts.map(a => {
        const prof = profData.profiles.find(p => p.id === a.profileId);
        return {
          id: a.id,
          username: a.username,
          name: a.username,
          email: a.email,
          avatar: a.avatar || 'icons/icon.png',
          profileId: a.profileId,
          level: prof?.level || 1,
          xp: prof?.xp || 0,
          createdAt: a.createdAt
        };
      });
      return sendJson(200, { success: true, activeAccountId: accData.activeAccountId, accounts: safeAccounts });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname.startsWith('/api/auth/accounts/') && req.method === 'DELETE') {
    try {
      const targetId = decodeURIComponent(pathname.replace('/api/auth/accounts/', '')).trim();
      if (!targetId) return sendJson(400, { success: false, error: 'ID da conta obrigatório' });
      const accData = getAccountsData();
      const targetAcc = accData.accounts.find(a => a.id === targetId);
      if (!targetAcc) return sendJson(404, { success: false, error: 'Conta não encontrada' });
      if (targetAcc.id === 'acc_default' || accData.accounts.length <= 1) {
        return sendJson(400, { success: false, error: 'Não é possível remover a conta principal predefinida.' });
      }

      accData.accounts = accData.accounts.filter(a => a.id !== targetId);
      if (accData.activeAccountId === targetId) {
        accData.activeAccountId = accData.accounts[0]?.id || 'acc_default';
      }
      saveAccountsData(accData);

      const profData = getProfilesData();
      if (targetAcc.profileId && targetAcc.profileId !== 'prof_default') {
        profData.profiles = profData.profiles.filter(p => p.id !== targetAcc.profileId);
      }
      const nextActiveAcc = accData.accounts.find(a => a.id === accData.activeAccountId) || accData.accounts[0];
      if (profData.activeProfileId === targetAcc.profileId || !profData.profiles.some(p => p.id === profData.activeProfileId)) {
        profData.activeProfileId = nextActiveAcc?.profileId || profData.profiles[0]?.id || 'prof_default';
      }
      saveProfilesData(profData);

      // Remover também a ligação local em cloud_accounts.json se associada
      try {
        const cState = loadCloudAccountsState();
        const prevLen = cState.accounts.length;
        cState.accounts = cState.accounts.filter(ca =>
          ca.id !== targetAcc.cloudAccountId &&
          (ca.email || '').toLowerCase() !== (targetAcc.email || '').toLowerCase()
        );
        if (cState.accounts.length !== prevLen) {
          if (!cState.accounts.some(ca => ca.id === cState.defaultAccountId)) {
            cState.defaultAccountId = cState.accounts[0]?.id || null;
          }
          saveCloudAccountsState(cState);
        }
      } catch {}

      return sendJson(200, { success: true, activeAccountId: accData.activeAccountId });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/auth/switch' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const accountId = body.accountId || body.userId || body.id;
      const accData = getAccountsData();
      const found = accData.accounts.find(a => a.id === accountId);
      if (!found) return sendJson(404, { success: false, error: 'Conta não encontrada' });
      accData.activeAccountId = found.id;
      saveAccountsData(accData);

      const profData = getProfilesData();
      if (found.profileId && profData.profiles.some(p => p.id === found.profileId)) {
        profData.activeProfileId = found.profileId;
        saveProfilesData(profData);
      }
      const activeProf = profData.profiles.find(p => p.id === profData.activeProfileId) || profData.profiles[0];
      return sendJson(200, {
        success: true,
        account: { id: found.id, username: found.username, email: found.email, avatar: found.avatar },
        profile: activeProf
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    try {
      const accData = getAccountsData();
      accData.activeAccountId = 'acc_default';
      saveAccountsData(accData);
      const profData = getProfilesData();
      profData.activeProfileId = 'prof_default';
      saveProfilesData(profData);
      return sendJson(200, { success: true, message: 'Sessão terminada com sucesso' });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Profiles & Accounts (Agente 4)
  // ------------------------------------------------------------------------
  if (pathname === '/api/profiles' && req.method === 'GET') {
    try {
      const data = getProfilesData();
      const accData = getAccountsData();
      const enrichedProfiles = (data.profiles || []).map(p => {
        const linkedAcc = (accData.accounts || []).find(a => a.profileId === p.id);
        return {
          ...p,
          email: linkedAcc?.email || p.email || null,
          provider: linkedAcc?.provider || 'local'
        };
      });
      return sendJson(200, { success: true, ...data, profiles: enrichedProfiles });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/profiles' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const name = (body.name || '').trim();
      if (!name) return sendJson(400, { success: false, error: 'Nome de perfil obrigatório' });
      const data = getProfilesData();
      const newProf = {
        id: 'prof_' + Date.now(),
        name: name,
        avatar: body.avatar || 'gamer-1',
        avatarUrl: body.avatarUrl || null,
        createdAt: new Date().toISOString(),
        level: 1,
        xp: 0,
        totalPlaytimeSeconds: 0,
        gamesPlayedCount: 0,
        favorites: [],
        achievements: []
      };
      data.profiles.push(newProf);
      saveProfilesData(data);
      return sendJson(201, { success: true, profile: newProf });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/profiles/active' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const id = body.profileId || body.id;
      const data = getProfilesData();
      const found = data.profiles.find(p => p.id === id);
      if (!found) return sendJson(404, { success: false, error: 'Perfil não encontrado' });
      data.activeProfileId = id;
      saveProfilesData(data);
      return sendJson(200, { success: true, activeProfile: found });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname.startsWith('/api/profiles/') && req.method === 'PUT') {
    try {
      const profId = decodeURIComponent(pathname.replace('/api/profiles/', ''));
      const body = await readBodyJson();
      const data = getProfilesData();
      const target = data.profiles.find(p => p.id === profId);
      if (!target) return sendJson(404, { success: false, error: 'Perfil não encontrado' });
      if (body.name) target.name = body.name.trim();
      if (body.avatar) target.avatar = body.avatar;
      if (body.avatarUrl !== undefined) target.avatarUrl = body.avatarUrl;
      if (body.customProfile !== undefined) target.customProfile = !!body.customProfile;
      else if (body.name || body.avatar || body.avatarUrl !== undefined) target.customProfile = true;
      target.profileUpdatedAt = new Date().toISOString();
      saveProfilesData(data);

      // Sync customization to linked account in accounts.json
      try {
        const accData = getAccountsData();
        const linked = accData.accounts.find(a => a.profileId === profId);
        if (linked) {
          if (body.name) linked.username = target.name;
          if (body.avatarUrl || body.avatar) linked.avatar = target.avatarUrl || target.avatar;
          linked.customProfile = true;
          saveAccountsData(accData);
        }
      } catch {}

      return sendJson(200, { success: true, profile: target });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname.startsWith('/api/profiles/') && req.method === 'DELETE') {
    try {
      const profId = decodeURIComponent(pathname.replace('/api/profiles/', ''));
      const data = getProfilesData();
      if (data.profiles.length <= 1) return sendJson(400, { success: false, error: 'Não é possível eliminar o único perfil existente' });
      data.profiles = data.profiles.filter(p => p.id !== profId);
      if (data.activeProfileId === profId) {
        data.activeProfileId = data.profiles[0].id;
      }
      saveProfilesData(data);
      return sendJson(200, { success: true, activeProfileId: data.activeProfileId });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Real In-Game Achievements (Conquistas Reais dos Jogos via Emuladores & Steam)
  // ------------------------------------------------------------------------
  if (pathname === '/api/game-achievements' && req.method === 'GET') {
    try {
      const rawTitle = parsedUrl.searchParams.get('title') || '';
      const gameId = parsedUrl.searchParams.get('gameId') || '';
      let appId = parsedUrl.searchParams.get('appId') || '';
      const executablePath = parsedUrl.searchParams.get('executablePath') || '';
      const workingDir = parsedUrl.searchParams.get('workingDir') || '';
      const cleanTitle = rawTitle.toLowerCase().replace(/[:\-_—–\.\,\'\"\\\/\|]+/g, ' ').replace(/\s+/g, ' ').trim();

      // Resolver AppID se ainda não foi fornecido
      if (!appId || !/^\d+$/.test(appId)) {
        appId = await resolveSteamAppId(rawTitle, executablePath, workingDir);
      }

      let enriched = [];
      let gameTitle = rawTitle;

      if (appId) {
        const gameDir = workingDir || (executablePath && fs.existsSync(executablePath) ? path.dirname(executablePath) : null);
        const schema = await fetchSteamAchievementsSchema(appId, gameDir);
        const unlockedMap = scanUnlockedAchievementsForApp(appId, gameDir);

        if (Array.isArray(schema) && schema.length > 0) {
          enriched = schema.map(a => {
            const achKey = (a.name || '').toLowerCase();
            const localUnlock = unlockedMap.get(achKey);
            const isUnlocked = !!(localUnlock && localUnlock.achieved);
            const unlockTimestamp = localUnlock?.unlockTime || null;
            let unlockDateStr = null;
            if (unlockTimestamp) {
              try {
                unlockDateStr = new Date(unlockTimestamp * 1000).toLocaleString('pt-PT', {
                  day: '2-digit', month: '2-digit', year: 'numeric',
                  hour: '2-digit', minute: '2-digit'
                });
              } catch {}
            }

            // Calcular raridade estimada
            let rarity = 'comum';
            const pct = typeof a.globalUnlockPercentage === 'number' ? a.globalUnlockPercentage : null;
            if (pct !== null) {
              if (pct < 10) rarity = 'lendario';
              else if (pct < 25) rarity = 'muito-raro';
              else if (pct < 50) rarity = 'raro';
              else if (pct < 75) rarity = 'incomum';
            }

            return {
              id: a.name,
              name: a.name,
              title: a.displayName || a.name || 'Conquista',
              displayName: a.displayName || a.name || 'Conquista',
              description: a.description || '',
              icon: a.icon || `https://shared.steamstatic.com/community_assets/images/apps/${appId}/${a.name}.jpg`,
              icongray: a.icongray || a.icon || null,
              points: a.points || 50,
              xp: a.points || 50,
              globalUnlockPercentage: pct,
              rarity,
              hidden: !!a.hidden,
              unlocked: isUnlocked,
              unlockTime: unlockTimestamp,
              unlockDate: unlockDateStr,
              source: localUnlock?.source || null
            };
          });
        }
      }

      // Fallback: se não tiver schema Steam, verificar game_achievements.json + Recomp/Console packs + milestones
      if (enriched.length === 0 && cleanTitle) {
        const reqLang = parsedUrl.searchParams.get('lang') === 'en-US' ? 'en' : 'pt';
        const achDb = getGameAchievementsData();
        let manualList = null;
        for (const [key, list] of Object.entries(achDb.games || {})) {
          if (key && (cleanTitle === key || cleanTitle.includes(key) || key.includes(cleanTitle))) {
            manualList = list;
            break;
          }
        }

        const BUILTIN_NONSTEAM_PACKS = [
          {
            match: /ocarina of time|hookshot|longshot|ship of harkinian/i,
            items: [
              { id: 'oot_kokiri', titlePt: 'Espada Kokiri', titleEn: 'Kokiri Sword', descPt: 'Obtenha a Espada Kokiri na Floresta Kokiri.', descEn: 'Obtain the Kokiri Sword in Kokiri Forest.', xp: 50, rarity: 'comum', icon: '🗡️' },
              { id: 'oot_deku', titlePt: 'Guardião da Árvore Deku', titleEn: 'Deku Tree Guardian', descPt: 'Derrote a Rainha Gohma e conquiste a Esmeralda Kokiri.', descEn: 'Defeat Queen Gohma and claim the Kokiri Emerald.', xp: 100, rarity: 'incomum', icon: '💎' },
              { id: 'oot_master', titlePt: 'Lenda do Tempo', titleEn: 'Hero of Time', descPt: 'Empunhe a Master Sword no Templo do Tempo.', descEn: 'Draw the Master Sword in the Temple of Time.', xp: 150, rarity: 'raro', hidden: true, icon: '⚔️' },
              { id: 'oot_ganon', titlePt: 'Salvador de Hyrule', titleEn: 'Savior of Hyrule', descPt: 'Derrote Ganondorf e sele o mal em Hyrule.', descEn: 'Defeat Ganondorf and seal evil away from Hyrule.', xp: 300, rarity: 'lendario', hidden: true, icon: '👑' }
            ]
          },
          {
            match: /majora/i,
            items: [
              { id: 'mm_mask', titlePt: 'Primeiro Ciclo', titleEn: 'First Cycle', descPt: 'Recupere a Ocarina do Tempo e toque a Canção do Tempo.', descEn: 'Recover the Ocarina of Time and play the Song of Time.', xp: 75, rarity: 'comum', icon: '🎭' },
              { id: 'mm_woodfall', titlePt: 'Purificação de Woodfall', titleEn: 'Woodfall Cleansed', descPt: 'Derrote Odolwa e liberte o primeiro gigante.', descEn: 'Defeat Odolwa and free the first giant.', xp: 120, rarity: 'raro', icon: '🌿' },
              { id: 'mm_moon', titlePt: 'Amanhecer de Termina', titleEn: 'Dawn of a New Day', descPt: 'Derrote Majora e salve Termina da queda da Lua.', descEn: 'Defeat Majora and save Termina from the falling Moon.', xp: 300, rarity: 'lendario', hidden: true, icon: '🌙' }
            ]
          },
          {
            match: /wipeout/i,
            items: [
              { id: 'wo_pilot', titlePt: 'Piloto Anti-Gravidade', titleEn: 'Anti-Gravity Pilot', descPt: 'Complete a sua primeira corrida no circuito Venom.', descEn: 'Complete your first race in the Venom class.', xp: 50, rarity: 'comum', icon: '🚀' },
              { id: 'wo_gold', titlePt: 'Ouro em Altima VII', titleEn: 'Altima VII Gold', descPt: 'Termine em 1º lugar em Altima VII sem destruir a nave.', descEn: 'Finish 1st on Altima VII without destroying your craft.', xp: 125, rarity: 'raro', icon: '🥇' },
              { id: 'wo_rapier', titlePt: 'Mestre Rapier', titleEn: 'Rapier Class Master', descPt: 'Vença o campeonato na categoria Rapier.', descEn: 'Win the championship in the Rapier class.', xp: 250, rarity: 'lendario', hidden: true, icon: '🏆' }
            ]
          },
          {
            match: /super mario 64|sm64/i,
            items: [
              { id: 'sm64_bob', titlePt: 'Rei Bob-omb', titleEn: 'King Bob-omb', descPt: 'Consiga a primeira Power Star em Bob-omb Battlefield.', descEn: 'Collect the first Power Star in Bob-omb Battlefield.', xp: 50, rarity: 'comum', icon: '⭐' },
              { id: 'sm64_bowser', titlePt: 'Até Sempre, Bowser', titleEn: 'So Long, Bowser', descPt: 'Derrote Bowser no mundo final com 70+ estrelas.', descEn: 'Defeat Bowser in the final stage with 70+ stars.', xp: 250, rarity: 'lendario', hidden: true, icon: '🔥' }
            ]
          }
        ];

        const matchedBuiltin = !manualList ? BUILTIN_NONSTEAM_PACKS.find(p => p.match.test(cleanTitle)) : null;
        if (matchedBuiltin) {
          manualList = matchedBuiltin.items.map(it => ({
            id: it.id,
            name: it.id,
            title: reqLang === 'en' ? it.titleEn : it.titlePt,
            displayName: reqLang === 'en' ? it.titleEn : it.titlePt,
            description: reqLang === 'en' ? it.descEn : it.descPt,
            xp: it.xp,
            points: it.xp,
            rarity: it.rarity || 'comum',
            hidden: !!it.hidden,
            icon: it.icon || '🏆',
            source: 'Recomp / Console'
          }));
        }

        // Universal milestone achievements fallback based on actual library playtime
        let playSecs = 0;
        let hasPlayed = false;
        try {
          const libItems = getLibraryInstallations();
          const libMatch = libItems.find(i => (gameId && i.id === gameId) || (i.title && i.title.toLowerCase().includes(cleanTitle)));
          if (libMatch) {
            playSecs = Number(libMatch.total_play_time_seconds) || 0;
            hasPlayed = playSecs > 0 || !!libMatch.last_played_at;
          }
        } catch {}

        if (!manualList || manualList.length === 0) {
          manualList = [
            {
              id: 'ms_first_launch',
              name: 'ms_first_launch',
              title: reqLang === 'en' ? 'First Launch' : 'Primeira Sessão',
              displayName: reqLang === 'en' ? 'First Launch' : 'Primeira Sessão',
              description: reqLang === 'en' ? 'Start playing this title in AZMEUS.' : 'Inicie este jogo através do AZMEUS.',
              xp: 50, points: 50, rarity: 'comum', autoUnlocked: hasPlayed, source: 'AZMEUS'
            },
            {
              id: 'ms_1h',
              name: 'ms_1h',
              title: reqLang === 'en' ? 'Warming Up (1h)' : 'Aquecimento (1h)',
              displayName: reqLang === 'en' ? 'Warming Up (1h)' : 'Aquecimento (1h)',
              description: reqLang === 'en' ? 'Reach 1 hour of total playtime.' : 'Alcance 1 hora de tempo total de jogo.',
              xp: 100, points: 100, rarity: 'incomum', autoUnlocked: playSecs >= 3600, source: 'AZMEUS'
            },
            {
              id: 'ms_5h',
              name: 'ms_5h',
              title: reqLang === 'en' ? 'Dedicated Player (5h)' : 'Jogador Dedicado (5h)',
              displayName: reqLang === 'en' ? 'Dedicated Player (5h)' : 'Jogador Dedicado (5h)',
              description: reqLang === 'en' ? 'Reach 5 hours of total playtime.' : 'Alcance 5 horas de tempo total de jogo.',
              xp: 200, points: 200, rarity: 'raro', hidden: true, autoUnlocked: playSecs >= 18000, source: 'AZMEUS'
            }
          ];
        }

        if (manualList && manualList.length > 0) {
          const profData = getProfilesData();
          const activeProf = profData.profiles.find(p => p.id === profData.activeProfileId) || profData.profiles[0];
          const userGameAchs = (activeProf?.gameAchievements && (activeProf.gameAchievements[cleanTitle] || activeProf.gameAchievements[appId])) || [];
          const unlockedSet = new Set(userGameAchs);
          enriched = manualList.map(a => ({
            ...a,
            unlocked: unlockedSet.has(a.id) || !!a.autoUnlocked
          }));
        }
      }

      const unlockedCount = enriched.filter(a => a.unlocked).length;
      const totalCount = enriched.length;
      const completionPercentage = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;
      const totalPoints = enriched.filter(a => a.unlocked).reduce((sum, a) => sum + (a.xp || a.points || 50), 0);

      // Sincronizar com perfil ativo
      if (unlockedCount > 0) {
        try {
          const profData = getProfilesData();
          const activeProf = profData.profiles.find(p => p.id === profData.activeProfileId) || profData.profiles[0];
          if (!activeProf.gameAchievements) activeProf.gameAchievements = {};
          const keyToSave = appId || cleanTitle;
          activeProf.gameAchievements[keyToSave] = enriched.filter(a => a.unlocked).map(a => a.id);
          saveProfilesData(profData);
        } catch {}
      }

      return sendJson(200, {
        success: true,
        appId: appId || null,
        gameTitle,
        canonicalKey: cleanTitle,
        total: totalCount,
        unlockedCount,
        completionPercentage,
        totalPoints,
        achievements: enriched
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // Desbloqueio manual / forçado (se necessário)
  if (pathname === '/api/game-achievements/unlock' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const rawTitle = body.gameTitle || body.title || '';
      const achievementId = body.achievementId || body.id;
      if (!rawTitle || !achievementId) {
        return sendJson(400, { success: false, error: 'gameTitle e achievementId são obrigatórios' });
      }
      const cleanTitle = rawTitle.toLowerCase().replace(/[:\-_—–\.\,\'\"\\\/\|]+/g, ' ').replace(/\s+/g, ' ').trim();
      const profData = getProfilesData();
      const activeProf = profData.profiles.find(p => p.id === profData.activeProfileId) || profData.profiles[0];
      if (!activeProf.gameAchievements) activeProf.gameAchievements = {};
      if (!Array.isArray(activeProf.gameAchievements[cleanTitle])) activeProf.gameAchievements[cleanTitle] = [];

      const currentList = activeProf.gameAchievements[cleanTitle];
      const newlyUnlocked = !currentList.includes(achievementId);
      if (newlyUnlocked) {
        currentList.push(achievementId);
        activeProf.xp = (activeProf.xp || 0) + (body.xp || 75);
        activeProf.level = Math.floor((activeProf.xp || 0) / 250) + 1;
        saveProfilesData(profData);
      }

      return sendJson(200, {
        success: true,
        newlyUnlocked,
        achievementId,
        gameKey: cleanTitle,
        newXp: activeProf.xp,
        newLevel: activeProf.level
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // Resumo de conquistas de todos os jogos locais instalados e emulados
  if (pathname === '/api/game-achievements/summary' && req.method === 'GET') {
    try {
      const forceRefresh = parsedUrl.searchParams.get('refresh') === 'true';
      const fastMode = parsedUrl.searchParams.get('fast') === '1';
      const now = Date.now();
      const cacheFresh = _achSummaryCache.data && (now - _achSummaryCache.builtAt) < 5 * 60 * 1000;

      if (!forceRefresh && cacheFresh) {
        return sendJson(200, _achSummaryCache.data);
      }

      if (!forceRefresh && fastMode) {
        const fastPayload = await buildAchievementsSummaryPayload({ fast: true });
        if (!_achSummaryCache.data) _achSummaryCache.data = fastPayload;
        if (!_achSummaryCache.enriching) {
          _achSummaryCache.enriching = true;
          setImmediate(async () => {
            try {
              const full = await buildAchievementsSummaryPayload({ fast: false });
              _achSummaryCache.data = full;
              _achSummaryCache.builtAt = Date.now();
            } catch {}
            finally { _achSummaryCache.enriching = false; }
          });
        }
        return sendJson(200, fastPayload);
      }

      const fullPayload = await buildAchievementsSummaryPayload({ fast: false });
      _achSummaryCache.data = fullPayload;
      _achSummaryCache.builtAt = Date.now();
      return sendJson(200, fullPayload);
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // Verificação e re-escaneamento instantâneo de conquistas locais
  if (pathname === '/api/game-achievements/scan' && req.method === 'POST') {
    try {
      _achSummaryCache.data = null;
      _achSummaryCache.builtAt = 0;
      const discovered = scanAllLocalEmulatorsAchievements();
      const newlyUnlockedList = [];
      let totalUnlockedNow = 0;
      let totalXpGained = 0;

      for (const [appId, item] of discovered.entries()) {
        const schema = await fetchSteamAchievementsSchema(appId, null);
        const schemaMap = new Map();
        if (Array.isArray(schema)) {
          for (const s of schema) {
            schemaMap.set((s.name || '').toLowerCase(), s);
          }
        }

        for (const [achKey, val] of item.unlockedMap.entries()) {
          totalUnlockedNow++;
          const cacheKey = `${appId}:${achKey}`;
          if (!lastKnownUnlockedCache.has(cacheKey)) {
            lastKnownUnlockedCache.set(cacheKey, val.unlockTime || Date.now());
            const s = schemaMap.get(achKey);
            const xp = s?.points || 50;
            totalXpGained += xp;
            newlyUnlockedList.push({
              appId,
              name: val.name,
              displayName: s?.displayName || val.name,
              description: s?.description || '',
              icon: s?.icon || `https://shared.steamstatic.com/community_assets/images/apps/${appId}/${val.name}.jpg`,
              xp,
              source: val.source
            });
          }
        }
      }

      // Atualizar XP e nível do perfil ativo se houver novidades
      if (totalXpGained > 0) {
        try {
          const profData = getProfilesData();
          const activeProf = profData.profiles.find(p => p.id === profData.activeProfileId) || profData.profiles[0];
          activeProf.xp = (activeProf.xp || 0) + totalXpGained;
          activeProf.level = Math.floor((activeProf.xp || 0) / 250) + 1;
          saveProfilesData(profData);
        } catch {}
      }

      return sendJson(200, {
        success: true,
        newlyUnlocked: newlyUnlockedList,
        totalUnlocked: totalUnlockedNow,
        totalXpGained
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // Verificação rápida periódica durante a execução de um jogo
  if (pathname === '/api/game-achievements/check-recent' && req.method === 'GET') {
    try {
      const appId = parsedUrl.searchParams.get('appId') || '';
      const workingDir = parsedUrl.searchParams.get('workingDir') || '';
      const newlyUnlockedList = [];

      if (appId) {
        const schema = await fetchSteamAchievementsSchema(appId, workingDir);
        const unlockedMap = scanUnlockedAchievementsForApp(appId, workingDir);
        const schemaMap = new Map();
        if (Array.isArray(schema)) {
          for (const s of schema) schemaMap.set((s.name || '').toLowerCase(), s);
        }

        for (const [achKey, val] of unlockedMap.entries()) {
          const cacheKey = `${appId}:${achKey}`;
          if (!lastKnownUnlockedCache.has(cacheKey)) {
            lastKnownUnlockedCache.set(cacheKey, val.unlockTime || Date.now());
            const s = schemaMap.get(achKey);
            newlyUnlockedList.push({
              appId,
              name: val.name,
              displayName: s?.displayName || val.name,
              description: s?.description || '',
              icon: s?.icon || `https://shared.steamstatic.com/community_assets/images/apps/${appId}/${val.name}.jpg`,
              xp: s?.points || 50,
              source: val.source
            });
          }
        }
      }

      return sendJson(200, {
        success: true,
        hasNew: newlyUnlockedList.length > 0,
        newlyUnlocked: newlyUnlockedList
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Launcher Achievements (Agente 4)
  // ------------------------------------------------------------------------
  if (pathname === '/api/achievements' && req.method === 'GET') {
    try {
      const data = getProfilesData();
      const activeProf = data.profiles.find(p => p.id === data.activeProfileId) || data.profiles[0];
      const unlockedSet = new Set(activeProf?.achievements || []);
      const enriched = LAUNCHER_ACHIEVEMENTS.map(ach => ({
        ...ach,
        unlocked: unlockedSet.has(ach.id)
      }));
      return sendJson(200, {
        success: true,
        total: LAUNCHER_ACHIEVEMENTS.length,
        unlockedCount: unlockedSet.size,
        achievements: enriched
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/achievements/unlock' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const id = body.achievementId || body.id;
      const ach = LAUNCHER_ACHIEVEMENTS.find(a => a.id === id);
      if (!ach) return sendJson(404, { success: false, error: 'Conquista não encontrada' });
      const data = getProfilesData();
      const activeProf = data.profiles.find(p => p.id === data.activeProfileId) || data.profiles[0];
      if (activeProf && !activeProf.achievements.includes(id)) {
        activeProf.achievements.push(id);
        activeProf.xp = (activeProf.xp || 0) + (ach.xp || 50);
        activeProf.level = Math.floor((activeProf.xp || 0) / 250) + 1;
        saveProfilesData(data);
        return sendJson(200, { success: true, newlyUnlocked: true, achievement: ach, profile: activeProf });
      }
      return sendJson(200, { success: true, newlyUnlocked: false, achievement: ach });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Game Saves & Multi-Account Cloud Backup (Google Drive OAuth2 + Local)
  // (createLocalSaveZip, resolveCloudSyncTarget, collectLiveSaveFiles, computeFilesTreeHash, syncGameWithAccount hoisted to top-level)
  // ------------------------------------------------------------------------

  if (pathname === '/api/saves/detect' && req.method === 'GET') {
    try {
      const title = parsedUrl.searchParams.get('title') || '';
      const gameId = parsedUrl.searchParams.get('gameId') || '';
      const workingDir = parsedUrl.searchParams.get('workingDir') || '';
      const exePath = parsedUrl.searchParams.get('exePath') || '';
      const mappings = loadSaveMappings();
      const mapped = gameId && mappings[gameId] ? expandPortablePath(mappings[gameId].savePath) : null;
      const detected = detectSavePathsForGame(title, workingDir, exePath);
      if (mapped && fs.existsSync(mapped)) {
        const already = detected.some(d => d.path.toLowerCase() === mapped.toLowerCase());
        if (!already) {
          const stat = fs.statSync(mapped);
          detected.unshift({
            path: mapped,
            portablePath: mappings[gameId].savePath,
            isCustomMapped: true,
            isDirectory: stat.isDirectory(),
            sizeBytes: stat.size,
            lastModified: stat.mtime.toISOString()
          });
        }
      }
      return sendJson(200, {
        success: true,
        detected: detected.length > 0,
        detectedPaths: detected,
        primarySavePath: detected[0] || (mapped ? { path: mapped, isCustomMapped: true } : null),
        customMappedPath: mapped
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/saves/backup' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { id, title, savePath } = body;
      if (!id || !savePath || !fs.existsSync(savePath)) {
        return sendJson(400, { success: false, error: 'Caminho de save ou ID inválido' });
      }
      if (activeGameSessions.has(id)) {
        return sendJson(409, { success: false, error: 'Encerre o jogo antes de criar um snapshot de save.' });
      }
      const safeId = id.replace(/[^a-zA-Z0-9_\-]/g, '_');
      const targetDir = path.join(SAVES_DIR, safeId);
      if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

      const cloudState = loadCloudAccountsState();
      const maxSnaps = Number(cloudState.settings?.maxSnapshotsPerGame) || 3;
      const maxMB = Number(cloudState.settings?.maxSaveSizeMB) || 250;
      const excludeTemp = cloudState.settings?.excludeTempFiles !== false;

      const zipName = `save_${Date.now()}.zip`;
      const zipPath = path.join(targetDir, zipName);
      await createLocalSaveZip(savePath, zipPath, excludeTemp);

      const sha256 = computeFileSha256(zipPath);
      const zipStat = fs.statSync(zipPath);
      const sizeWarning = zipStat.size > (maxMB * 1024 * 1024)
        ? `Atenção: este snapshot tem ${(zipStat.size / (1024 * 1024)).toFixed(1)} MB (acima do limite recomendado de ${maxMB} MB).`
        : null;

      const meta = getGameSaveMeta(safeId);
      if (!meta.hashes) meta.hashes = {};
      meta.hashes[zipName] = sha256;
      meta.title = title || meta.title || id;
      meta.portableSavePath = tokenizeWindowsPath(savePath);
      saveGameSaveMeta(safeId, meta);

      const mappings = loadSaveMappings();
      mappings[id] = { savePath: tokenizeWindowsPath(savePath), title: title || id, updatedAt: new Date().toISOString() };
      saveSaveMappings(mappings);

      _savesBytesCache.builtAt = 0;
      const snapshots = rotateSnapshots(safeId, maxSnaps);
      return sendJson(200, {
        success: true,
        backupFile: zipName,
        backupPath: zipPath,
        sha256,
        sizeBytes: zipStat.size,
        sizeWarning,
        snapshots
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/saves/list' && req.method === 'GET') {
    try {
      const id = parsedUrl.searchParams.get('id') || '';
      if (!id) return sendJson(400, { success: false, error: 'ID de jogo obrigatório' });
      const safeId = id.replace(/[^a-zA-Z0-9_\-]/g, '_');
      const cloudState = loadCloudAccountsState();
      const maxSnaps = Number(cloudState.settings?.maxSnapshotsPerGame) || 3;
      const snapshots = rotateSnapshots(safeId, maxSnaps);
      const meta = getGameSaveMeta(safeId);
      const assignedAccountId = cloudState.gameAccountMap?.[id] || null;
      return sendJson(200, {
        success: true,
        snapshots,
        assignedAccountId,
        lastSyncedAt: meta.lastSyncedAt || null,
        lastSyncedSha256: meta.lastSyncedSha256 || null
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/saves/pin' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { id, backupFile, pinned } = body;
      if (!id || !backupFile) return sendJson(400, { success: false, error: 'ID e ficheiro obrigatórios' });
      const safeId = id.replace(/[^a-zA-Z0-9_\-]/g, '_');
      const meta = getGameSaveMeta(safeId);
      const set = new Set(Array.isArray(meta.pinned) ? meta.pinned : []);
      if (pinned) set.add(backupFile);
      else set.delete(backupFile);
      meta.pinned = Array.from(set);
      saveGameSaveMeta(safeId, meta);
      const cloudState = loadCloudAccountsState();
      const snapshots = rotateSnapshots(safeId, Number(cloudState.settings?.maxSnapshotsPerGame) || 5);
      return sendJson(200, { success: true, snapshots });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/saves/restore' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { id, backupFile, targetPath } = body;
      if (activeGameSessions.has(id)) {
        return sendJson(409, { success: false, error: 'Encerre o jogo antes de restaurar um save.' });
      }
      const safeId = (id || '').replace(/[^a-zA-Z0-9_\-]/g, '_');
      const zipPath = path.join(SAVES_DIR, safeId, backupFile);
      if (!fs.existsSync(zipPath)) return sendJson(404, { success: false, error: 'Snapshot de backup não encontrado' });
      if (!targetPath) return sendJson(400, { success: false, error: 'Caminho de destino do save obrigatório' });

      // Pre-restore safety rollback snapshot
      let safetyFile = null;
      if (fs.existsSync(targetPath)) {
        try {
          const entries = fs.readdirSync(targetPath);
          if (entries.length > 0) {
            safetyFile = `pre_restore_${Date.now()}.zip`;
            const safetyPath = path.join(SAVES_DIR, safeId, safetyFile);
            await createLocalSaveZip(targetPath, safetyPath, false);
            const meta = getGameSaveMeta(safeId);
            if (!meta.hashes) meta.hashes = {};
            meta.hashes[safetyFile] = computeFileSha256(safetyPath);
            saveGameSaveMeta(safeId, meta);
          }
        } catch (err) {
          console.warn('[Pre-restore backup warning]', err.message);
        }
      } else {
        fs.mkdirSync(targetPath, { recursive: true });
      }

      await new Promise((resolve, reject) => {
        execFile('powershell.exe', [
          '-NoProfile', '-NonInteractive', '-Command',
          'Expand-Archive -LiteralPath $env:AZ_ZIP -DestinationPath $env:AZ_DEST -Force'
        ], { windowsHide: true, env: { ...process.env, AZ_ZIP: zipPath, AZ_DEST: targetPath } }, (err) => {
          if (err) return reject(err);
          resolve();
        });
      });
      _savesBytesCache.builtAt = 0;
      return sendJson(200, { success: true, restoredTo: targetPath, safetyBackup: safetyFile });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  const computeSavesBytes = (force = false) => {
    const now = Date.now();
    if (!force && _savesBytesCache.builtAt > 0 && (now - _savesBytesCache.builtAt) < 30000) {
      return _savesBytesCache.bytes;
    }
    let total = 0;
    if (!fs.existsSync(SAVES_DIR)) return 0;
    try {
      for (const d of fs.readdirSync(SAVES_DIR)) {
        const dp = path.join(SAVES_DIR, d);
        if (fs.statSync(dp).isDirectory()) {
          for (const f of fs.readdirSync(dp)) {
            if (!f.endsWith('.zip')) continue;
            try { total += fs.statSync(path.join(dp, f)).size; } catch {}
          }
        }
      }
    } catch {}
    _savesBytesCache = { bytes: total, builtAt: now };
    return total;
  };

  // ---- Multi-Account Cloud Endpoints (/api/cloud/*) ----
  if (pathname === '/api/cloud/accounts' && req.method === 'GET') {
    try {
      const state = loadCloudAccountsState();
      const queue = loadPendingCloudQueue();
      return sendJson(200, {
        success: true,
        defaultAccountId: state.defaultAccountId,
        oauthConfigured: !!(state.oauthClient?.clientId || '').trim(),
        oauthClientIdMasked: state.oauthClient?.clientId ? `${state.oauthClient.clientId.slice(0, 12)}...` : '',
        oauthHasSecret: !!(state.oauthClient?.clientSecret || '').trim(),
        redirectUri: GDRIVE_REDIRECT_URI,
        settings: state.settings,
        gameAccountMap: state.gameAccountMap,
        pendingQueueCount: queue.length,
        pendingQueue: queue,
        accounts: state.accounts.map(a => sanitizeAccountForClient(a, state.defaultAccountId))
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/cloud/oauth/config' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const state = loadCloudAccountsState();
      if (body.clientId !== undefined) state.oauthClient.clientId = String(body.clientId || '').trim();
      if (body.clientSecret !== undefined) state.oauthClient.clientSecret = String(body.clientSecret || '').trim();
      saveCloudAccountsState(state);
      return sendJson(200, {
        success: true,
        oauthConfigured: !!state.oauthClient.clientId,
        redirectUri: GDRIVE_REDIRECT_URI
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/cloud/gdrive/oauth/start' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const state = loadCloudAccountsState();
      const clientId = (body.clientId || state.oauthClient?.clientId || '').trim();
      if (!clientId) {
        return sendJson(400, {
          success: false,
          needsOAuthConfig: true,
          redirectUri: GDRIVE_REDIRECT_URI,
          error: 'Configure o Google OAuth Client ID nas opções avançadas antes de iniciar sessão.'
        });
      }
      if (body.clientId) {
        state.oauthClient.clientId = clientId;
        if (body.clientSecret !== undefined) state.oauthClient.clientSecret = String(body.clientSecret || '').trim();
        saveCloudAccountsState(state);
      }

      const oauthState = crypto.randomBytes(20).toString('hex');
      const codeVerifier = crypto.randomBytes(32).toString('base64url');
      const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');

      pendingOAuthSessions.set(oauthState, {
        verifier: codeVerifier,
        label: String(body.label || '').trim(),
        purpose: body.purpose === 'account_login' ? 'account_login' : 'cloud_saves',
        useForSaves: body.useForSaves !== false,
        createdAt: Date.now(),
        status: 'pending',
        accountId: null,
        error: null
      });
      // Prune stale sessions (> 10m)
      for (const [k, v] of pendingOAuthSessions.entries()) {
        if (Date.now() - v.createdAt > 10 * 60 * 1000) pendingOAuthSessions.delete(k);
      }

      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: GDRIVE_REDIRECT_URI,
        response_type: 'code',
        scope: GDRIVE_OAUTH_SCOPES,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
        access_type: 'offline',
        prompt: 'consent select_account',
        state: oauthState
      });

      return sendJson(200, {
        success: true,
        state: oauthState,
        authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/cloud/gdrive/oauth/callback' && req.method === 'GET') {
    const oauthState = parsedUrl.searchParams.get('state') || '';
    const code = parsedUrl.searchParams.get('code') || '';
    const oauthError = parsedUrl.searchParams.get('error') || '';
    const session = pendingOAuthSessions.get(oauthState);

    const escHtmlServer = (s) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const renderHtml = (ok, title, detail, rawDetailHtml = false) => {
      res.writeHead(ok ? 200 : 400, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>AZMEUS Google Drive</title>
        <style>body{margin:0;background:#050608;color:#f3f4f6;font-family:Inter,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;}
        .card{background:#0b0e16;border:1px solid ${ok ? 'rgba(0,240,255,0.45)' : 'rgba(239,68,68,0.45)'};border-radius:14px;padding:28px 34px;max-width:440px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.8);}
        h2{margin:0 0 10px;color:${ok ? '#00f0ff' : '#f87171'};}p{color:#9ca3af;line-height:1.5;font-size:14px;}</style></head>
        <body><div class="card"><h2>${escHtmlServer(title)}</h2><p>${rawDetailHtml ? detail : escHtmlServer(detail)}</p></div></body></html>`);
    };

    if (!session) {
      return renderHtml(false, 'Sessão expirada', 'Esta tentativa de autenticação expirou ou já foi processada. Volte ao AZMEUS e tente novamente.');
    }
    if (oauthError || !code) {
      session.status = 'error';
      session.error = oauthError || 'Autorização cancelada pelo utilizador.';
      return renderHtml(false, 'Autorização Cancelada', session.error);
    }

    try {
      const state = loadCloudAccountsState();
      const clientId = (state.oauthClient?.clientId || '').trim();
      const clientSecret = (state.oauthClient?.clientSecret || '').trim();
      const tokenParams = {
        client_id: clientId,
        code,
        code_verifier: session.verifier,
        redirect_uri: GDRIVE_REDIRECT_URI,
        grant_type: 'authorization_code'
      };
      if (clientSecret) tokenParams.client_secret = clientSecret;

      const tok = await googleDriveTokenExchange(tokenParams);
      const accessToken = tok.access_token;

      const userRes = await gdriveFetchJson(accessToken, 'https://openidconnect.googleapis.com/v1/userinfo');
      const about = await gdriveFetchJson(accessToken, 'https://www.googleapis.com/drive/v3/about?fields=storageQuota(limit,usage)').catch(() => ({}));
      const folderHolder = { azmeusFolderId: null, rootFolderId: null };
      const rootFolderId = await ensureAzmeusSavesRoot(accessToken, folderHolder);

      const email = userRes.email || 'conta@gmail.com';
      const existingIdx = state.accounts.findIndex(a => a.provider === 'gdrive_oauth' && (a.email || '').toLowerCase() === email.toLowerCase());
      const prevTokens = existingIdx >= 0 ? decryptSecretObj(state.accounts[existingIdx].encryptedTokens) : null;

      const accId = existingIdx >= 0 ? state.accounts[existingIdx].id : `gdrive_${crypto.randomBytes(6).toString('hex')}`;
      const accountObj = {
        id: accId,
        provider: 'gdrive_oauth',
        label: session.label || (existingIdx >= 0 ? state.accounts[existingIdx].label : (userRes.name || email)),
        email,
        name: userRes.name || email,
        avatar: userRes.picture || null,
        syncFolder: 'Google Drive / Azmeus / Saves',
        azmeusFolderId: folderHolder.azmeusFolderId,
        rootFolderId,
        encryptedTokens: encryptSecretObj({
          access_token: accessToken,
          refresh_token: tok.refresh_token || prevTokens?.refresh_token || null,
          expires_at: Date.now() + ((Number(tok.expires_in) || 3600) * 1000),
          scope: tok.scope || GDRIVE_OAUTH_SCOPES
        }),
        quotaUsed: Number(about?.storageQuota?.usage) || 0,
        quotaTotal: Number(about?.storageQuota?.limit) || (15 * 1024 * 1024 * 1024),
        connectedAt: existingIdx >= 0 ? state.accounts[existingIdx].connectedAt : new Date().toISOString(),
        lastSyncAt: existingIdx >= 0 ? state.accounts[existingIdx].lastSyncAt : null,
        status: 'connected',
        lastError: null
      };

      if (existingIdx >= 0) state.accounts[existingIdx] = accountObj;
      else state.accounts.push(accountObj);
      if (session.purpose !== 'account_login' || session.useForSaves !== false) {
        if (session.purpose === 'account_login' && session.useForSaves) {
          state.defaultAccountId = accId;
        } else if (!state.defaultAccountId) {
          state.defaultAccountId = accId;
        }
      }
      saveCloudAccountsState(state);

      if (session.purpose === 'account_login') {
        const accData = getAccountsData();
        const profData = getProfilesData();
        let authAcc = accData.accounts.find(a => (a.email || '').toLowerCase() === email.toLowerCase());
        if (!authAcc) {
          const profId = 'prof_google_' + crypto.createHash('md5').update(email.toLowerCase()).digest('hex').slice(0, 8);
          let prof = profData.profiles.find(p => p.id === profId);
          if (!prof) {
            prof = {
              id: profId,
              name: userRes.name || email,
              avatar: userRes.picture || 'icons/icon.png',
              avatarUrl: userRes.picture || null,
              createdAt: new Date().toISOString(),
              level: 1,
              xp: 0,
              totalPlaytimeSeconds: 0,
              gamesPlayedCount: 0,
              favorites: [],
              achievements: [],
              gameAchievements: {}
            };
            profData.profiles.push(prof);
          }
          authAcc = {
            id: 'acc_google_' + crypto.createHash('md5').update(email.toLowerCase()).digest('hex').slice(0, 8),
            provider: 'google',
            username: userRes.name || email,
            email,
            avatar: userRes.picture || 'icons/icon.png',
            profileId: profId,
            cloudAccountId: accId,
            useForSaves: session.useForSaves !== false,
            createdAt: new Date().toISOString()
          };
          accData.accounts.push(authAcc);
        } else {
          authAcc.provider = 'google';
          if (!authAcc.customProfile && userRes.name) authAcc.username = userRes.name;
          if (!authAcc.customProfile && userRes.picture) authAcc.avatar = userRes.picture;
          authAcc.cloudAccountId = accId;
          authAcc.useForSaves = session.useForSaves !== false;
        }
        accData.activeAccountId = authAcc.id;
        profData.activeProfileId = authAcc.profileId || profData.activeProfileId;
        saveAccountsData(accData);
        saveProfilesData(profData);
        await syncAccountStateWithDrive({ state, cloudAccount: accountObj, mode: 'startup' }).catch(() => {});
      }

      session.status = 'completed';
      session.accountId = accId;
      return renderHtml(true, 'Google Drive Conectado!', `A conta <strong>${escHtmlServer(email)}</strong> foi vinculada ao AZMEUS com sucesso. Pode fechar esta janela e voltar ao launcher.`, true);
    } catch (e) {
      session.status = 'error';
      session.error = e.message;
      return renderHtml(false, 'Erro na Ligação Google Drive', e.message);
    }
  }

  if (pathname === '/api/cloud/gdrive/oauth/poll' && req.method === 'GET') {
    const oauthState = parsedUrl.searchParams.get('state') || '';
    const session = pendingOAuthSessions.get(oauthState);
    if (!session) return sendJson(404, { success: false, status: 'expired' });
    return sendJson(200, {
      success: true,
      status: session.status,
      accountId: session.accountId,
      error: session.error
    });
  }

  if (pathname === '/api/cloud/accounts/local' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const email = String(body.email || '').trim();
      const syncFolderInput = String(body.syncFolder || '').trim();
      const label = String(body.label || '').trim();
      const state = loadCloudAccountsState();
      const resolved = resolveCloudSyncTarget({ syncFolder: syncFolderInput });
      const accId = `local_${crypto.randomBytes(6).toString('hex')}`;
      const accountObj = {
        id: accId,
        provider: 'local_folder',
        label: label || `${resolved.provider}${email ? ` (${email})` : ''}`,
        email: email || `${resolved.provider.toLowerCase().replace(/\s+/g, '')}@local`,
        name: label || resolved.provider,
        avatar: null,
        syncFolder: resolved.syncFolder,
        rootFolderId: null,
        encryptedTokens: null,
        quotaUsed: computeSavesBytes(),
        quotaTotal: null,
        connectedAt: new Date().toISOString(),
        lastSyncAt: null,
        status: 'connected',
        lastError: null
      };
      state.accounts.push(accountObj);
      if (!state.defaultAccountId) state.defaultAccountId = accId;
      saveCloudAccountsState(state);
      return sendJson(200, {
        success: true,
        account: sanitizeAccountForClient(accountObj, state.defaultAccountId),
        defaultAccountId: state.defaultAccountId
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname.startsWith('/api/cloud/accounts/') && req.method === 'POST') {
    const rest = pathname.replace('/api/cloud/accounts/', '');
    const parts = rest.split('/').filter(Boolean);
    const accId = decodeURIComponent(parts[0] || '');
    const action = parts[1] || '';
    const state = loadCloudAccountsState();
    const acc = state.accounts.find(a => a.id === accId);
    if (!acc) return sendJson(404, { success: false, error: 'Conta não encontrada' });

    if (action === 'default') {
      state.defaultAccountId = acc.id;
      saveCloudAccountsState(state);
      return sendJson(200, { success: true, defaultAccountId: acc.id });
    }
    if (action === 'refresh') {
      try {
        if (acc.provider === 'gdrive_oauth') {
          await refreshGDriveQuotaAndProfile(state, acc);
        } else {
          const resolved = resolveCloudSyncTarget({ syncFolder: acc.syncFolder });
          acc.status = resolved.exists ? 'connected' : 'folder_missing';
          acc.lastError = resolved.exists ? null : 'Pasta configurada não encontrada no disco.';
          saveCloudAccountsState(state);
        }
        return sendJson(200, { success: true, account: sanitizeAccountForClient(acc, state.defaultAccountId) });
      } catch (e) {
        return sendJson(500, { success: false, error: e.message, account: sanitizeAccountForClient(acc, state.defaultAccountId) });
      }
    }
  }

  if (pathname.startsWith('/api/cloud/accounts/') && req.method === 'PATCH') {
    try {
      const accId = decodeURIComponent(pathname.replace('/api/cloud/accounts/', ''));
      const body = await readBodyJson();
      const state = loadCloudAccountsState();
      const acc = state.accounts.find(a => a.id === accId);
      if (!acc) return sendJson(404, { success: false, error: 'Conta não encontrada' });
      if (body.label !== undefined) acc.label = String(body.label).trim() || acc.label;
      if (body.syncFolder !== undefined && acc.provider === 'local_folder') {
        acc.syncFolder = resolveCloudSyncTarget({ syncFolder: body.syncFolder }).syncFolder;
      }
      saveCloudAccountsState(state);
      return sendJson(200, { success: true, account: sanitizeAccountForClient(acc, state.defaultAccountId) });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname.startsWith('/api/cloud/accounts/') && req.method === 'DELETE') {
    try {
      const accId = decodeURIComponent(pathname.replace('/api/cloud/accounts/', ''));
      const state = loadCloudAccountsState();
      const idx = state.accounts.findIndex(a => a.id === accId);
      if (idx === -1) return sendJson(404, { success: false, error: 'Conta não encontrada' });
      const [removed] = state.accounts.splice(idx, 1);

      // Best-effort OAuth token revocation
      if (removed.provider === 'gdrive_oauth' && removed.encryptedTokens) {
        const tok = decryptSecretObj(removed.encryptedTokens);
        const tokenToRevoke = tok?.refresh_token || tok?.access_token;
        if (tokenToRevoke) {
          const form = new URLSearchParams({ token: tokenToRevoke }).toString();
          httpsRequestBuffer('https://oauth2.googleapis.com/revoke', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(form) },
            timeoutMs: 5000
          }, Buffer.from(form, 'utf8')).catch(() => {});
        }
      }

      // Clean per-game bindings pointing to removed account
      for (const [gId, mappedAcc] of Object.entries(state.gameAccountMap || {})) {
        if (mappedAcc === accId) delete state.gameAccountMap[gId];
      }
      if (state.defaultAccountId === accId) {
        state.defaultAccountId = state.accounts[0]?.id || null;
      }
      saveCloudAccountsState(state);
      return sendJson(200, {
        success: true,
        removedId: accId,
        defaultAccountId: state.defaultAccountId,
        remainingCount: state.accounts.length
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/cloud/settings' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const state = loadCloudAccountsState();
      if (body.autoSyncOnExit !== undefined) state.settings.autoSyncOnExit = !!body.autoSyncOnExit;
      if (body.checkBeforeLaunch !== undefined) state.settings.checkBeforeLaunch = !!body.checkBeforeLaunch;
      if (body.excludeTempFiles !== undefined) state.settings.excludeTempFiles = !!body.excludeTempFiles;
      if (body.maxSnapshotsPerGame !== undefined) {
        state.settings.maxSnapshotsPerGame = Math.max(1, Math.min(20, Number(body.maxSnapshotsPerGame) || 5));
      }
      if (body.maxSaveSizeMB !== undefined) {
        state.settings.maxSaveSizeMB = Math.max(10, Math.min(2048, Number(body.maxSaveSizeMB) || 250));
      }
      saveCloudAccountsState(state);
      return sendJson(200, { success: true, settings: state.settings });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/cloud/game-account' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { gameId, accountId, savePath, title } = body;
      if (!gameId) return sendJson(400, { success: false, error: 'gameId obrigatório' });
      const state = loadCloudAccountsState();
      if (accountId !== undefined) {
        if (!accountId || accountId === 'default') delete state.gameAccountMap[gameId];
        else state.gameAccountMap[gameId] = accountId;
        saveCloudAccountsState(state);
      }
      if (savePath) {
        const mappings = loadSaveMappings();
        mappings[gameId] = { savePath: tokenizeWindowsPath(savePath), title: title || gameId, updatedAt: new Date().toISOString() };
        saveSaveMappings(mappings);
      }
      return sendJson(200, {
        success: true,
        gameId,
        assignedAccountId: state.gameAccountMap[gameId] || null
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  async function deleteAccountStateFromDrive({ state, cloudAccount }) {
    const accessToken = await ensureValidGDriveAccessToken(state, cloudAccount);
    let deletedCount = 0;
    const tryDeleteInSpace = async (space, qExtra = '') => {
      try {
        const q = encodeURIComponent(`name='azmeus_account_state.json' and trashed=false${qExtra}`);
        const res = await gdriveFetchJson(accessToken, `https://www.googleapis.com/drive/v3/files?spaces=${space}&q=${q}&fields=files(id,name)`);
        for (const f of (res.files || [])) {
          await gdriveFetchJson(accessToken, `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(f.id)}`, { method: 'DELETE' });
          deletedCount++;
        }
      } catch {}
    };
    await tryDeleteInSpace('appDataFolder');
    if (cloudAccount.azmeusFolderId) {
      await tryDeleteInSpace('drive', ` and '${cloudAccount.azmeusFolderId}' in parents`);
    }
    return deletedCount;
  };

  async function syncAccountStateWithDrive({ state, cloudAccount, mode = 'startup', clientPreferences = null }) {
    const accessToken = await ensureValidGDriveAccessToken(state, cloudAccount);
    let storageLocation = 'appDataFolder';
    let remoteFile = null;
    let parentId = 'appDataFolder';

    try {
      const qApp = encodeURIComponent(`name='azmeus_account_state.json' and trashed=false`);
      const appSearch = await gdriveFetchJson(accessToken, `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${qApp}&fields=files(id,name,modifiedTime)`);
      remoteFile = (appSearch.files || [])[0] || null;
    } catch {
      storageLocation = 'driveFolder';
    }

    if (!remoteFile || storageLocation !== 'appDataFolder') {
      await ensureAzmeusSavesRoot(accessToken, cloudAccount);
      const filesInAzmeus = await gdriveListFilesInFolder(accessToken, cloudAccount.azmeusFolderId);
      const legacyFile = filesInAzmeus.find(f => f.name === 'azmeus_account_state.json' && f.mimeType !== 'application/vnd.google-apps.folder');
      if (!remoteFile && legacyFile) remoteFile = legacyFile;
      if (storageLocation !== 'appDataFolder') parentId = cloudAccount.azmeusFolderId;
    }

    let remoteState = null;
    if (remoteFile) {
      try {
        const buf = await gdriveDownloadFileBuffer(accessToken, remoteFile.id);
        remoteState = JSON.parse(buf.toString('utf8'));
      } catch {}
    }

    const profData = getProfilesData();
    const activeProf = profData.profiles.find(p => p.id === profData.activeProfileId) || profData.profiles[0];
    const cfg = loadConfig();
    const lib = getLibraryInstallations();
    const sources = loadSources();
    const mappings = loadSaveMappings();

    const localPrefs = {
      language: cfg.language || 'pt-BR',
      theme: cfg.theme || 'oled',
      closeOnLaunch: !!cfg.closeOnLaunch,
      autoExtract: cfg.autoExtract !== false,
      neverSeed: !!cfg.neverSeed,
      maxDownloadKBps: Number(cfg.maxDownloadKBps) || 0,
      maxUploadKBps: Number(cfg.maxUploadKBps) || 0,
      companionEnabled: !!cfg.companionEnabled,
      favorites: Array.isArray(activeProf?.favorites) ? activeProf.favorites : [],
      ...(clientPreferences && typeof clientPreferences === 'object' ? clientPreferences : {})
    };

    const remoteUpdatedAt = remoteState?.updatedAt ? new Date(remoteState.updatedAt).getTime() : 0;
    const localUpdatedAt = cfg.accountSyncAt ? new Date(cfg.accountSyncAt).getTime() : 0;
    const useRemotePrefs = mode === 'startup' && remoteState?.preferences && (!localUpdatedAt || remoteUpdatedAt > localUpdatedAt);

    const mergedPrefs = useRemotePrefs ? { ...localPrefs, ...remoteState.preferences } : localPrefs;
    const favUnion = Array.from(new Set([
      ...(Array.isArray(localPrefs.favorites) ? localPrefs.favorites : []),
      ...(Array.isArray(remoteState?.preferences?.favorites) ? remoteState.preferences.favorites : [])
    ]));
    mergedPrefs.favorites = favUnion;

    if (activeProf && remoteState?.profile) {
      const rProf = remoteState.profile;
      const rProfAt = rProf.profileUpdatedAt ? new Date(rProf.profileUpdatedAt).getTime() : 0;
      const lProfAt = activeProf.profileUpdatedAt ? new Date(activeProf.profileUpdatedAt).getTime() : 0;
      if (mode !== 'push' && (rProf.customProfile || rProfAt > lProfAt)) {
        if (rProf.name && (!activeProf.customProfile || rProfAt > lProfAt)) activeProf.name = rProf.name;
        if (rProf.avatar && (!activeProf.customProfile || rProfAt > lProfAt)) activeProf.avatar = rProf.avatar;
        if (rProf.avatarUrl !== undefined && (!activeProf.customProfile || rProfAt > lProfAt)) activeProf.avatarUrl = rProf.avatarUrl;
        if (rProf.customProfile) activeProf.customProfile = true;
        if (rProf.profileUpdatedAt) activeProf.profileUpdatedAt = rProf.profileUpdatedAt;
      }
      activeProf.xp = Math.max(Number(activeProf.xp) || 0, Number(rProf.xp) || 0);
      activeProf.level = Math.floor((activeProf.xp || 0) / 250) + 1;
      activeProf.totalPlaytimeSeconds = Math.max(Number(activeProf.totalPlaytimeSeconds) || 0, Number(rProf.totalPlaytimeSeconds) || 0);
      activeProf.achievements = Array.from(new Set([...(activeProf.achievements || []), ...(rProf.achievements || [])]));
      if (rProf.gameAchievements && typeof rProf.gameAchievements === 'object') {
        activeProf.gameAchievements = activeProf.gameAchievements || {};
        for (const [gKey, arr] of Object.entries(rProf.gameAchievements)) {
          const cur = Array.isArray(activeProf.gameAchievements[gKey]) ? activeProf.gameAchievements[gKey] : [];
          const byId = new Map(cur.map(x => [x.id || x.name, x]));
          for (const item of (Array.isArray(arr) ? arr : [])) {
            const k = item.id || item.name;
            if (k && !byId.has(k)) byId.set(k, item);
          }
          activeProf.gameAchievements[gKey] = Array.from(byId.values());
        }
      }
    }
    if (activeProf) {
      activeProf.favorites = favUnion;
      saveProfilesData(profData);
    }

    // Merge Library by game_id or normalized title
    const normTitleKey = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    const mergedLib = [...lib];
    const libIndex = new Map();
    mergedLib.forEach((item, idx) => {
      if (item.game_id) libIndex.set('gid:' + item.game_id, idx);
      if (item.title) libIndex.set('t:' + normTitleKey(item.title), idx);
    });

    let libChanged = false;
    if (Array.isArray(remoteState?.library)) {
      for (const rItem of remoteState.library) {
        if (!rItem || !rItem.title) continue;
        const idx = (rItem.game_id && libIndex.get('gid:' + rItem.game_id)) ?? libIndex.get('t:' + normTitleKey(rItem.title));
        if (idx !== undefined) {
          const lItem = mergedLib[idx];
          const maxPlay = Math.max(Number(lItem.total_play_time_seconds) || 0, Number(rItem.total_play_time_seconds) || 0);
          if (maxPlay !== lItem.total_play_time_seconds) {
            lItem.total_play_time_seconds = maxPlay;
            libChanged = true;
          }
          if (!lItem.cover_url && rItem.cover_url) { lItem.cover_url = rItem.cover_url; libChanged = true; }
          if (!lItem.banner_url && rItem.banner_url) { lItem.banner_url = rItem.banner_url; libChanged = true; }
          if (!lItem.logo_url && rItem.logo_url) { lItem.logo_url = rItem.logo_url; libChanged = true; }
        } else {
          const hasLocalExe = rItem.executable_path && fs.existsSync(rItem.executable_path);
          mergedLib.push({
            ...rItem,
            id: `inst_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
            status: hasLocalExe ? 'ready' : 'cloud_only'
          });
          libChanged = true;
        }
      }
    }
    if (libChanged) {
      try {
        fs.writeFileSync(path.join(__dirname, 'library_installations.json'), JSON.stringify(mergedLib, null, 2), 'utf8');
      } catch {}
    }

    // Sync external source URLs (exact mirror when remote is newer on startup, preserving local:// sources)
    let sourcesChanged = false;
    const newSourceIds = [];
    const remoteSourcesAt = remoteState?.sourcesUpdatedAt ? new Date(remoteState.sourcesUpdatedAt).getTime() : 0;
    const localSourcesAt = cfg.sourcesUpdatedAt ? new Date(cfg.sourcesUpdatedAt).getTime() : 0;
    let finalSources = [...sources];

    if (mode === 'startup' && Array.isArray(remoteState?.sources) && (!localSourcesAt || remoteSourcesAt > localSourcesAt)) {
      const localOnly = sources.filter(s => s && s.url && s.url.startsWith('local://'));
      const existingByUrl = new Map(
        sources.filter(s => s && s.url && !s.url.startsWith('local://')).map(s => [s.url.toLowerCase(), s])
      );
      const remoteUrlSet = new Set(
        remoteState.sources.filter(rs => rs && rs.url && !rs.url.startsWith('local://')).map(rs => rs.url.toLowerCase())
      );

      // Remove local cache files for sources that were deleted on the other device
      for (const [u, oldSrc] of existingByUrl.entries()) {
        if (!remoteUrlSet.has(u)) {
          if (oldSrc.fileName) {
            try {
              const fp = path.join(SOURCES_DIR, oldSrc.fileName);
              if (fs.existsSync(fp)) fs.unlinkSync(fp);
            } catch {}
          }
          sourcesChanged = true;
        }
      }

      const nextExternal = [];
      for (const rs of remoteState.sources) {
        if (!rs || !rs.url || rs.url.startsWith('local://')) continue;
        const existing = existingByUrl.get(rs.url.toLowerCase());
        if (existing) {
          if (existing.enabled !== (rs.enabled !== false) || existing.name !== (rs.name || existing.name)) {
            existing.enabled = rs.enabled !== false;
            if (rs.name) existing.name = rs.name;
            sourcesChanged = true;
          }
          nextExternal.push(existing);
          if (!existing.fileName || !fs.existsSync(path.join(SOURCES_DIR, existing.fileName))) {
            newSourceIds.push(existing.id);
          }
        } else {
          const sid = rs.id || ('src_' + Date.now() + '_' + crypto.randomBytes(2).toString('hex'));
          nextExternal.push({
            id: sid,
            name: rs.name || 'Fonte Sincronizada',
            url: rs.url,
            fileName: rs.fileName || '',
            enabled: rs.enabled !== false,
            addedAt: rs.addedAt || new Date().toISOString(),
            itemCount: rs.itemCount || 0,
            gameCount: rs.gameCount || 0,
            lastSync: null
          });
          newSourceIds.push(sid);
          sourcesChanged = true;
        }
      }
      finalSources = [...localOnly, ...nextExternal];
      if (sourcesChanged) {
        saveSources(finalSources);
        try { regenerateCombinedData(); } catch {}
      }
    }

    const nowIso = new Date().toISOString();
    const resolvedSourcesUpdatedAt = (mode === 'startup' && remoteState?.sourcesUpdatedAt && (!localSourcesAt || remoteSourcesAt > localSourcesAt))
      ? remoteState.sourcesUpdatedAt
      : (cfg.sourcesUpdatedAt || nowIso);
    const updatedCfg = {
      ...cfg,
      language: mergedPrefs.language,
      theme: mergedPrefs.theme,
      closeOnLaunch: mergedPrefs.closeOnLaunch,
      autoExtract: mergedPrefs.autoExtract,
      neverSeed: mergedPrefs.neverSeed,
      maxDownloadKBps: mergedPrefs.maxDownloadKBps,
      maxUploadKBps: mergedPrefs.maxUploadKBps,
      companionEnabled: mergedPrefs.companionEnabled,
      accountSyncAt: nowIso,
      sourcesUpdatedAt: resolvedSourcesUpdatedAt
    };
    saveConfig(updatedCfg);

    const mergedSaveMappings = { ...(remoteState?.saveMappings || {}), ...mappings };
    if (remoteState?.saveMappings && Object.keys(remoteState.saveMappings).length > 0) {
      const hasNewRemoteMapping = Object.keys(remoteState.saveMappings).some(k => !mappings[k]);
      if (hasNewRemoteMapping) {
        saveSaveMappings(mergedSaveMappings);
      }
    }

    const nextPayload = {
      schemaVersion: 1,
      updatedAt: nowIso,
      sourcesUpdatedAt: resolvedSourcesUpdatedAt,
      deviceName: os.hostname(),
      accountEmail: cloudAccount.email,
      profile: activeProf ? {
        name: activeProf.name,
        avatar: activeProf.avatar,
        avatarUrl: activeProf.avatarUrl || null,
        customProfile: !!activeProf.customProfile,
        profileUpdatedAt: activeProf.profileUpdatedAt || null,
        xp: activeProf.xp || 0,
        level: activeProf.level || 1,
        totalPlaytimeSeconds: activeProf.totalPlaytimeSeconds || 0,
        achievements: activeProf.achievements || [],
        gameAchievements: activeProf.gameAchievements || {}
      } : null,
      preferences: mergedPrefs,
      library: mergedLib.map(it => ({
        game_id: it.game_id || '',
        title: it.title,
        platform: it.platform || 'pc',
        cover_url: it.cover_url || null,
        banner_url: it.banner_url || null,
        logo_url: it.logo_url || null,
        total_play_time_seconds: Number(it.total_play_time_seconds) || 0,
        last_played_at: it.last_played_at || null,
        executable_path: it.executable_path || ''
      })),
      sources: finalSources.filter(s => s.url && !s.url.startsWith('local://')).map(s => ({
        id: s.id, name: s.name, url: s.url, enabled: s.enabled !== false, addedAt: s.addedAt
      })),
      saveMappings: mergedSaveMappings
    };

    try {
      await gdriveUploadBuffer(accessToken, {
        name: 'azmeus_account_state.json',
        parentId,
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(nextPayload, null, 2), 'utf8'),
        existingFileId: (remoteFile && parentId === 'appDataFolder' && storageLocation === 'appDataFolder') || parentId !== 'appDataFolder' ? (remoteFile?.id || null) : null
      });
    } catch (uploadErr) {
      if (parentId === 'appDataFolder') {
        await ensureAzmeusSavesRoot(accessToken, cloudAccount);
        storageLocation = 'driveFolder';
        await gdriveUploadBuffer(accessToken, {
          name: 'azmeus_account_state.json',
          parentId: cloudAccount.azmeusFolderId,
          mimeType: 'application/json',
          buffer: Buffer.from(JSON.stringify(nextPayload, null, 2), 'utf8'),
          existingFileId: null
        });
      } else {
        throw uploadErr;
      }
    }

    return {
      synced: true,
      storageLocation,
      updatedAt: nowIso,
      appliedRemotePreferences: useRemotePrefs,
      preferences: mergedPrefs,
      profile: activeProf,
      libraryCount: mergedLib.length,
      newSourceIds
    };
  };

  if (pathname === '/api/saves/cloud/files' && req.method === 'GET') {
    try {
      const id = parsedUrl.searchParams.get('id') || '';
      const title = parsedUrl.searchParams.get('title') || '';
      const accountId = parsedUrl.searchParams.get('accountId') || '';
      if (!id) return sendJson(400, { success: false, error: 'id obrigatório' });
      const safeId = id.replace(/[^a-zA-Z0-9_\-]/g, '_');
      const meta = getGameSaveMeta(safeId);
      const mappings = loadSaveMappings();
      const mapped = mappings[id] || mappings[safeId] || null;
      const resolvedTitle = (title && title.trim()) || meta.title || mapped?.title || safeId;
      const gameFolderName = sanitizeGameFolderName(resolvedTitle, safeId);

      const state = loadCloudAccountsState();
      const mappedAccId = state.gameAccountMap?.[id];
      const targetAcc = state.accounts.find(a => a.id === (accountId || mappedAccId || state.defaultAccountId)) || state.accounts[0] || null;
      if (!targetAcc) {
        return sendJson(200, { success: true, connected: false, destination: `Azmeus/Saves/${gameFolderName}`, files: [] });
      }

      if (targetAcc.provider === 'local_folder') {
        const resolved = resolveCloudSyncTarget({ syncFolder: targetAcc.syncFolder });
        const remoteDir = path.join(resolved.syncFolder, gameFolderName);
        const files = fs.existsSync(remoteDir)
          ? collectLiveSaveFiles(remoteDir, false).map(f => ({
              name: path.basename(f.relPath),
              relPath: f.relPath,
              size: f.size,
              modifiedTime: new Date(f.mtime).toISOString()
            }))
          : [];
        return sendJson(200, {
          success: true,
          connected: true,
          provider: resolved.provider,
          accountEmail: targetAcc.email,
          destination: remoteDir,
          files
        });
      }

      const accessToken = await ensureValidGDriveAccessToken(state, targetAcc);
      await ensureAzmeusSavesRoot(accessToken, targetAcc);
      const gameFolderId = await gdriveFindOrCreateFolder(accessToken, gameFolderName, targetAcc.rootFolderId);
      const allFiles = await gdriveCollectFolderFiles(accessToken, gameFolderId);
      const files = allFiles
        .filter(f => f.relPath !== '_manifest.json' && f.relPath !== '_azmeus_manifest.json')
        .map(f => ({
          id: f.id,
          name: f.name,
          relPath: f.relPath,
          size: Number(f.size) || 0,
          modifiedTime: f.modifiedTime || null
        }));
      const folderSet = new Set();
      for (const f of files) {
        const parts = String(f.relPath || '').split('/');
        if (parts.length > 1) {
          for (let i = 1; i < parts.length; i++) {
            folderSet.add(parts.slice(0, i).join('/'));
          }
        }
      }
      return sendJson(200, {
        success: true,
        connected: true,
        provider: 'Google Drive',
        accountEmail: targetAcc.email,
        destination: `Google Drive / Azmeus / Saves / ${gameFolderName}`,
        folders: Array.from(folderSet),
        files
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/saves/cloud/status' && req.method === 'GET') {
    try {
      const state = loadCloudAccountsState();
      const activeAcc = state.accounts.find(a => a.id === state.defaultAccountId) || state.accounts[0] || null;
      const usedBytes = computeSavesBytes();
      const usedLabel = usedBytes > 1024 * 1024
        ? `${(usedBytes / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.round(usedBytes / 1024)} KB`;

      if (activeAcc) {
        return sendJson(200, {
          success: true,
          cloudProvider: activeAcc.provider === 'gdrive_oauth' ? 'Google Drive' : (activeAcc.label || 'Cloud Local'),
          enabled: true,
          connected: true,
          accountId: activeAcc.id,
          accountEmail: activeAcc.email,
          email: activeAcc.email,
          accountsCount: state.accounts.length,
          isAvailable: true,
          syncFolder: activeAcc.syncFolder,
          savesRoot: SAVES_DIR,
          lastSync: activeAcc.lastSyncAt,
          quota: `${usedLabel} em snapshots locais`
        });
      }

      const cloudCfg = getCloudConfig();
      const resolved = resolveCloudSyncTarget(cloudCfg);
      return sendJson(200, {
        success: true,
        cloudProvider: resolved.provider,
        enabled: true,
        connected: false,
        accountEmail: null,
        email: null,
        accountsCount: 0,
        isAvailable: resolved.exists,
        syncFolder: resolved.syncFolder,
        savesRoot: SAVES_DIR,
        lastSync: cloudCfg.lastSync,
        quota: `${usedLabel} em snapshots locais`
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/saves/cloud/connect' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const email = (body.email || '').trim() || 'jogador@gmail.com';
      const state = loadCloudAccountsState();
      const resolved = resolveCloudSyncTarget({ syncFolder: body.syncFolder || '' });
      const accId = `local_${crypto.randomBytes(6).toString('hex')}`;
      const acc = {
        id: accId,
        provider: 'local_folder',
        label: `${resolved.provider} (${email})`,
        email,
        name: email,
        avatar: null,
        syncFolder: resolved.syncFolder,
        rootFolderId: null,
        encryptedTokens: null,
        quotaUsed: computeSavesBytes(),
        quotaTotal: null,
        connectedAt: new Date().toISOString(),
        lastSyncAt: new Date().toISOString(),
        status: 'connected',
        lastError: null
      };
      state.accounts.push(acc);
      if (!state.defaultAccountId) state.defaultAccountId = accId;
      saveCloudAccountsState(state);
      return sendJson(200, {
        success: true,
        message: `${resolved.provider} (${email}) conectado com sucesso!`,
        config: { connected: true, accountEmail: email, syncFolder: resolved.syncFolder, cloudProvider: resolved.provider }
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/saves/cloud/disconnect' && req.method === 'POST') {
    try {
      const body = await readBodyJson().catch(() => ({}));
      const state = loadCloudAccountsState();
      const targetId = body.accountId || state.defaultAccountId || state.accounts[0]?.id;
      if (targetId) {
        state.accounts = state.accounts.filter(a => a.id !== targetId);
        if (state.defaultAccountId === targetId) state.defaultAccountId = state.accounts[0]?.id || null;
        saveCloudAccountsState(state);
      }
      const cloudCfg = getCloudConfig();
      cloudCfg.connected = false;
      cloudCfg.email = null;
      saveCloudConfig(cloudCfg);
      return sendJson(200, {
        success: true,
        message: 'Conta cloud desconectada com sucesso.',
        config: cloudCfg
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/saves/cloud/sync' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { id, title, savePath, accountId, resolution } = body;
      const safeId = (id || 'all').replace(/[^a-zA-Z0-9_\-]/g, '_');
      const state = loadCloudAccountsState();

      // Resolve target account (explicit > per-game override > default > first > fallback local)
      const mappedId = safeId !== 'all' ? state.gameAccountMap?.[id] : null;
      let targetAcc = state.accounts.find(a => a.id === (accountId || mappedId || state.defaultAccountId)) || state.accounts[0] || null;
      if (!targetAcc) {
        const legacyResolved = resolveCloudSyncTarget(getCloudConfig());
        targetAcc = { id: 'fallback_local', provider: 'local_folder', label: legacyResolved.provider, email: 'local', syncFolder: legacyResolved.syncFolder };
      }

      if (!fs.existsSync(SAVES_DIR)) fs.mkdirSync(SAVES_DIR, { recursive: true });
      const libraryTitleBySafeId = new Map();
      const libraryBySafeId = new Map();
      try {
        const instPath = path.join(__dirname, 'library_installations.json');
        if (fs.existsSync(instPath)) {
          const instList = JSON.parse(fs.readFileSync(instPath, 'utf8'));
          if (Array.isArray(instList)) {
            for (const inst of instList) {
              const sid = String(inst.game_id || inst.id || '').replace(/[^a-zA-Z0-9_\-]/g, '_');
              if (sid && inst.title) {
                libraryTitleBySafeId.set(sid, inst.title);
                libraryBySafeId.set(sid, inst);
              }
            }
          }
        }
      } catch {}

      const mappings = loadSaveMappings();
      const gameTargets = new Map(); // safeId -> { rawGameId, title, savePath }
      if (safeId === 'all') {
        try {
          for (const d of fs.readdirSync(SAVES_DIR)) {
            if (fs.statSync(path.join(SAVES_DIR, d)).isDirectory()) {
              gameTargets.set(d, { rawGameId: d, title: libraryTitleBySafeId.get(d) || null, savePath: null });
            }
          }
        } catch {}
        for (const [mId, mInfo] of Object.entries(mappings)) {
          const sid = String(mId).replace(/[^a-zA-Z0-9_\-]/g, '_');
          const cur = gameTargets.get(sid) || { rawGameId: mId, title: null, savePath: null };
          if (mInfo?.title) cur.title = cur.title || mInfo.title;
          if (mInfo?.savePath) cur.savePath = mInfo.savePath;
          gameTargets.set(sid, cur);
        }
        if (targetAcc.provider === 'gdrive_oauth') {
          try {
            const accessToken = await ensureValidGDriveAccessToken(state, targetAcc);
            await ensureAzmeusSavesRoot(accessToken, targetAcc);
            const remoteFolders = await gdriveListFilesInFolder(accessToken, targetAcc.rootFolderId);
            for (const rf of remoteFolders) {
              if (rf.mimeType !== 'application/vnd.google-apps.folder') continue;
              const matchSid = [...libraryTitleBySafeId.entries()].find(([, t]) => sanitizeGameFolderName(t) === rf.name)?.[0] || rf.name;
              if (!gameTargets.has(matchSid)) {
                gameTargets.set(matchSid, { rawGameId: matchSid, title: rf.name, savePath: null });
              }
            }
          } catch {}
        }
      } else {
        gameTargets.set(safeId, {
          rawGameId: id,
          title: title || libraryTitleBySafeId.get(safeId) || null,
          savePath: savePath || null
        });
      }

      let pushedCount = 0;
      let pulledCount = 0;
      let skippedDedupe = 0;
      const conflicts = [];
      const warnings = [];

      for (const [dirId, targetInfo] of gameTargets.entries()) {
        try {
          const r = await syncGameWithAccount({
            state,
            account: targetAcc,
            safeId: dirId,
            rawGameId: targetInfo.rawGameId,
            title: targetInfo.title,
            savePath: targetInfo.savePath,
            resolution: resolution || 'auto'
          });
          if (r.conflict) {
            conflicts.push(r);
          } else {
            pushedCount += r.pushed || 0;
            pulledCount += r.pulled || 0;
            skippedDedupe += r.skippedDedupe || 0;
            if (r.quotaWarning) warnings.push(r.quotaWarning);
          }
        } catch (syncErr) {
          if (targetAcc.provider === 'gdrive_oauth') {
            enqueuePendingCloudSync({ gameId: dirId, accountId: targetAcc.id, reason: syncErr.message });
          }
          if (safeId !== 'all') throw syncErr;
          warnings.push(`${dirId}: ${syncErr.message}`);
        }
      }

      if (conflicts.length > 0 && safeId !== 'all') {
        return sendJson(409, {
          success: false,
          conflict: true,
          ...conflicts[0]
        });
      }

      if (targetAcc.id !== 'fallback_local') {
        targetAcc.lastSyncAt = new Date().toISOString();
        targetAcc.status = 'connected';
        targetAcc.lastError = null;
        saveCloudAccountsState(state);
      }
      _savesBytesCache.builtAt = 0;

      const providerLabel = targetAcc.provider === 'gdrive_oauth' ? `Google Drive (${targetAcc.email})` : (targetAcc.label || 'Cloud');
      return sendJson(200, {
        success: true,
        message: `Sincronização com ${providerLabel} concluída (${pushedCount} enviados, ${pulledCount} recebidos${skippedDedupe ? `, ${skippedDedupe} já atualizados` : ''})!`,
        syncedFiles: pushedCount + pulledCount,
        pushed: pushedCount,
        pulled: pulledCount,
        skippedDedupe,
        conflicts,
        warnings,
        provider: providerLabel,
        accountId: targetAcc.id,
        lastSync: targetAcc.lastSyncAt || new Date().toISOString()
      });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/cloud/queue/flush' && req.method === 'POST') {
    try {
      const queue = loadPendingCloudQueue();
      const state = loadCloudAccountsState();
      const remaining = [];
      let flushed = 0;
      for (const item of queue) {
        const acc = state.accounts.find(a => a.id === item.accountId) || state.accounts.find(a => a.id === state.defaultAccountId);
        if (!acc) continue;
        try {
          await syncGameWithAccount({ state, account: acc, safeId: item.gameId.replace(/[^a-zA-Z0-9_\-]/g, '_'), resolution: 'auto' });
          flushed++;
        } catch {
          remaining.push(item);
        }
      }
      savePendingCloudQueue(remaining);
      return sendJson(200, { success: true, flushed, remaining: remaining.length });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Post-Download Automation & ISO Mount (Agente 5)
  // ------------------------------------------------------------------------
  if (pathname === '/api/post-download/inspect' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const target = body.dirPath || body.filePath || '';
      if (!target || !fs.existsSync(target)) {
        return sendJson(404, { success: false, error: 'Pasta ou ficheiro não encontrado' });
      }
      const stat = fs.statSync(target);
      const inspectDir = stat.isDirectory() ? target : path.dirname(target);
      return sendJson(200, { success: true, dir: inspectDir, artifacts: inspectGameFolderArtifacts(inspectDir) });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/post-download/extract' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { archivePath, targetDir } = body;
      if (!archivePath || !fs.existsSync(archivePath)) {
        return sendJson(400, { success: false, error: 'Arquivo compactado inexistente ou inválido' });
      }
      const baseName = path.basename(archivePath, path.extname(archivePath));
      const destDir = targetDir || path.join(path.dirname(archivePath), baseName);
      const res = await extractArchiveAsync(archivePath, destDir);
      return sendJson(200, res);
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/post-download/mount-iso' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { isoPath } = body;
      if (!isoPath || !fs.existsSync(isoPath)) {
        return sendJson(400, { success: false, error: 'Arquivo ISO inexistente ou inválido' });
      }
      const res = await mountIsoAsync(isoPath);
      return sendJson(200, res);
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/post-download/unmount-iso' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { isoPath } = body;
      const res = await dismountIsoAsync(isoPath);
      return sendJson(200, res);
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/post-download/run-installer' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { installerPath, silent } = body;
      if (!installerPath || typeof installerPath !== 'string') {
        return sendJson(400, { success: false, error: 'Caminho do instalador inválido' });
      }
      const resolvedInstaller = path.resolve(installerPath);
      const ext = path.extname(resolvedInstaller).toLowerCase();
      if (!['.exe', '.msi', '.bat', '.cmd'].includes(ext) || resolvedInstaller.startsWith('\\\\')) {
        return sendJson(403, { success: false, error: 'Tipo ou origem do instalador não permitido por segurança' });
      }
      if (/\\windows\\(system32|syswow64|winsxs)\\/i.test(resolvedInstaller)) {
        return sendJson(403, { success: false, error: 'Execução de binários do sistema não permitida' });
      }
      if (!fs.existsSync(resolvedInstaller)) return sendJson(404, { success: false, error: 'Instalador não encontrado' });
      const args = silent ? ['/SILENT', '/VERYSILENT', '/NORESTART'] : [];
      const { spawn } = require('child_process');
      const child = spawn(resolvedInstaller, args, { detached: true, stdio: 'ignore' });
      child.unref();
      return sendJson(200, { success: true, pid: child.pid });
    } catch (e) {
      return sendJson(e.status || 500, { success: false, error: e.message });
    }
  }

  if (pathname === '/api/discord/presence' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      if (body.active && body.title) {
        updateDiscordPresence({
          title: body.title,
          platform: body.platform || 'PC',
          startTime: body.startTime || Date.now()
        });
      } else {
        updateDiscordPresence(null);
      }
      return sendJson(200, { success: true });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: HowLongToBeat Metadata (Agente 5)
  // ------------------------------------------------------------------------
  if (pathname === '/api/hltb' && req.method === 'GET') {
    try {
      const title = parsedUrl.searchParams.get('title') || '';
      const hltb = await getHowLongToBeatData(title);
      return sendJson(200, { success: true, hltb });
    } catch (e) {
      return sendJson(500, { success: false, error: e.message });
    }
  }

  // ------------------------------------------------------------------------
  // API: Direct Downloads (HTTP/HTTPS com progresso e persistência)
  // ------------------------------------------------------------------------
  if (pathname === '/api/download/start' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { url, fileName, destDir, taskId, title, platform, cover_url, banner_url, game_id } = body;
      if (!url) return sendJson(400, { success: false, error: 'URL de download obrigatória' });
      if (!isSafeExternalHttpUrl(url)) {
        return sendJson(400, { success: false, error: 'URL de download inválida ou bloqueada por segurança (apenas HTTP/HTTPS público).' });
      }
      if (destDir && String(destDir).trim().startsWith('\\\\')) {
        return sendJson(403, { success: false, error: 'Caminho de destino UNC não permitido por segurança.' });
      }

      const effectiveDir = (destDir && fs.existsSync(destDir)) ? destDir : getEffectiveDownloadsDir();
      let resolvedFileName = fileName;
      if (!resolvedFileName) {
        try {
          resolvedFileName = path.basename(new URL(url).pathname);
        } catch {}
      }
      if (!resolvedFileName || resolvedFileName === '/' || resolvedFileName.length < 3) {
        resolvedFileName = `download_${Date.now()}.bin`;
      }
      const sanitizedFileName = sanitizeDirectFileName(resolvedFileName, `download_${Date.now()}.bin`);
      const targetFilePath = path.join(effectiveDir, sanitizedFileName);
      const id = taskId || `dl_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

      if (activeDirectDownloads.has(id)) {
        const existing = activeDirectDownloads.get(id);
        return sendJson(200, { success: true, message: 'Download já existente', task: serializeDirectTask(existing) });
      }

      const task = {
        id,
        game_id: game_id || '',
        title: title || sanitizedFileName,
        platform: platform || 'pc',
        url,
        fileName: sanitizedFileName,
        partPath: targetFilePath + '.part',
        fileNameLocked: false,
        destDir: effectiveDir,
        filePath: targetFilePath,
        downloaded_bytes: 0,
        total_bytes: 0,
        progress_percent: 0,
        speed_bytes_per_sec: 0,
        time_remaining: 0,
        status: 'downloading',
        error_message: null,
        cover_url: cover_url || '',
        banner_url: banner_url || ''
      };

      activeDirectDownloads.set(id, task);
      startDirectDownloadServer(task);

      sendJson(200, { success: true, message: 'Download direto iniciado', task: serializeDirectTask(task) });
    } catch (e) {
      console.error('[Direct Download Start Error]', e);
      sendJson(500, { success: false, error: e.message });
    }
    return;
  }

  if (pathname === '/api/download/list' && req.method === 'GET') {
    const list = Array.from(activeDirectDownloads.values()).map(serializeDirectTask);
    sendJson(200, { success: true, downloads: list });
    return;
  }

  if (pathname === '/api/download/status' && req.method === 'GET') {
    const id = parsedUrl.searchParams.get('id');
    const task = id ? activeDirectDownloads.get(id) : null;
    if (task) sendJson(200, { success: true, task: serializeDirectTask(task) });
    else sendJson(404, { success: false, error: 'Tarefa de download não encontrada' });
    return;
  }

  if (pathname === '/api/download/pause' && req.method === 'POST') {
    const body = await readBodyJson();
    const { id } = body;
    const task = id ? activeDirectDownloads.get(id) : null;
    if (task && task.status === 'downloading') {
      task.status = 'paused';
      task.reqEpoch = (task.reqEpoch || 0) + 1;
      task.speed_bytes_per_sec = 0;
      task.time_remaining = 0;

      // Aborta a ligação (a retoma é feita com Range a partir do ficheiro .part).
      try { if (task.req) task.req.destroy(); } catch {}

      const ws = task.writeStream;
      task.writeStream = null;
      task.pauseFlush = new Promise((resolve) => {
        if (!ws || ws.destroyed || ws.writableEnded) return resolve();
        let done = false;
        const finish = () => { if (!done) { done = true; resolve(); } };
        ws.once('error', finish);
        ws.once('close', finish);
        try { ws.end(finish); } catch { finish(); }
      });

      await task.pauseFlush;
      task.pauseFlush = null;
      try {
        if (task.partPath && fs.existsSync(task.partPath)) {
          task.downloaded_bytes = fs.statSync(task.partPath).size;
        }
      } catch {}
      updateDirectProgress(task, true);
    }
    sendJson(200, { success: true });
    return;
  }

  if (pathname === '/api/download/resume' && req.method === 'POST') {
    const body = await readBodyJson();
    const { id } = body;
    const task = id ? activeDirectDownloads.get(id) : null;
    if (task) {
      if (task.pauseFlush) {
        try { await task.pauseFlush; } catch {}
        task.pauseFlush = null;
      }
      if (task.status === 'paused' || task.status === 'error' || task.status === 'cancelled') {
        task.status = 'downloading';
        task.error_message = null;
        startDirectDownloadServer(task, { resume: true });
      }
    }
    sendJson(200, { success: true });
    return;
  }

  if (pathname === '/api/download/cancel' && req.method === 'POST') {
    const body = await readBodyJson();
    const { id } = body;
    const task = id ? (activeDirectDownloads.get(id) || Array.from(activeDirectDownloads.values()).find(t => t.id === id)) : null;
    if (task) {
      const wasCompleted = task.status === 'completed';
      task.status = 'cancelled';
      task.reqEpoch = (task.reqEpoch || 0) + 1;
      task.speed_bytes_per_sec = 0;
      task.time_remaining = 0;
      try { if (task.req) task.req.destroy(); } catch {}
      const ws = task.writeStream;
      task.writeStream = null;
      try { if (ws) ws.destroy(); } catch {}
      try {
        if (task.partPath && fs.existsSync(task.partPath)) {
          fs.unlinkSync(task.partPath);
        }
      } catch {}
      if (!wasCompleted) {
        try {
          if (task.filePath && fs.existsSync(task.filePath)) {
            fs.unlinkSync(task.filePath);
          }
        } catch {}
      }
      if (task.id) activeDirectDownloads.delete(task.id);
    }
    if (id) activeDirectDownloads.delete(id);
    sendJson(200, { success: true });
    return;
  }

  // ------------------------------------------------------------------------
  // API: WebTorrent In-App Direct Downloads (Protegido contra falso 100%)
  // ------------------------------------------------------------------------
  if (pathname === '/api/torrent/start' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const { uri, title, platform, id, cover_url, banner_url } = body;
      if (!uri) return sendJson(400, { success: false, error: 'URI de torrent/magnet obrigatório' });

      const client = await getTorrentClient();
      if (!client) return sendJson(503, { success: false, error: 'WebTorrent não disponível no momento' });

      const customDir = (body.destination_path && fs.existsSync(body.destination_path)) ? body.destination_path : ((body.downloadDir && fs.existsSync(body.downloadDir)) ? body.downloadDir : null);
      const downloadDir = customDir || getEffectiveDownloadsDir();
      const taskId = id || 'tor_' + Date.now();
      cancelledTorrentKeys.delete(taskId);
      cancelledTorrentKeys.delete(uri);

      let existingTorrent = null;
      try {
        existingTorrent = await client.get(uri);
      } catch {}
      if (existingTorrent) {
        const infoHash = existingTorrent.infoHash || taskId;
        cancelledTorrentKeys.delete(infoHash);
        activeTorrentInstances.set(taskId, existingTorrent);
        activeTorrentInstances.set(infoHash, existingTorrent);
        const prev = activeTorrentTasks.get(infoHash) || activeTorrentTasks.get(taskId) || {};
        const isTrulyDone = Boolean(existingTorrent.length > 0 && existingTorrent.downloaded >= existingTorrent.length && existingTorrent.done);
        const neverSeed = Boolean(loadConfig().neverSeed);
        const status = existingTorrent.paused ? 'paused' : (isTrulyDone ? (neverSeed ? 'completed' : 'seeding') : 'downloading');
        const taskObj = {
          id: taskId,
          title: title || existingTorrent.name || 'Torrent',
          platform: platform || 'pc',
          cover_url: cover_url || prev.cover_url || '',
          banner_url: banner_url || prev.banner_url || '',
          uri: uri,
          infoHash: infoHash,
          status: status,
          seeding: status === 'seeding',
          progress: isTrulyDone ? 1 : (existingTorrent.length > 0 ? (existingTorrent.downloaded / existingTorrent.length) : 0),
          downloadSpeed: existingTorrent.downloadSpeed || 0,
          uploadSpeed: existingTorrent.uploadSpeed || 0,
          uploaded: existingTorrent.uploaded || 0,
          downloaded: existingTorrent.downloaded || 0,
          total: existingTorrent.length || 0,
          numPeers: existingTorrent.numPeers || 0,
          timeRemaining: existingTorrent.timeRemaining || 0,
          path: downloadDir
        };
        activeTorrentTasks.set(infoHash, taskObj);
        activeTorrentTasks.set(taskId, taskObj);
        return sendJson(200, { success: true, message: 'Torrent já ativo', infoHash, taskId });
      }

      console.log(`[WebTorrent] Iniciando download: "${title}" em ${downloadDir}`);
      const torrent = client.add(uri, { path: downloadDir });
      activeTorrentInstances.set(taskId, torrent);

      const isCancelled = () =>
        cancelledTorrentKeys.has(taskId) ||
        cancelledTorrentKeys.has(uri) ||
        (torrent.infoHash && cancelledTorrentKeys.has(torrent.infoHash));

      const stopTorrentSeedingInstance = (task) => {
        if (task) {
          task.status = 'completed';
          task.seeding = false;
          task.uploadSpeed = 0;
          task.downloadSpeed = 0;
        }
        try {
          if (typeof torrent.pause === 'function') torrent.pause();
          if (typeof torrent.destroy === 'function') {
            torrent.destroy({ destroyStore: false });
          } else if (client && typeof client.remove === 'function') {
            client.remove(torrent, { destroyStore: false });
          }
        } catch {}
        activeTorrentInstances.delete(taskId);
        if (torrent.infoHash) activeTorrentInstances.delete(torrent.infoHash);
      };

      const initialTorrentTask = {
        id: taskId,
        title: title || 'Download Torrent',
        platform: platform || 'pc',
        cover_url: cover_url || '',
        banner_url: banner_url || '',
        uri: uri,
        infoHash: torrent.infoHash || '',
        status: 'downloading',
        seeding: false,
        progress: 0,
        downloadSpeed: 0,
        uploadSpeed: 0,
        uploaded: 0,
        downloaded: 0,
        total: 0,
        numPeers: 0,
        timeRemaining: 0,
        path: downloadDir
      };

      activeTorrentTasks.set(taskId, initialTorrentTask);
      if (torrent.infoHash) {
        activeTorrentTasks.set(torrent.infoHash, initialTorrentTask);
        activeTorrentInstances.set(torrent.infoHash, torrent);
      }

      torrent.on('infoHash', () => {
        if (isCancelled()) return;
        const prev = activeTorrentTasks.get(taskId) || activeTorrentTasks.get(torrent.infoHash) || {};
        const updated = {
          ...prev,
          id: taskId,
          title: title || torrent.name || prev.title || 'Download Torrent',
          platform: platform || prev.platform || 'pc',
          cover_url: cover_url || prev.cover_url || '',
          banner_url: banner_url || prev.banner_url || '',
          infoHash: torrent.infoHash,
          status: prev.status === 'paused' ? 'paused' : 'downloading'
        };
        activeTorrentInstances.set(torrent.infoHash, torrent);
        activeTorrentTasks.set(torrent.infoHash, updated);
        activeTorrentTasks.set(taskId, updated);
      });

      torrent.on('metadata', () => {
        if (isCancelled()) return;
        console.log(`[WebTorrent Metadados] "${torrent.name || title}" - Total: ${torrent.length} bytes`);
        const task = activeTorrentTasks.get(torrent.infoHash) || activeTorrentTasks.get(taskId) || {};
        task.title = title || torrent.name || task.title;
        task.total = torrent.length || task.total || 0;
        task.infoHash = torrent.infoHash;
        activeTorrentTasks.set(torrent.infoHash, task);
        activeTorrentTasks.set(taskId, task);
      });

      torrent.on('ready', () => {
        if (isCancelled()) return;
        console.log(`[WebTorrent Pronto] "${torrent.name || title}" - Peers: ${torrent.numPeers}, Tamanho: ${torrent.length}`);
        const task = activeTorrentTasks.get(torrent.infoHash) || activeTorrentTasks.get(taskId) || {};
        task.title = title || torrent.name || task.title;
        task.total = torrent.length || task.total || 0;
        task.infoHash = torrent.infoHash;
        activeTorrentTasks.set(torrent.infoHash, task);
        activeTorrentTasks.set(taskId, task);
      });

      torrent.on('download', () => {
        if (isCancelled()) return;
        const task = activeTorrentTasks.get(torrent.infoHash) || activeTorrentTasks.get(taskId) || {};
        task.title = title || torrent.name || task.title;
        task.total = torrent.length || task.total || 0;
        task.downloaded = torrent.downloaded || 0;
        task.downloadSpeed = torrent.downloadSpeed || 0;
        task.uploadSpeed = torrent.uploadSpeed || 0;
        task.uploaded = torrent.uploaded || 0;
        task.numPeers = torrent.numPeers || 0;
        task.timeRemaining = torrent.timeRemaining || 0;
        task.progress = task.total > 0 ? (task.downloaded / task.total) : (torrent.progress || 0);

        if (task.total > 0 && task.downloaded >= task.total && (torrent.done || task.progress >= 0.999)) {
          task.progress = 1;
          if (loadConfig().neverSeed) {
            stopTorrentSeedingInstance(task);
          } else {
            task.status = 'seeding';
            task.seeding = true;
          }
        } else if (task.status !== 'paused') {
          task.status = 'downloading';
        }

        activeTorrentTasks.set(torrent.infoHash, task);
        activeTorrentTasks.set(taskId, task);
      });

      torrent.on('upload', () => {
        if (isCancelled()) return;
        const task = activeTorrentTasks.get(torrent.infoHash) || activeTorrentTasks.get(taskId);
        if (!task) return;
        if (loadConfig().neverSeed && (task.progress >= 0.999 || torrent.done)) {
          stopTorrentSeedingInstance(task);
          return;
        }
        task.uploadSpeed = torrent.uploadSpeed || 0;
        task.uploaded = torrent.uploaded || 0;
        task.numPeers = torrent.numPeers || 0;
        if (task.status === 'completed' || task.status === 'seeding') {
          task.status = 'seeding';
          task.seeding = true;
        }
      });

      torrent.on('done', () => {
        if (isCancelled()) return;
        const task = activeTorrentTasks.get(torrent.infoHash) || activeTorrentTasks.get(taskId) || {};
        if (torrent.length > 0 && (torrent.downloaded >= torrent.length || torrent.progress >= 0.999)) {
          console.log(`[WebTorrent Concluído] "${torrent.name || title}" finalizado e íntegro!`);
          task.progress = 1;
          task.downloadSpeed = 0;
          task.downloaded = torrent.length;
          if (loadConfig().neverSeed) {
            stopTorrentSeedingInstance(task);
          } else {
            task.status = 'seeding';
            task.seeding = true;
            task.uploadSpeed = torrent.uploadSpeed || 0;
            task.uploaded = torrent.uploaded || 0;
          }
          activeTorrentTasks.set(torrent.infoHash, task);
          activeTorrentTasks.set(taskId, task);
        } else {
          console.log(`[WebTorrent] "done" prematuro ignorado (length=${torrent.length}, downloaded=${torrent.downloaded})`);
        }
      });

      torrent.on('error', err => {
        if (isCancelled()) return;
        console.warn(`[WebTorrent Error] ${err.message}`);
        const task = activeTorrentTasks.get(torrent.infoHash) || activeTorrentTasks.get(taskId) || {};
        task.status = 'error';
        task.seeding = false;
        task.error = err.message;
        activeTorrentTasks.set(torrent.infoHash, task);
        activeTorrentTasks.set(taskId, task);
      });

      sendJson(200, { success: true, message: 'Download de torrent iniciado', taskId });
    } catch (e) {
      console.error('[Torrent Start Error]', e);
      sendJson(500, { success: false, error: e.message });
    }
    return;
  }

  if (pathname === '/api/torrent/list' && req.method === 'GET') {
    const neverSeed = Boolean(loadConfig().neverSeed);
    const list = Array.from(new Set(activeTorrentTasks.values())).map(task => {
      const inst = activeTorrentInstances.get(task.infoHash) || activeTorrentInstances.get(task.id);
      if (inst && !inst.destroyed) {
        task.uploadSpeed = inst.uploadSpeed || 0;
        task.uploaded = inst.uploaded || 0;
        task.numPeers = inst.numPeers || 0;
        if (task.status === 'seeding' && neverSeed) {
          task.status = 'completed';
          task.seeding = false;
          task.uploadSpeed = 0;
          try { inst.destroy({ destroyStore: false }); } catch {}
          activeTorrentInstances.delete(task.id);
          if (task.infoHash) activeTorrentInstances.delete(task.infoHash);
        }
      } else if (task.status === 'seeding') {
        task.status = 'completed';
        task.seeding = false;
        task.uploadSpeed = 0;
      }
      return task;
    });
    sendJson(200, { success: true, torrents: list });
    return;
  }

  if (pathname === '/api/torrent/status' && req.method === 'GET') {
    const hash = parsedUrl.searchParams.get('hash') || parsedUrl.searchParams.get('id');
    const task = hash ? (activeTorrentTasks.get(hash) || null) : null;
    if (task) sendJson(200, { success: true, torrent: task });
    else sendJson(404, { success: false, error: 'Torrent não encontrado' });
    return;
  }

  if (pathname === '/api/torrent/pause' && req.method === 'POST') {
    const body = await readBodyJson();
    const { hash, id } = body;
    const targetKey = hash || id;
    const task = targetKey ? (activeTorrentTasks.get(targetKey) || Array.from(activeTorrentTasks.values()).find(t => t.id === targetKey || t.infoHash === targetKey)) : null;
    if (task) {
      task.status = 'paused';
      task.downloadSpeed = 0;
      if (task.id) activeTorrentTasks.set(task.id, task);
      if (task.infoHash) activeTorrentTasks.set(task.infoHash, task);
      const client = await getTorrentClient();
      if (client) {
        try {
          const torrentKey = task.infoHash || targetKey;
          const torrent = client.get(torrentKey);
          if (torrent && typeof torrent.pause === 'function') torrent.pause();
        } catch (err) {
          console.warn('[WebTorrent pause error]', err.message);
        }
      }
    }
    sendJson(200, { success: true });
    return;
  }

  if (pathname === '/api/torrent/resume' && req.method === 'POST') {
    const body = await readBodyJson();
    const { hash, id } = body;
    const targetKey = hash || id;
    const task = targetKey ? (activeTorrentTasks.get(targetKey) || Array.from(activeTorrentTasks.values()).find(t => t.id === targetKey || t.infoHash === targetKey)) : null;
    if (task) {
      task.status = 'downloading';
      if (task.id) activeTorrentTasks.set(task.id, task);
      if (task.infoHash) activeTorrentTasks.set(task.infoHash, task);
      const client = await getTorrentClient();
      if (client) {
        try {
          const torrentKey = task.infoHash || targetKey;
          const torrent = client.get(torrentKey);
          if (torrent && typeof torrent.resume === 'function') torrent.resume();
        } catch (err) {
          console.warn('[WebTorrent resume error]', err.message);
        }
      }
    }
    sendJson(200, { success: true });
    return;
  }

  if (pathname === '/api/torrent/stop-seeding' && req.method === 'POST') {
    const body = await readBodyJson();
    const { hash, id } = body;
    const targetKey = hash || id;
    const task = targetKey ? (activeTorrentTasks.get(targetKey) || Array.from(activeTorrentTasks.values()).find(t => t.id === targetKey || t.infoHash === targetKey)) : null;
    if (task) {
      task.status = 'completed';
      task.seeding = false;
      task.uploadSpeed = 0;
      task.downloadSpeed = 0;
      const client = await getTorrentClient();
      const torrent = activeTorrentInstances.get(task.id) || activeTorrentInstances.get(task.infoHash) || (client && (client.get(task.infoHash || task.uri || targetKey)));
      if (torrent) {
        try {
          if (typeof torrent.pause === 'function') torrent.pause();
          if (typeof torrent.destroy === 'function') torrent.destroy({ destroyStore: false });
          else if (client && typeof client.remove === 'function') client.remove(torrent, { destroyStore: false });
        } catch {}
      }
      if (task.id) activeTorrentInstances.delete(task.id);
      if (task.infoHash) activeTorrentInstances.delete(task.infoHash);
    }
    sendJson(200, { success: true });
    return;
  }

  if (pathname === '/api/torrent/cancel' && req.method === 'POST') {
    const body = await readBodyJson();
    const { hash, id } = body;
    const targetKey = hash || id;
    let task = null;
    if (targetKey) {
      task = activeTorrentTasks.get(targetKey) || Array.from(activeTorrentTasks.values()).find(t => t.id === targetKey || t.infoHash === targetKey);
    }
    if (targetKey) cancelledTorrentKeys.add(targetKey);
    if (task) {
      if (task.id) cancelledTorrentKeys.add(task.id);
      if (task.infoHash) cancelledTorrentKeys.add(task.infoHash);
      if (task.uri) cancelledTorrentKeys.add(task.uri);
      task.status = 'cancelled';
    }

    const client = await getTorrentClient();
    const candidates = new Set();
    if (targetKey && activeTorrentInstances.get(targetKey)) candidates.add(activeTorrentInstances.get(targetKey));
    if (task?.id && activeTorrentInstances.get(task.id)) candidates.add(activeTorrentInstances.get(task.id));
    if (task?.infoHash && activeTorrentInstances.get(task.infoHash)) candidates.add(activeTorrentInstances.get(task.infoHash));
    if (client) {
      for (const k of [task?.infoHash, task?.uri, targetKey].filter(Boolean)) {
        try {
          const got = await client.get(k);
          if (got) candidates.add(got);
        } catch {}
      }
      if (Array.isArray(client.torrents)) {
        for (const t of client.torrents) {
          if ((task?.infoHash && t.infoHash === task.infoHash) || (task?.uri && t.magnetURI === task.uri) || (targetKey && t.infoHash === targetKey)) {
            candidates.add(t);
          }
        }
      }
    }

    for (const torrent of candidates) {
      try {
        if (typeof torrent.pause === 'function') torrent.pause();
        if (typeof torrent.destroy === 'function') {
          torrent.destroy({ destroyStore: false });
        } else if (client && typeof client.remove === 'function') {
          client.remove(torrent, { destroyStore: false });
        }
      } catch (err) {
        console.warn('[WebTorrent cancel error]', err.message);
      }
    }

    if (task) {
      if (task.id) {
        activeTorrentTasks.delete(task.id);
        activeTorrentInstances.delete(task.id);
      }
      if (task.infoHash) {
        activeTorrentTasks.delete(task.infoHash);
        activeTorrentInstances.delete(task.infoHash);
      }
    }
    if (targetKey) {
      activeTorrentTasks.delete(targetKey);
      activeTorrentInstances.delete(targetKey);
    }
    sendJson(200, { success: true });
    return;
  }

  // ------------------------------------------------------------------------
  // API: Capas & Heroes do SteamGridDB
  // ------------------------------------------------------------------------
  if (pathname === '/api/cover' && req.method === 'GET') {
    const rawTitle = parsedUrl.searchParams.get('title');
    if (!rawTitle) return sendJson(400, { success: false, error: 'Título obrigatório' });
    try {
      const coverUrl = await fetchGameCover(rawTitle);
      const heroUrl = await fetchGameHero(rawTitle);
      const urlStr = (typeof coverUrl === 'object' && coverUrl) ? (coverUrl.url || null) : (coverUrl || null);
      sendJson(200, { success: true, title: rawTitle, url: urlStr, coverUrl: urlStr, heroUrl: heroUrl });
    } catch (err) {
      sendJson(500, { success: false, error: err.message });
    }
    return;
  }

  if (pathname === '/api/hero' && req.method === 'GET') {
    const rawTitle = parsedUrl.searchParams.get('title');
    if (!rawTitle) return sendJson(400, { success: false, error: 'Título obrigatório' });
    try {
      const heroUrl = await fetchGameHero(rawTitle);
      const logoUrl = await fetchGameLogo(rawTitle);
      sendJson(200, { success: true, title: rawTitle, heroUrl: heroUrl, url: heroUrl, logoUrl: logoUrl });
    } catch (err) {
      sendJson(500, { success: false, error: err.message });
    }
    return;
  }

  if (pathname === '/api/logo' && req.method === 'GET') {
    const rawTitle = parsedUrl.searchParams.get('title');
    if (!rawTitle) return sendJson(400, { success: false, error: 'Título obrigatório' });
    try {
      const logoUrl = await fetchGameLogo(rawTitle);
      sendJson(200, { success: true, title: rawTitle, logoUrl: logoUrl, url: logoUrl });
    } catch (err) {
      sendJson(500, { success: false, error: err.message });
    }
    return;
  }

  // ------------------------------------------------------------------------
  // API: Capturas de Ecrã / Screenshots do Jogo (Steam Store appdetails)
  // ------------------------------------------------------------------------
  if (pathname === '/api/screenshots' && req.method === 'GET') {
    const rawTitle = parsedUrl.searchParams.get('title');
    if (!rawTitle) return sendJson(400, { success: false, error: 'Título obrigatório' });
    try {
      global.__azScreenshotsCache = global.__azScreenshotsCache || new Map();
      const cacheKey = rawTitle.toLowerCase().trim();
      if (global.__azScreenshotsCache.has(cacheKey)) {
        return sendJson(200, global.__azScreenshotsCache.get(cacheKey));
      }
      const appId = await resolveSteamAppId(rawTitle);
      if (!appId) {
        const emptyRes = { success: true, appId: null, screenshots: [] };
        global.__azScreenshotsCache.set(cacheKey, emptyRes);
        return sendJson(200, emptyRes);
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      let screenshots = [];
      try {
        const resp = await fetch(`https://store.steampowered.com/api/appdetails?appids=${encodeURIComponent(appId)}&filters=screenshots`, { signal: controller.signal });
        if (resp.ok) {
          const json = await resp.json();
          const list = json?.[String(appId)]?.data?.screenshots;
          if (Array.isArray(list)) {
            screenshots = list.slice(0, 4).map(s => ({
              id: s.id,
              thumb: s.path_thumbnail || s.path_full,
              full: s.path_full || s.path_thumbnail
            }));
          }
        }
      } finally {
        clearTimeout(timer);
      }
      const result = { success: true, appId: String(appId), screenshots };
      global.__azScreenshotsCache.set(cacheKey, result);
      sendJson(200, result);
    } catch (err) {
      sendJson(200, { success: false, appId: null, screenshots: [], error: err.message });
    }
    return;
  }

  // ------------------------------------------------------------------------
  // API: Espaço em Disco (Sidebar Disk Widget)
  // ------------------------------------------------------------------------
  if (pathname === '/api/disk-space' && req.method === 'GET') {
    try {
      const cfg = loadConfig();
      let targetDir = String(cfg.downloadDir || '').trim() || process.cwd();
      if (!fs.existsSync(targetDir)) targetDir = process.cwd();
      const stats = fs.statfsSync(targetDir);
      const bsize = Number(stats.bsize) || 4096;
      const totalBytes = (Number(stats.blocks) || 0) * bsize;
      const freeBytes = (Number(stats.bavail ?? stats.bfree) || 0) * bsize;
      const usedPct = totalBytes > 0 ? Math.min(100, Math.max(0, Math.round(((totalBytes - freeBytes) / totalBytes) * 100))) : 0;
      const rootMatch = /^[A-Za-z]:/.exec(path.resolve(targetDir));
      const drive = rootMatch ? `NVMe ${rootMatch[0]}` : 'NVMe Vault';
      sendJson(200, { success: true, drive, path: targetDir, freeBytes, totalBytes, usedPct });
    } catch (err) {
      sendJson(200, { success: false, drive: 'Local Vault', freeBytes: 0, totalBytes: 0, usedPct: 0 });
    }
    return;
  }

  // ------------------------------------------------------------------------
  // API: Configuração
  // ------------------------------------------------------------------------
  if (pathname === '/api/config') {
    if (req.method === 'GET') {
      const cfg = loadConfig();
      const activeKey = getSteamGridApiKey();
      const maskedKey = activeKey
        ? (activeKey.length > 8 ? `${activeKey.slice(0, 4)}${'•'.repeat(Math.max(4, activeKey.length - 8))}${activeKey.slice(-4)}` : '••••••••')
        : 'Not configured (Steam Store fallback)';
      const { steamgridApiKey: _omitKey, ...safeCfg } = cfg;
      sendJson(200, {
        ...safeCfg,
        hasSteamgridKey: Boolean(activeKey),
        isCustom: Boolean(String(cfg.steamgridApiKey || '').trim()),
        maskedKey
      });
      return;
    }
    if (req.method === 'POST') {
      try {
        const body = await readBodyJson();
        const current = loadConfig();
        const allowedKeys = ['steamgridApiKey', 'downloadDir', 'maxDownloadKBps', 'maxUploadKBps', 'neverSeed', 'autoExtract', 'companionEnabled', 'language', 'theme', 'closeOnLaunch'];
        const safePatch = {};
        for (const k of allowedKeys) {
          if (Object.prototype.hasOwnProperty.call(body, k)) safePatch[k] = body[k];
        }
        const updated = { ...current, ...safePatch };
        saveConfig(updated);
        applyTorrentThrottle(updated);
        if (updated.neverSeed) {
          for (const task of activeTorrentTasks.values()) {
            if (task && task.status === 'seeding') {
              task.status = 'completed';
              task.seeding = false;
              task.uploadSpeed = 0;
              const inst = activeTorrentInstances.get(task.id) || activeTorrentInstances.get(task.infoHash);
              if (inst) {
                try {
                  if (typeof inst.pause === 'function') inst.pause();
                  if (typeof inst.destroy === 'function') inst.destroy({ destroyStore: false });
                } catch {}
                if (task.id) activeTorrentInstances.delete(task.id);
                if (task.infoHash) activeTorrentInstances.delete(task.infoHash);
              }
            }
          }
        }
        sendJson(200, { success: true, message: 'Configuração salva com sucesso', config: updated });
      } catch (err) {
        sendJson(500, { success: false, error: err.message });
      }
      return;
    }
  }

  if (pathname === '/api/config/test' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const providedKey = String(body.key || body.steamgridApiKey || '').trim();
      const key = getSteamGridApiKey(providedKey);
      if (!key) {
        return sendJson(400, {
          success: false,
          usedDefault: false,
          message: 'Nenhuma chave API SteamGridDB configurada. Insira a sua chave gratuita (steamgriddb.com) ou use o fallback automático da Steam Store.'
        });
      }

      const testUrl = `https://www.steamgriddb.com/api/v2/search/autocomplete/${encodeURIComponent('Half-Life')}`;
      const resTest = await fetch(testUrl, { headers: { 'Authorization': `Bearer ${key}` } });

      if (resTest.ok) {
        const data = await resTest.json();
        if (data.success) {
          return sendJson(200, {
            success: true,
            usedDefault: false,
            message: 'Chave API válida e comunicando normalmente com o SteamGridDB!'
          });
        }
      }
      return sendJson(401, { success: false, usedDefault: false, message: 'Chave inválida ou recusada pelo SteamGridDB (HTTP ' + resTest.status + ')' });
    } catch (err) {
      return sendJson(500, { success: false, message: 'Erro ao testar conexão: ' + err.message });
    }
  }

  // ------------------------------------------------------------------------
  // Abertura de URLs externas no navegador padrão do sistema (Tauri / Web)
  // ------------------------------------------------------------------------
  if (pathname === '/api/open-external-url' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const targetUrl = (body.url || '').trim();
      if (!targetUrl) {
        return sendJson(400, { success: false, error: 'URL é obrigatória' });
      }

      if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
        return sendJson(400, { success: false, error: 'Apenas URLs http e https são permitidas' });
      }

      console.log(`[Open Browser] A abrir navegador padrão para: ${targetUrl}`);
      if (process.platform === 'win32') {
        execFile('powershell.exe', [
          '-NoProfile', '-NonInteractive', '-Command',
          'Start-Process -FilePath $env:AZ_URL'
        ], { windowsHide: true, env: { ...process.env, AZ_URL: targetUrl } }, (err) => {
          if (err) console.error('[open-external-url error]', err.message);
        });
      } else if (process.platform === 'darwin') {
        execFile('open', [targetUrl], (err) => {
          if (err) console.error('[open-external-url error]', err.message);
        });
      } else {
        execFile('xdg-open', [targetUrl], (err) => {
          if (err) console.error('[open-external-url error]', err.message);
        });
      }

      return sendJson(200, { success: true, url: targetUrl });
    } catch (err) {
      console.error('[open-external-url exception]', err.message);
      return sendJson(500, { success: false, error: err.message });
    }
  }

  // ------------------------------------------------------------------------
  // Auto-detecção de arquivos .json baixados na pasta Downloads do utilizador
  // ------------------------------------------------------------------------
  if (pathname === '/api/sources/detect-downloads' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const targetFileName = (body.fileName || '').trim().toLowerCase();
      const sourceUrl = (body.url || '').trim();
      const customName = (body.name || '').trim();

      const downloadsDir = path.join(os.homedir(), 'Downloads');
      if (!fs.existsSync(downloadsDir)) {
        return sendJson(404, { success: false, error: 'Pasta Downloads não encontrada no sistema.' });
      }

      const files = fs.readdirSync(downloadsDir);
      let matchedFile = null;
      const baseName = targetFileName ? targetFileName.replace(/\.json$/i, '') : '';
      const now = Date.now();

      // Obter todos os arquivos .json modificados nos últimos 30 minutos
      const jsonFiles = files.filter(f => f.toLowerCase().endsWith('.json'));
      const recentJsonFiles = [];
      for (const jf of jsonFiles) {
        try {
          const stat = fs.statSync(path.join(downloadsDir, jf));
          if (now - stat.mtimeMs < 30 * 60 * 1000) {
            recentJsonFiles.push({ name: jf, mtimeMs: stat.mtimeMs, size: stat.size });
          }
        } catch {}
      }
      recentJsonFiles.sort((a, b) => b.mtimeMs - a.mtimeMs);

      // 1. Prioridade: arquivo recente com nome correspondente (ex: catalog.json, catalog (1).json)
      if (baseName && recentJsonFiles.length > 0) {
        const matchingRecent = recentJsonFiles.find(f => {
          const lower = f.name.toLowerCase();
          return lower === targetFileName || lower.startsWith(baseName.toLowerCase());
        });
        if (matchingRecent) matchedFile = matchingRecent.name;
      }

      // 2. Se não houver com nome correspondente, pegar o .json mais recente baixado
      if (!matchedFile && recentJsonFiles.length > 0) {
        matchedFile = recentJsonFiles[0].name;
      }

      // 3. Fallback: qualquer arquivo na pasta que tenha o nome exato
      if (!matchedFile && targetFileName && files.some(f => f.toLowerCase() === targetFileName)) {
        matchedFile = files.find(f => f.toLowerCase() === targetFileName);
      }

      if (!matchedFile) {
        return sendJson(404, {
          success: false,
          error: `Nenhum arquivo ${targetFileName ? '"' + targetFileName + '" ' : ''}encontrado na tua pasta Downloads.`
        });
      }

      const fullSourcePath = path.join(downloadsDir, matchedFile);
      const text = fs.readFileSync(fullSourcePath, 'utf8').replace(/^\uFEFF/, '').trim();
      let rawJson;
      try {
        rawJson = JSON.parse(text);
      } catch (e) {
        return sendJson(400, { success: false, error: `O arquivo ${matchedFile} não é um JSON válido: ` + e.message });
      }

      const items = extractDownloadsFromRawJson(rawJson);
      const sources = loadSources();

      // Verificar se a fonte já existe (por URL ou nome) para atualizar em vez de duplicar
      const existingSource = sources.find(s => 
        (sourceUrl && s.url && s.url.trim().toLowerCase() === sourceUrl.toLowerCase()) ||
        (s.name && customName && s.name.trim().toLowerCase() === customName.toLowerCase())
      );

      let savedSource;
      if (existingSource) {
        const filePath = path.join(SOURCES_DIR, existingSource.fileName);
        fs.writeFileSync(filePath, JSON.stringify(rawJson, null, 2), 'utf8');
        existingSource.itemCount = items.length;
        existingSource.gameCount = items.length;
        existingSource.lastSync = new Date().toISOString();
        savedSource = existingSource;
      } else {
        const sourceId = 'src_' + Date.now();
        const storedFileName = `${sourceId}.json`;
        const targetPath = path.join(SOURCES_DIR, storedFileName);

        fs.writeFileSync(targetPath, JSON.stringify(rawJson, null, 2), 'utf8');

        const sourceName = customName || rawJson.name || path.basename(matchedFile, '.json');
        savedSource = {
          id: sourceId,
          name: sourceName,
          url: sourceUrl || `local://${matchedFile}`,
          fileName: storedFileName,
          enabled: true,
          addedAt: new Date().toISOString(),
          itemCount: items.length,
          gameCount: items.length,
          lastSync: new Date().toISOString()
        };
        sources.push(savedSource);
      }

      saveSources(sources);
      const combined = regenerateCombinedData();

      return sendJson(200, {
        success: true,
        detectedFile: matchedFile,
        source: savedSource,
        totalGames: combined.downloads.length
      });
    } catch (err) {
      console.error('[Detect Downloads Error]', err.message);
      return sendJson(500, { success: false, error: 'Erro ao importar arquivo do Downloads: ' + err.message });
    }
  }

  if (pathname === '/api/sources' && req.method === 'GET') {
    sendJson(200, loadSources());
    return;
  }

  if (pathname === '/api/sources' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const url = (body.url || '').trim();
      const name = (body.name || '').trim();

      if (!url) return sendJson(400, { success: false, error: 'URL é obrigatória' });
      if (!isSafeExternalHttpUrl(url)) {
        return sendJson(400, { success: false, error: 'URL inválida ou bloqueada por segurança (apenas HTTP/HTTPS público).' });
      }

      const sources = loadSources();
      if (sources.some(s => s.url && s.url.trim().toLowerCase() === url.toLowerCase())) {
        return sendJson(400, { success: false, error: 'Esta fonte já está cadastrada.' });
      }

      console.log(`[Add Source] Baixando: ${url}`);
      let fetchRes;
      try {
        fetchRes = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 GameLinker/2.0'
          }
        });
      } catch (netErr) {
        return sendJson(400, {
          success: false,
          error: `Erro de conexão ao acessar URL: ${netErr.message}`
        });
      }

      const suggestedName = (url.split('/').pop().endsWith('.json')) ? url.split('/').pop() : 'source.json';

      if (!fetchRes.ok) {
        if (fetchRes.status === 403) {
          return sendJson(200, {
            success: false,
            cloudflare: true,
            url: url,
            name: name,
            suggestedFileName: suggestedName,
            error: 'Esta fonte retornou acesso restrito / verificação anti-bot (HTTP 403). Abra no navegador para validar e salvar.'
          });
        }
        throw new Error(`Falha ao baixar fonte: HTTP ${fetchRes.status} ${fetchRes.statusText}`);
      }

      const text = await fetchRes.text();

      if (text.includes('Just a moment...') || text.includes('challenges.cloudflare.com') || text.includes('cf-mitigated')) {
        return sendJson(200, {
          success: false,
          cloudflare: true,
          url: url,
          name: name,
          suggestedFileName: suggestedName,
          error: 'Esta fonte está protegida pelo Cloudflare Turnstile anti-bot. Abra no navegador para validar e salvar.'
        });
      }

      let rawJson;
      try {
        rawJson = JSON.parse(text);
      } catch (parseErr) {
        throw new Error('O conteúdo baixado não é um JSON válido: ' + parseErr.message);
      }

      const items = extractDownloadsFromRawJson(rawJson);
      const sourceId = 'src_' + Date.now();
      const fileName = `${sourceId}.json`;
      const filePath = path.join(SOURCES_DIR, fileName);

      fs.writeFileSync(filePath, JSON.stringify(rawJson, null, 2), 'utf8');

      const sourceName = name || rawJson.name || path.basename(url, '.json');
      const newSource = {
        id: sourceId,
        name: sourceName,
        url: url,
        fileName: fileName,
        enabled: true,
        addedAt: new Date().toISOString(),
        itemCount: items.length,
        gameCount: items.length,
        lastSync: new Date().toISOString()
      };

      sources.push(newSource);
      saveSources(sources);
      saveConfig({ ...loadConfig(), sourcesUpdatedAt: new Date().toISOString() });
      const combined = regenerateCombinedData();

      sendJson(200, {
        success: true,
        source: newSource,
        totalGames: combined.downloads.length
      });
    } catch (err) {
      console.error('[Add Source Error]', err);
      sendJson(500, { success: false, error: err.message });
    }
    return;
  }

  if (pathname === '/api/sources/import' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const rawInput = body.content ?? body.jsonText ?? body.data;
      const fileNameRaw = body.fileName || 'imported.json';
      const name = (body.name || '').trim() || path.basename(fileNameRaw, path.extname(fileNameRaw));

      if (!rawInput || (typeof rawInput === 'string' && !rawInput.trim())) {
        return sendJson(400, { success: false, error: 'Conteúdo JSON não enviado.' });
      }

      let rawJson;
      try {
        const cleaned = typeof rawInput === 'string' ? rawInput.replace(/^\uFEFF/, '').trim() : rawInput;
        rawJson = typeof cleaned === 'string' ? JSON.parse(cleaned) : cleaned;
      } catch (e) {
        return sendJson(400, { success: false, error: 'JSON inválido: ' + e.message });
      }

      const items = extractDownloadsFromRawJson(rawJson);
      if (!Array.isArray(items)) {
        return sendJson(400, { success: false, error: 'Formato JSON não reconhecido como catálogo de jogos.' });
      }
      const sourceId = 'src_' + Date.now();
      const fileName = `${sourceId}.json`;
      const filePath = path.join(SOURCES_DIR, fileName);

      fs.writeFileSync(filePath, JSON.stringify(rawJson, null, 2), 'utf8');

      const sources = loadSources();
      const newSource = {
        id: sourceId,
        name: name || rawJson.name || 'Fonte Importada',
        url: 'local://' + fileNameRaw,
        fileName: fileName,
        enabled: true,
        addedAt: new Date().toISOString(),
        itemCount: items.length,
        gameCount: items.length,
        lastSync: new Date().toISOString(),
        isLocal: true
      };

      sources.push(newSource);
      saveSources(sources);
      saveConfig({ ...loadConfig(), sourcesUpdatedAt: new Date().toISOString() });
      const combined = regenerateCombinedData();

      sendJson(200, {
        success: true,
        source: newSource,
        totalGames: combined.downloads.length
      });
    } catch (err) {
      console.error('[Import Source Error]', err);
      sendJson(500, { success: false, error: err.message });
    }
    return;
  }

  const toggleMatch = pathname.match(/^\/api\/sources\/([^/]+)\/toggle$/);
  if (toggleMatch && req.method === 'POST') {
    const sourceId = toggleMatch[1];
    const sources = loadSources();
    const source = sources.find(s => s.id === sourceId);
    if (!source) return sendJson(404, { success: false, error: 'Fonte não encontrada' });

    source.enabled = source.enabled === false ? true : false;
    saveSources(sources);
    saveConfig({ ...loadConfig(), sourcesUpdatedAt: new Date().toISOString() });

    sendJson(200, {
      success: true,
      source: source
    });

    // Run cache regeneration in background without holding HTTP response
    setImmediate(() => {
      try {
        regenerateCombinedData();
      } catch (err) {
        console.error('[Sources] Background regenerate failed:', err);
      }
    });
    return;
  }

  const syncSingleMatch = pathname.match(/^\/api\/sources\/([^/]+)\/sync$/);
  if (syncSingleMatch && req.method === 'POST') {
    const sourceId = syncSingleMatch[1];
    const sources = loadSources();
    const source = sources.find(s => s.id === sourceId);
    if (!source) return sendJson(404, { success: false, error: 'Fonte não encontrada' });

    if (source.url.startsWith('local://')) {
      return sendJson(200, { success: true, message: 'Fonte local já está atualizada.' });
    }
    if (!isSafeExternalHttpUrl(source.url)) {
      return sendJson(400, { success: false, error: 'URL da fonte bloqueada por segurança.' });
    }

    try {
      const fetchRes = await fetch(source.url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 GameLinker/2.0'
        }
      });
      if (!fetchRes.ok) throw new Error(`HTTP ${fetchRes.status}`);
      const text = await fetchRes.text();
      const rawJson = JSON.parse(text);
      const items = extractDownloadsFromRawJson(rawJson);

      const filePath = path.join(SOURCES_DIR, source.fileName);
      fs.writeFileSync(filePath, JSON.stringify(rawJson, null, 2), 'utf8');

      source.itemCount = items.length;
      source.gameCount = items.length;
      source.lastSync = new Date().toISOString();
      saveSources(sources);
      const combined = regenerateCombinedData();

      sendJson(200, { success: true, source: source, totalGames: combined.downloads.length });
    } catch (e) {
      sendJson(500, { success: false, error: 'Falha ao sincronizar: ' + e.message });
    }
    return;
  }

  if (pathname === '/api/sources' && req.method === 'DELETE') {
    let sources = loadSources();
    const removedCount = sources.length;
    for (const s of sources) {
      if (s && s.fileName) {
        const filePath = path.join(SOURCES_DIR, s.fileName);
        if (fs.existsSync(filePath)) {
          try { fs.unlinkSync(filePath); } catch {}
        }
      }
    }
    saveSources([]);
    saveConfig({ ...loadConfig(), sourcesUpdatedAt: new Date().toISOString() });
    const combined = regenerateCombinedData();
    sendJson(200, {
      success: true,
      removedCount,
      message: 'Todas as fontes foram apagadas.',
      totalGames: combined.downloads.length
    });
    return;
  }

  const deleteMatch = pathname.match(/^\/api\/sources\/([^/]+)$/);
  if (deleteMatch && req.method === 'DELETE') {
    const sourceId = deleteMatch[1];
    let sources = loadSources();
    const source = sources.find(s => s.id === sourceId);
    if (!source) return sendJson(404, { success: false, error: 'Fonte não encontrada' });

    sources = sources.filter(s => s.id !== sourceId);
    const filePath = path.join(SOURCES_DIR, source.fileName);
    if (fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch (e) { console.warn('[Delete file error]', e.message); }
    }

    saveSources(sources);
    saveConfig({ ...loadConfig(), sourcesUpdatedAt: new Date().toISOString() });
    const combined = regenerateCombinedData();

    sendJson(200, {
      success: true,
      message: 'Fonte removida com sucesso.',
      totalGames: combined.downloads.length
    });
    return;
  }

  // ------------------------------------------------------------------------
  // API: SteamGridDB Multi-Asset Browser & Custom Art Selection
  // ------------------------------------------------------------------------
  if (pathname === '/api/steamgrid/assets' && req.method === 'GET') {
    const title = (parsedUrl.searchParams.get('title') || '').trim();
    if (!title) return sendJson(400, { success: false, error: 'Título do jogo em falta.' });
    try {
      const result = await fetchSteamGridAssetsForGame(title);
      return sendJson(200, { success: true, ...result });
    } catch (err) {
      return sendJson(500, { success: false, error: err.message });
    }
  }

  if (pathname === '/api/steamgrid/select' && req.method === 'POST') {
    try {
      const body = await readBodyJson();
      const rawTitle = (body.title || '').trim();
      const extraTitles = Array.isArray(body.extraTitles) ? body.extraTitles.map(t => String(t || '').trim()).filter(Boolean) : [];
      const gameId = body.gameId ? String(body.gameId) : '';
      const type = (body.type || '').toLowerCase();
      const url = (body.url || '').trim();
      if (!rawTitle || !url || !['grid', 'hero', 'logo', 'icon'].includes(type)) {
        return sendJson(400, { success: false, error: 'Parâmetros inválidos (title, type, url).' });
      }
      const normMatchKey = (t) => cleanTitleForSearch(String(t || '')).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const cleanTitle = cleanTitleForSearch(rawTitle);
      const targetMatchKeys = new Set([normMatchKey(cleanTitle), normMatchKey(rawTitle), ...extraTitles.map(normMatchKey)].filter(Boolean));
      const keySet = new Set([cleanTitle, rawTitle, cleanTitle.toLowerCase(), rawTitle.toLowerCase()]);
      for (const et of extraTitles) {
        const cet = cleanTitleForSearch(et);
        if (et) { keySet.add(et); keySet.add(et.toLowerCase()); }
        if (cet) { keySet.add(cet); keySet.add(cet.toLowerCase()); }
      }
      const keys = Array.from(keySet).filter(Boolean);

      const updateCacheMap = (cacheObj) => {
        for (const existingKey of Object.keys(cacheObj)) {
          if (targetMatchKeys.has(normMatchKey(existingKey))) {
            cacheObj[existingKey] = url;
          }
        }
        keys.forEach(k => { cacheObj[k] = url; });
      };

      if (type === 'grid') {
        updateCacheMap(coversCache);
        saveCoversCache(true);
      } else if (type === 'hero') {
        updateCacheMap(heroesCache);
        saveHeroesCache(true);
      } else if (type === 'logo') {
        updateCacheMap(logosCache);
        saveLogosCache(true);
      } else if (type === 'icon') {
        updateCacheMap(iconsCache);
        saveIconsCache(true);
      }

      // Atualizar também na Biblioteca Local caso o jogo exista
      const libFile = path.join(__dirname, 'library_installations.json');
      const lib = getLibraryInstallations();
      let libraryUpdated = false;
      const updatedLibraryItems = [];
      for (const item of lib) {
        const matchId = gameId && (String(item.game_id) === gameId || String(item.id) === gameId);
        const itemNorm = normMatchKey(item.title || '');
        const matchTitle = (item.title || '').toLowerCase().trim() === rawTitle.toLowerCase().trim()
          || (itemNorm && targetMatchKeys.has(itemNorm));
        if (matchId || matchTitle) {
          if (type === 'grid') item.cover_url = url;
          else if (type === 'hero') item.banner_url = url;
          else if (type === 'logo') item.logo_url = url;
          else if (type === 'icon') item.icon_url = url;
          libraryUpdated = true;
          updatedLibraryItems.push(item);
        }
      }
      if (libraryUpdated) fs.writeFileSync(libFile, JSON.stringify(lib, null, 2), 'utf8');

      return sendJson(200, { success: true, type, url, libraryUpdated, updatedLibraryItems });
    } catch (err) {
      return sendJson(500, { success: false, error: err.message });
    }
  }

  if (pathname === '/api/refresh' && req.method === 'POST') {
    try {
      const sources = loadSources();
      let totalSynced = 0;
      const errors = [];

      const activeRemote = sources.filter(s => s.enabled && !s.url.startsWith('local://'));

      await Promise.allSettled(activeRemote.map(async (source) => {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 4000);
          const fetchRes = await fetch(source.url, {
            signal: controller.signal,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 GameLinker/2.0'
            }
          });
          clearTimeout(timer);
          if (!fetchRes.ok) throw new Error(`HTTP ${fetchRes.status}`);
          const text = await fetchRes.text();
          const rawJson = JSON.parse(text);
          const items = extractDownloadsFromRawJson(rawJson);

          const filePath = path.join(SOURCES_DIR, source.fileName);
          fs.writeFileSync(filePath, JSON.stringify(rawJson, null, 2), 'utf8');

          source.itemCount = items.length;
          source.gameCount = items.length;
          source.lastSync = new Date().toISOString();
          totalSynced++;
        } catch (e) {
          errors.push({ source: source.name, error: e.message });
        }
      }));

      saveSources(sources);
      const combined = regenerateCombinedData();

      sendJson(200, {
        success: true,
        message: `Sincronização concluída (${totalSynced} fontes atualizadas).`,
        errors: errors.length ? errors : undefined,
        total: combined.downloads.length,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error('[Refresh All Error]', err);
      sendJson(err.status || 500, { success: false, error: err.message });
    }
    return;
  }

  if (pathname === '/api/status') {
    const sources = loadSources();
    const stats = fs.existsSync(COMBINED_FILE) ? fs.statSync(COMBINED_FILE) : null;
    const totalGames = combinedDownloadsCount || (getCombinedData().downloads?.length || 0);
    sendJson(200, {
      ready: !!stats,
      sourcesCount: sources.length,
      activeSources: sources.filter(s => s.enabled).length,
      totalGames: totalGames,
      lastModified: stats ? stats.mtime : null,
      fileSizeMB: stats ? (stats.size / (1024 * 1024)).toFixed(2) : 0
    });
    return;
  }

  // Servir /rt_ps.json diretamente da memória comprimida (gzip) para startup ultra-rápido e baixo uso de RAM
  if (pathname === '/rt_ps.json' && req.method === 'GET') {
    if (!bootDataReady && bootReadyPromise) {
      await bootReadyPromise.catch(() => {});
    }
    if (!combinedGzipBuffer && !combinedJsonBuffer) getCombinedData();
    const ae = String(req.headers['accept-encoding'] || '');
    if (combinedGzipBuffer && ae.includes('gzip')) {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Encoding': 'gzip',
        'Content-Length': combinedGzipBuffer.length,
        'Cache-Control': 'no-cache'
      });
      res.end(combinedGzipBuffer);
      return;
    }
    const rawFallback = combinedJsonBuffer || (combinedGzipBuffer ? zlib.gunzipSync(combinedGzipBuffer) : null);
    if (rawFallback) {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': rawFallback.length,
        'Cache-Control': 'no-cache'
      });
      res.end(rawFallback);
      return;
    }
  }

  // ------------------------------------------------------------------------
  // Servir Arquivos Estáticos
  // ------------------------------------------------------------------------
  let staticPath = pathname;
  try { staticPath = decodeURIComponent(staticPath); } catch {}
  if (staticPath === '/') staticPath = '/index.html';
  const filePath = path.resolve(__dirname, staticPath.replace(/^\/+/, ''));
  const relPath = path.relative(__dirname, filePath).replace(/\\/g, '/').toLowerCase();

  if (!relPath || relPath.startsWith('..') || path.isAbsolute(relPath)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Acesso Negado');
    return;
  }

  const blockedPrefixesOrFiles = [
    'config.json',
    '.git',
    '.env',
    '.gitignore',
    'server.js',
    'package.json',
    'package-lock.json',
    'sources.json',
    'pkg_keys.json',
    'accounts.json',
    'profiles.json',
    'cloud_config.json',
    'cloud_accounts.json',
    'oauth_config.json',
    'save_mappings.json',
    'pending_cloud_sync.json',
    'covers_cache.json',
    'heroes_cache.json',
    'logos_cache.json',
    'hltb_cache.json',
    'icons_cache.json',
    'steam_appids_cache.json',
    'game_achievements.json',
    'achievements_cache',
    'library_installations.json',
    'backups',
    'downloads',
    'sources_data',
    'src-tauri',
    'scripts',
    'node_modules'
  ];
  const isDotSegment = relPath.split('/').some(seg => seg.startsWith('.'));
  if (isDotSegment || blockedPrefixesOrFiles.some(b => relPath === b || relPath.startsWith(b + '/'))) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Acesso Negado');
    return;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    const stream = fs.createReadStream(filePath);
    stream.on('error', (err) => {
      console.error('[Static Stream Error]', err.message);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Erro ao ler arquivo');
      }
    });
    res.on('close', () => {
      stream.destroy();
    });
    stream.pipe(res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 - Arquivo não encontrado');
  }
});

// Process-level stability guards
process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Unhandled Rejection]', reason);
});

server.on('error', (err) => {
  console.error('[Server Error]', err);
});

let bootDataReady = false;
let bootReadyPromise = null;

function flushCachesOnExit() {
  if (_cacheFlushTimers.has('covers')) saveCoversCache(true);
  if (_cacheFlushTimers.has('heroes')) saveHeroesCache(true);
  if (_cacheFlushTimers.has('logos')) saveLogosCache(true);
}
process.on('SIGINT', () => { flushCachesOnExit(); process.exit(0); });
process.on('SIGTERM', () => { flushCachesOnExit(); process.exit(0); });

let companionTimer = null;
const companionActiveExes = new Map(); // instId -> { startedAt, title, exeName, exePath, workingDir }
const IGNORED_COMPANION_EXES = new Set(['cmd.exe', 'powershell.exe', 'explorer.exe', 'node.exe', 'conhost.exe', 'azmeus.exe']);

function getRunningProcessNamesWin() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve(new Set());
    execFile('tasklist', ['/FO', 'CSV', '/NH'], { windowsHide: true, timeout: 4000 }, (err, stdout) => {
      if (err || !stdout) return resolve(new Set());
      const names = new Set();
      for (const line of stdout.split(/\r?\n/)) {
        const m = line.match(/^"([^"]+)"/);
        if (m && m[1]) names.add(m[1].toLowerCase());
      }
      resolve(names);
    });
  });
}

async function companionSyncGameSave(item, mode = 'pull') {
  try {
    const cloudState = loadCloudAccountsState();
    if (cloudState.settings?.autoSyncOnExit === false || !Array.isArray(cloudState.accounts) || cloudState.accounts.length === 0) return null;
    const instId = String(item.id || item.game_id || item.title || 'unknown');
    const safeId = instId.replace(/[^a-zA-Z0-9_\-]/g, '_');
    const title = item.title || item.exeName || safeId;
    const detected = detectSavePathsForGame(title, item.working_dir || item.workingDir || '', item.executable_path || item.exePath || '');
    const savePath = detected[0]?.path || null;
    const mappedAccId = cloudState.gameAccountMap?.[instId] || cloudState.defaultAccountId;
    const acc = cloudState.accounts.find(a => a.id === mappedAccId) || cloudState.accounts[0];
    if (!acc) return null;

    if (mode === 'push' && savePath) {
      const targetDir = path.join(SAVES_DIR, safeId);
      if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
      const cloudZip = path.join(targetDir, `${safeId}_${Date.now()}.zip`);
      await new Promise((res) => execFile('powershell.exe', [
        '-NoProfile', '-NonInteractive', '-Command',
        'Compress-Archive -LiteralPath $env:AZ_SRC -DestinationPath $env:AZ_DEST -Force'
      ], { windowsHide: true, env: { ...process.env, AZ_SRC: savePath, AZ_DEST: cloudZip } }, () => res()));
    }

    return await syncGameWithAccount({
      state: cloudState,
      account: acc,
      safeId,
      rawGameId: instId,
      title,
      savePath,
      resolution: 'auto'
    });
  } catch (e) {
    console.warn(`[Companion Cloud Sync (${mode}) Warning]`, e.message);
    return null;
  }
}

async function runCompanionTick() {
  const cfg = loadConfig();
  if (!cfg.companionEnabled) return;
  const running = await getRunningProcessNamesWin();
  if (running.size === 0) return;

  const lib = getLibraryInstallations();
  const libById = new Map(lib.map(i => [String(i.id), i]));

  // Detect newly launched library games (even launched outside AZMEUS) -> pull cloud saves immediately
  for (const item of lib) {
    if (!item.executable_path) continue;
    const exeName = path.basename(item.executable_path).toLowerCase();
    if (!exeName || IGNORED_COMPANION_EXES.has(exeName)) continue;
    if (running.has(exeName) && !companionActiveExes.has(String(item.id))) {
      companionActiveExes.set(String(item.id), {
        startedAt: Date.now(),
        title: item.title || exeName,
        exeName,
        exePath: item.executable_path,
        workingDir: item.working_dir || ''
      });
      if (!activeGameSessions.has(String(item.id))) {
        companionSyncGameSave(item, 'pull').catch(() => {});
      }
    }
  }

  // Detect exited library games -> record playtime, scan achievements, auto-sync saves
  let libDirty = false;
  for (const [instId, sess] of Array.from(companionActiveExes.entries())) {
    if (running.has(sess.exeName)) continue;
    companionActiveExes.delete(instId);
    const elapsedSec = Math.round((Date.now() - sess.startedAt) / 1000);
    const item = libById.get(instId);
    if (item && elapsedSec >= 5) {
      item.total_play_time_seconds = (Number(item.total_play_time_seconds) || 0) + elapsedSec;
      item.last_played_at = new Date().toISOString();
      libDirty = true;
    }

    // Refresh local achievements cache
    buildAchievementsSummaryPayload({ fast: false }).catch(() => {});

    // Auto-sync saves to connected cloud account on exit
    await companionSyncGameSave(item || { id: instId, ...sess }, 'push');
  }

  if (libDirty) {
    try { fs.writeFileSync(path.join(__dirname, 'library_installations.json'), JSON.stringify(lib, null, 2), 'utf8'); } catch {}
  }
}

function startCompanionWatcher() {
  if (companionTimer) return;
  companionTimer = setInterval(() => {
    runCompanionTick().catch(() => {});
  }, 4000);
}

function stopCompanionWatcher() {
  if (companionTimer) {
    clearInterval(companionTimer);
    companionTimer = null;
  }
}

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://localhost:${PORT}`;
  console.log(`=================================================`);
  console.log(`  🎮 AZMEUS Multi-Fontes - Servidor Ativo!`);
  console.log(`  🌐 Acesse: ${url}`);
  console.log(`  ⚡ Pressione Ctrl+C para encerrar.`);
  console.log(`=================================================`);

  bootReadyPromise = new Promise((resolve) => {
    setImmediate(() => {
      try {
        ensureCombinedDataReadyOnBoot();
      } catch (e) {
        console.error('[Fast Boot Error]', e);
      } finally {
        bootDataReady = true;
        resolve();
      }
    });
  });

  if (process.platform === 'win32' && process.argv.includes('--open')) {
    execFile('cmd.exe', ['/c', 'start', '', url], { windowsHide: true }, () => {});
  }
  if (loadConfig().companionEnabled) {
    startCompanionWatcher();
  }
});
