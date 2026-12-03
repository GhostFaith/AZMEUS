/**
 * AZMEUS - Application Core (Multi-Source, Covers & SteamGridDB Support)
 * Suporte a Capas Online (SteamGridDB / Steam Store), Multi-Mirrors e Fontes
 */

const API_BASE = (typeof window !== 'undefined' && window.location.port === '3000') ? '' : 'http://localhost:3000';
function apiFetch(endpoint, options = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;
  const opts = options ? { ...options } : {};
  const timeoutMs = opts.timeoutMs !== undefined ? opts.timeoutMs : 15000;
  delete opts.timeoutMs;

  if (!opts.signal && timeoutMs > 0 && typeof AbortController !== 'undefined') {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error(`Timeout (${timeoutMs}ms): ${endpoint}`)), timeoutMs);
    opts.signal = controller.signal;
    return fetch(url, opts).finally(() => clearTimeout(timer));
  }
  return fetch(url, opts);
}

const PLATFORM_CONFIG = {
  ns: { name: 'Nintendo Switch', badge: 'Nintendo Switch (NS)', color: '#ff2d55', bg: 'rgba(255, 45, 85, 0.15)', icon: 'NS' },
  ns2: { name: 'Nintendo Switch 2', badge: 'Nintendo Switch 2 (NS2)', color: '#e11d48', bg: 'rgba(225, 29, 72, 0.15)', icon: 'NS2' },
  ps5: { name: 'PlayStation 5', badge: 'PlayStation 5 (PS5)', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.15)', icon: 'PS5' },
  ps4: { name: 'PlayStation 4', badge: 'PlayStation 4 (PS4)', color: '#0072ce', bg: 'rgba(0, 114, 206, 0.15)', icon: 'PS4' },
  ps3: { name: 'PlayStation 3', badge: 'PlayStation 3 (PS3)', color: '#003791', bg: 'rgba(0, 55, 145, 0.15)', icon: 'PS3' },
  ps2: { name: 'PlayStation 2', badge: 'PlayStation 2 (PS2)', color: '#002060', bg: 'rgba(0, 32, 96, 0.2)', icon: 'PS2' },
  ps1: { name: 'PlayStation 1', badge: 'PlayStation 1 (PS1)', color: '#64748b', bg: 'rgba(100, 116, 139, 0.15)', icon: 'PS1' },
  psp: { name: 'PlayStation Portable', badge: 'PlayStation Portable (PSP)', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)', icon: 'PSP' },
  psv: { name: 'PlayStation Vita', badge: 'PlayStation Vita (PSV)', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.15)', icon: 'PSV' },
  psx_psp: { name: 'PSX para PSP', badge: 'PSX para PSP (PSX-PSP)', color: '#475569', bg: 'rgba(71, 85, 105, 0.15)', icon: 'PSX' },
  x360: { name: 'Xbox 360', badge: 'Xbox 360 (X360)', color: '#107c10', bg: 'rgba(16, 124, 16, 0.15)', icon: 'X360' },
  xbox: { name: 'Xbox Original', badge: 'Xbox Original (Xbox)', color: '#15803d', bg: 'rgba(21, 128, 61, 0.15)', icon: 'XBOX' },
  dc: { name: 'Sega Dreamcast', badge: 'Sega Dreamcast (DC)', color: '#f97316', bg: 'rgba(249, 115, 22, 0.15)', icon: 'DC' },
  wii: { name: 'Nintendo Wii', badge: 'Nintendo Wii (Wii)', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.15)', icon: 'WII' },
  wiiu: { name: 'Nintendo Wii U', badge: 'Nintendo Wii U (Wii U)', color: '#0284c7', bg: 'rgba(2, 132, 199, 0.15)', icon: 'WIIU' },
  gc: { name: 'Nintendo GameCube', badge: 'Nintendo GameCube (GC)', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.15)', icon: 'GC' },
  '3ds': { name: 'Nintendo 3DS', badge: 'Nintendo 3DS (3DS)', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)', icon: '3DS' },
  nds: { name: 'Nintendo DS', badge: 'Nintendo DS (NDS)', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.15)', icon: 'NDS' },
  GBA: { name: 'Game Boy Advance', badge: 'Game Boy Advance (GBA)', color: '#7c3aed', bg: 'rgba(124, 58, 237, 0.15)', icon: 'GBA' },
  N64: { name: 'Nintendo 64', badge: 'Nintendo 64 (N64)', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.15)', icon: 'N64' },
  SNES: { name: 'Super Nintendo', badge: 'Super Nintendo (SNES)', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.15)', icon: 'SNES' },
  NES: { name: 'Nintendo NES', badge: 'Nintendo NES (NES)', color: '#b91c1c', bg: 'rgba(185, 28, 28, 0.15)', icon: 'NES' },
  MAME: { name: 'MAME Arcade', badge: 'MAME Arcade (MAME)', color: '#d97706', bg: 'rgba(217, 119, 6, 0.15)', icon: 'ARC' },
  'Sega Saturn': { name: 'Sega Saturn', badge: 'Sega Saturn (Saturn)', color: '#2563eb', bg: 'rgba(37, 99, 235, 0.15)', icon: 'SAT' },
  'Sega Mega Drive/Genesis': { name: 'Sega Mega Drive / Genesis', badge: 'Sega Mega Drive (MD)', color: '#0d9488', bg: 'rgba(13, 148, 136, 0.15)', icon: 'MD' },
  pc: { name: 'PC / Windows', badge: 'PC / Windows (PC)', color: '#00a4ef', bg: 'rgba(0, 164, 239, 0.15)', icon: 'PC' },
  windows: { name: 'PC / Windows', badge: 'PC / Windows (PC)', color: '#00a4ef', bg: 'rgba(0, 164, 239, 0.15)', icon: 'PC' },
  recomp: { name: 'Recomp PC Hub', badge: 'Recomp PC Hub (RECOMP)', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.15)', icon: 'RECOMP' }
};

const TOP_PILL_PLATFORMS = ['all', 'pc', 'recomp', 'ns', 'ps4', 'ps2', 'ps1', 'ps3', 'x360', 'ps5', 'psp', 'psv', 'dc', 'wii', 'other'];

// Fontes externas: o launcher nasce 100% limpo e sem recomendações pré-embutidas.
// Toda e qualquer fonte deve ser adicionada manualmente pelo utilizador (URL ou JSON).
const RECOMMENDED_SOURCES = [];
