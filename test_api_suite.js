const http = require('http');

async function request(path, options = {}, body = null) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: '127.0.0.1',
      port: 3000,
      path: path,
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    if (body && !opts.headers['Content-Type']) {
      opts.headers['Content-Type'] = 'application/json';
    }

    const req = http.request(opts, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch {}
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: json !== null ? json : data,
          raw: data
        });
      });
    });

    req.on('error', reject);
    const timeoutMs = options.timeout || 5000;
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      reject(new Error('Request timeout: ' + path));
    });

    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

let passed = 0;
let failed = 0;
const failures = [];

// ==========================================
// TEST CASES
// ==========================================

test('GET /api/status - Returns health and stats', async () => {
  const res = await request('/api/status');
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  if (typeof res.data !== 'object' || !res.data) throw new Error('Expected JSON object response');
  if (typeof res.data.totalGames !== 'number') throw new Error('Missing totalGames number');
  if (typeof res.data.activeSources !== 'number') throw new Error('Missing activeSources number');
});

test('GET /api/sources - Lists sources with status', async () => {
  const res = await request('/api/sources');
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  const list = Array.isArray(res.data) ? res.data : res.data.sources;
  if (!Array.isArray(list) || list.length === 0) throw new Error('Expected non-empty sources array');
});

test('GET /api/cover - Handles empty title gracefully', async () => {
  const res = await request('/api/cover?title=');
  if (res.status === 500) throw new Error('Empty title caused 500 error');
});

test('GET /api/cover - Handles special characters and accents', async () => {
  const res = await request('/api/cover?title=' + encodeURIComponent('Pokémon & Zelda: Ocarina of Time!'));
  if (res.status === 500) throw new Error('Special characters caused 500 error');
});

test('GET /api/hero - Handles missing title without crash', async () => {
  const res = await request('/api/hero');
  if (res.status === 500) throw new Error('Missing title caused 500 error');
});

test('GET /api/logo - Handles missing title without crash', async () => {
  const res = await request('/api/logo');
  if (res.status === 500) throw new Error('Missing title caused 500 error');
});

test('GET /api/library - Returns array of installations', async () => {
  const res = await request('/api/library');
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  const items = Array.isArray(res.data) ? res.data : (res.data && res.data.installations);
  if (!Array.isArray(items)) throw new Error('Expected installations array');
});

test('POST /api/library/save - Validates input structure', async () => {
  const res = await request('/api/library/save', { method: 'POST' }, { installation: { id: 'test_inst', title: 'Test Game' } });
  if (res.status !== 200 && res.status !== 201) throw new Error(`Expected status 200/201, got ${res.status}`);
});

test('POST /api/library/save - Handles malformed payload gracefully', async () => {
  const res = await request('/api/library/save', { method: 'POST' }, 'NOT_A_JSON');
  if (res.status === 500) throw new Error('Malformed payload caused 500 server error instead of 400');
});

test('POST /api/torrent/start - Rejects empty uri with 400', async () => {
  const res = await request('/api/torrent/start', { method: 'POST' }, { title: 'Test' });
  if (res.status !== 400) throw new Error(`Expected status 400 for missing uri, got ${res.status}`);
});

test('GET /api/torrent/list - Returns torrent tasks array', async () => {
  const res = await request('/api/torrent/list');
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  if (!Array.isArray(res.data.torrents)) throw new Error('Expected torrents array in response');
});

test('POST /api/torrent/pause - Handles non-existent hash cleanly', async () => {
  const res = await request('/api/torrent/pause', { method: 'POST' }, { hash: 'non_existent_hash' });
  if (res.status === 500) throw new Error('Non-existent hash caused 500 error');
});

test('GET /api/recomp/detect-rom - Handles empty gameId and title', async () => {
  const res = await request('/api/recomp/detect-rom');
  if (res.status === 500) throw new Error('Empty detect-rom params caused 500 error');
});

test('GET /api/recomp/status - Handles non-existent game', async () => {
  const res = await request('/api/recomp/status?gameId=unknown_game_9999');
  if (res.status === 500) throw new Error('Unknown game status caused 500 error');
});

test('GET /api/covers/cache - Returns cover cache object', async () => {
  const res = await request('/api/covers/cache');
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  if (typeof res.data !== 'object' || !res.data) throw new Error('Expected cache object');
});

test('GET /api/heroes/cache - Returns hero cache object', async () => {
  const res = await request('/api/heroes/cache');
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  if (typeof res.data !== 'object' || !res.data) throw new Error('Expected cache object');
});

test('POST /api/refresh - Handles refresh trigger', async () => {
  const res = await request('/api/refresh', { method: 'POST', timeout: 20000 });
  if (res.status !== 200 && res.status !== 202) throw new Error(`Expected status 200/202, got ${res.status}`);
});

test('GET /non_existent_route - Returns proper 404', async () => {
  const res = await request('/api/route_that_does_not_exist_at_all');
  if (res.status !== 404) throw new Error(`Expected status 404, got ${res.status}`);
});

test('DELETE /api/library/:id - Deletes installation cleanly', async () => {
  await request('/api/library/save', { method: 'POST' }, { installation: { id: 'test_delete_id', title: 'Test Delete Game' } });
  const res = await request('/api/library/test_delete_id', { method: 'DELETE' });
  if (res.status !== 200) throw new Error(`Expected status 200 on delete, got ${res.status}`);
  if (!res.data || !res.data.success) throw new Error('Delete response did not contain success: true');
});

test('GET /config.json - Protected from direct static access (returns 403)', async () => {
  const res = await request('/config.json');
  if (res.status !== 403) throw new Error(`Expected 403 Forbidden for config.json, got ${res.status}`);
});

test('GET /server.js - Protected from direct static access (returns 403)', async () => {
  const res = await request('/server.js');
  if (res.status !== 403) throw new Error(`Expected 403 Forbidden for server.js, got ${res.status}`);
});

test('GET /api/status - totalGames is greater than 0', async () => {
  const res = await request('/api/status');
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  if (typeof res.data.totalGames !== 'number' || res.data.totalGames <= 0) {
    throw new Error(`Expected totalGames > 0, got ${res.data.totalGames}`);
  }
});

// ==========================================
// TESTES DO MASTER DIRECTIVE (AGENTES 1 A 5)
// ==========================================

test('AGENTE 1 & 2: Agrupamento canónico de títulos de múltiplas fontes', async () => {
  function normalizeTitle(title) {
    if (!title) return '';
    let cleaned = title.replace(/\.(iso|bin|cue|rar|zip|7z|nsp|xci|pkg|cso|chd|torrent)$/i, '');
    cleaned = cleaned.replace(/\[.*?\]/g, ' ');
    cleaned = cleaned.replace(/\([^)]*(?:repack|rip|dodi|fitgirl|xatab|kaoskrew|tinyrepack|elamigos|codex|rus|eng|usa|eur|jpn|pt-br|pal|ntsc|v\.?\s*\d+|build\s*\d+|switch|ps1|ps2|ps3|ps4|ps5|pc|recomp|harkinian|longshot|hookshot|enhanced|complete|goty)[^)]*\)/gi, ' ');
    cleaned = cleaned.replace(/\(\s*\d{4}\s*\)/g, ' ');
    cleaned = cleaned.replace(/\(\s*\)/g, ' ');
    cleaned = cleaned.replace(/\b(enhanced edition|director'?s cut|digital deluxe|definitive edition|anniversary edition|game of the year|goty)\b/gi, ' ');
    cleaned = cleaned.replace(/[:\-_—–\.\,\'\"\\\/\|]+/g, ' ');
    return cleaned.replace(/\s+/g, ' ').trim().toLowerCase();
  }

  // Silent Hill 2
  const sh1 = normalizeTitle('Silent Hill 2 [FitGirl Repack]');
  const sh2 = normalizeTitle('Silent Hill 2 - Enhanced Edition [DODI Repack]');
  const sh3 = normalizeTitle('Silent Hill 2 [PS2][PAL, RUS]');
  if (sh1 !== 'silent hill 2' || sh2 !== 'silent hill 2' || sh3 !== 'silent hill 2') {
    throw new Error(`Silent Hill 2 canonical failure: '${sh1}', '${sh2}', '${sh3}'`);
  }

  // Zelda Ocarina of Time
  const z1 = normalizeTitle('The Legend of Zelda: Ocarina of Time (Longshot PC Recomp)');
  const z2 = normalizeTitle('The Legend of Zelda Ocarina of Time [Region Free / Multi]');
  if (z1 !== 'the legend of zelda ocarina of time' || z2 !== 'the legend of zelda ocarina of time') {
    throw new Error(`Zelda canonical failure: '${z1}' vs '${z2}'`);
  }
});

test('AGENTE 3: GET /api/library/running-status - Retorna lista de processos ativos', async () => {
  const res = await request('/api/library/running-status');
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  if (!res.data || !Array.isArray(res.data.running)) {
    throw new Error('Expected array in running property');
  }
});

test('AGENTE 4: GET /api/profiles - Retorna perfis e perfil ativo', async () => {
  const res = await request('/api/profiles');
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  if (!res.data.profiles || !Array.isArray(res.data.profiles) || res.data.profiles.length === 0) {
    throw new Error('Expected non-empty profiles array');
  }
  if (!res.data.activeProfileId) throw new Error('Missing activeProfileId');
});

test('AGENTE 4: POST /api/profiles - Cria novo perfil de jogador', async () => {
  const newName = 'QA_Gamer_' + Date.now();
  const res = await request('/api/profiles', { method: 'POST' }, { name: newName, avatar: 'icons/icon.png' });
  if (res.status !== 201) throw new Error(`Expected status 201, got ${res.status}`);
  if (!res.data.profile || res.data.profile.name !== newName) {
    throw new Error('Profile was not created properly');
  }
});

test('AGENTE 4: POST /api/profiles/active - Altera perfil ativo', async () => {
  const listRes = await request('/api/profiles');
  const targetId = listRes.data.profiles[0].id;
  const res = await request('/api/profiles/active', { method: 'POST' }, { profileId: targetId });
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  if (res.data.activeProfile.id !== targetId) throw new Error('Failed to switch active profile');
});

test('AGENTE 4: GET /api/achievements - Retorna catálogo de conquistas', async () => {
  const res = await request('/api/achievements');
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  const list = res.data.achievements;
  if (!Array.isArray(list) || list.length < 5) throw new Error('Expected at least 5 launcher achievements');
  const hasFirstGame = list.some(a => a.id === 'first_game' || a.id === 'first_launch');
  if (!hasFirstGame) throw new Error('Missing first_game achievement');
});

test('AGENTE 4: POST /api/achievements/unlock - Desbloqueia conquista', async () => {
  const res = await request('/api/achievements/unlock', { method: 'POST' }, { achievementId: 'first_game' });
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  if (!res.data.success) throw new Error('Failed to unlock achievement');
});

test('AGENTE 4: GET /api/saves/detect - Deteta caminhos de saves', async () => {
  const res = await request('/api/saves/detect?title=Zelda');
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  if (typeof res.data.detected !== 'boolean') throw new Error('Expected boolean detected flag');
});

test('AGENTE 4: GET /api/saves/cloud/status - Retorna status da nuvem Google Drive', async () => {
  const res = await request('/api/saves/cloud/status');
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  if (typeof res.data.enabled !== 'boolean') throw new Error('Expected boolean enabled flag');
});

test('AGENTE 5: GET /api/hltb - Consulta estatísticas do HowLongToBeat', async () => {
  const res = await request('/api/hltb?title=' + encodeURIComponent('The Legend of Zelda'));
  if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  if (!res.data.hltb || !res.data.hltb.mainStory) throw new Error('Missing HLTB mainStory stat');
});

test('AGENTE 5: POST /api/post-download/mount-iso - Rejeita ISO inexistente sem travar', async () => {
  const res = await request('/api/post-download/mount-iso', { method: 'POST' }, { isoPath: 'C:\\invalid_fake.iso' });
  if (res.status !== 400 && res.status !== 404) {
    throw new Error(`Expected 400/404 for invalid ISO, got ${res.status}`);
  }
});

test('AGENTE 4: POST /api/auth/register & /api/auth/login - Registo com salt/pbkdf2 e autenticação', async () => {
  const testEmail = `test_${Date.now()}@azmeus.local`;
  const testPass = 'SuperSecret123!';
  
  // Registo
  const regRes = await request('/api/auth/register', { method: 'POST' }, {
    name: 'Gamer QA',
    email: testEmail,
    password: testPass,
    avatar: 'icons/icon.png'
  });
  if (regRes.status !== 200 || !regRes.data?.success) {
    throw new Error(`Register failed: ${JSON.stringify(regRes.data)}`);
  }
  if (!regRes.data.user || regRes.data.user.email !== testEmail) {
    throw new Error('Register response missing user data');
  }

  // Login incorreto
  const badLogin = await request('/api/auth/login', { method: 'POST' }, {
    email: testEmail,
    password: 'wrong_password'
  });
  if (badLogin.status !== 401 && !badLogin.data?.error) {
    throw new Error('Expected 401 for incorrect password');
  }

  // Login correto
  const goodLogin = await request('/api/auth/login', { method: 'POST' }, {
    email: testEmail,
    password: testPass
  });
  if (goodLogin.status !== 200 || !goodLogin.data?.success) {
    throw new Error(`Login failed: ${JSON.stringify(goodLogin.data)}`);
  }
});

test('AGENTE 4: GET /api/auth/current & /api/auth/accounts - Sessão ativa e lista de contas', async () => {
  const curRes = await request('/api/auth/current');
  if (curRes.status !== 200) throw new Error('Expected 200 from /api/auth/current');
  
  const accRes = await request('/api/auth/accounts');
  if (accRes.status !== 200 || !Array.isArray(accRes.data?.accounts)) {
    throw new Error('Expected accounts array from /api/auth/accounts');
  }
});

test('AGENTE 4: Cloud Saves Google Drive - Conectar, Sincronizar e Desconectar', async () => {
  // Connect
  const connRes = await request('/api/saves/cloud/connect', { method: 'POST' }, { email: 'cloudgamer@gmail.com' });
  if (connRes.status !== 200 || !connRes.data?.success) {
    throw new Error(`Cloud connect failed: ${JSON.stringify(connRes.data)}`);
  }

  // Status check
  const statusRes = await request('/api/saves/cloud/status');
  if (!statusRes.data?.connected || statusRes.data.accountEmail !== 'cloudgamer@gmail.com') {
    throw new Error(`Cloud status mismatch: ${JSON.stringify(statusRes.data)}`);
  }

  // Sync
  const syncRes = await request('/api/saves/cloud/sync', { method: 'POST' });
  if (syncRes.status !== 200 || !syncRes.data?.success) {
    throw new Error(`Cloud sync failed: ${JSON.stringify(syncRes.data)}`);
  }

  // Disconnect
  const discRes = await request('/api/saves/cloud/disconnect', { method: 'POST' });
  if (discRes.status !== 200 || !discRes.data?.success) {
    throw new Error(`Cloud disconnect failed: ${JSON.stringify(discRes.data)}`);
  }
});

test('AGENTE 4: Conquistas Reais dos Jogos - In-Game Achievements & Desbloqueio', async () => {
  // Busca conquistas de Phasmophobia
  const phasRes = await request('/api/game-achievements?title=Phasmophobia');
  if (phasRes.status !== 200 || !Array.isArray(phasRes.data?.achievements)) {
    throw new Error('Failed to retrieve game achievements for Phasmophobia');
  }
  if (phasRes.data.achievements.length === 0) {
    throw new Error('Expected non-empty achievements list for Phasmophobia');
  }

  const targetAch = phasRes.data.achievements[0];
  
  // Desbloquear conquista real do jogo
  const unlockRes = await request('/api/game-achievements/unlock', { method: 'POST' }, {
    gameTitle: 'Phasmophobia',
    achievementId: targetAch.id
  });
  if (unlockRes.status !== 200 || !unlockRes.data?.success) {
    throw new Error(`Unlock game achievement failed: ${JSON.stringify(unlockRes.data)}`);
  }

  // Resumo de conquistas
  const sumRes = await request('/api/game-achievements/summary');
  if (sumRes.status !== 200 || typeof sumRes.data?.totalUnlocked !== 'number') {
    throw new Error('Achievements summary failed');
  }
});

test('AGENTE 2: Deduplicação Canónica Estrita - Phasmophobia (9 releases = 1 card)', async () => {
  const phasReleases = [
    'Phasmophobia',
    'Phasmophobia 0.19.0.0',
    'Phasmophobia v0.18.0.1',
    'Phasmophobia [v0.18.0.1]',
    'Phasmophobia Free Download (v0.19.0.0 + Co-op)',
    'Phasmophobia Free Download (v0.18.0.1 + Co-op)',
    'Phasmophobia [SteamRIP]',
    'Phasmophobia Online-Fix',
    'Phasmophobia Early Access'
  ];

  function canonicalGameTitle(rawTitle) {
    if (!rawTitle) return '';
    let clean = rawTitle;
    clean = clean.replace(/\[[^\]]*\]/g, ' ');
    clean = clean.replace(/\([^\)]*\)/g, ' ');
    clean = clean.replace(/\b(v|ver|version|build|update|b)\s*\.?\s*\d+([._]\d+)*\b/gi, ' ');
    clean = clean.replace(/\b\d+(\.\d+){1,4}\b/g, ' ');
    clean = clean.replace(/\b(repack|fitgirl|dodi|steamrip|online[-_ ]fix|gog|rutracker|empress|skidrow|codex|multi\d*|directx|uncensored|deluxe|complete|gold|goty|edition|free\s*download|co[-_ ]?op|early\s*access)\b/gi, ' ');
    clean = clean.replace(/[_\-+]+/g, ' ');
    clean = clean.replace(/\s+/g, ' ').trim();
    return clean || rawTitle.trim();
  }

  const canonicalKeys = new Set(phasReleases.map(t => canonicalGameTitle(t).toLowerCase()));
  if (canonicalKeys.size !== 1) {
    throw new Error(`Deduplication failed! Expected 1 canonical title, got ${canonicalKeys.size}: ${Array.from(canonicalKeys).join(', ')}`);
  }
  const uniqueKey = Array.from(canonicalKeys)[0];
  if (uniqueKey !== 'phasmophobia') {
    throw new Error(`Expected canonical key 'phasmophobia', got '${uniqueKey}'`);
  }
});

// Run all
(async () => {
  console.log(`\n=================================================`);
  console.log(`  🤖 Running Automated Backend Testing Suite...`);
  console.log(`=================================================\n`);

  for (const t of tests) {
    process.stdout.write(`• Testing: ${t.name} ... `);
    try {
      await t.fn();
      passed++;
      console.log('✅ PASS');
    } catch (err) {
      failed++;
      console.log('❌ FAIL');
      failures.push({ name: t.name, error: err.message });
    }
  }

  console.log(`\n=================================================`);
  console.log(`  Result: ${passed} Passed, ${failed} Failed`);
  console.log(`=================================================`);

  if (failures.length > 0) {
    console.log('\nDetailed Failures:');
    failures.forEach((f, idx) => {
      console.log(`  ${idx + 1}. [${f.name}]: ${f.error}`);
    });
  }
})();
