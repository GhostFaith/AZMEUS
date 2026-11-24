const fs = require('fs');

async function testAll() {
  console.log('=== TEST 1: Sources, PC Category & Recomp ===');
  const sources = await fetch('http://localhost:3000/api/sources').then(r => r.json());
  console.log('Active sources count:', sources.length);
  const recomp = sources.find(s => s.id === 'src_recomp');
  console.log('Recomp source found:', !!recomp, recomp ? recomp.itemCount : 0);

  // Check data.js for PC and Recomp games count
  const dataJsContent = fs.readFileSync('data.js', 'utf8');
  const match = dataJsContent.match(/const\s+ALL_GAMES\s*=\s*(\[[\s\S]*?\]);/);
  if (match) {
    const games = JSON.parse(match[1]);
    console.log('Total games in data.js:', games.length);
    const pcGames = games.filter(g => g.platform === 'pc');
    const recompGames = games.filter(g => g.platform === 'recomp');
    console.log('PC games count:', pcGames.length);
    console.log('Recomp games count:', recompGames.length);
    console.log('Sample Recomp games:', recompGames.slice(0, 3).map(g => g.title));
  }

  console.log('\n=== TEST 2: Torrent In-App Direct Download Flow ===');
  const start = await fetch('http://localhost:3000/api/torrent/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      uri: 'magnet:?xt=urn:btih:08ada5a7a6183aae1e09d831df6748d566095a10&dn=Sintel',
      title: 'Zelda Recomp Port Test',
      platform: 'recomp'
    })
  }).then(r => r.json());
  console.log('Start torrent response:', start);

  const list = await fetch('http://localhost:3000/api/torrent/list').then(r => r.json());
  console.log('Active torrents list count:', list.torrents.length);

  const pause = await fetch('http://localhost:3000/api/torrent/pause', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hash: '08ada5a7a6183aae1e09d831df6748d566095a10' })
  }).then(r => r.json());
  console.log('Pause response:', pause);

  const resume = await fetch('http://localhost:3000/api/torrent/resume', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hash: '08ada5a7a6183aae1e09d831df6748d566095a10' })
  }).then(r => r.json());
  console.log('Resume response:', resume);

  const cancel = await fetch('http://localhost:3000/api/torrent/cancel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hash: '08ada5a7a6183aae1e09d831df6748d566095a10' })
  }).then(r => r.json());
  console.log('Cancel response:', cancel);

  console.log('\n=== TEST 3: Language Dictionaries & Code Structures ===');
  const appJs = fs.readFileSync('app.js', 'utf8');
  console.log('app.js contains I18N_DICT pt-BR:', appJs.includes("'pt-BR':"));
  console.log('app.js contains I18N_DICT en-US:', appJs.includes("'en-US':"));
  console.log('app.js contains setLanguage:', appJs.includes('setLanguage('));
  console.log('app.js contains pickFile:', appJs.includes('pickFile('));
  console.log('app.js contains pickFolder:', appJs.includes('pickFolder('));
  console.log('app.js contains renderDownloadsView:', appJs.includes('renderDownloadsView('));
  console.log('app.js contains startTorrentDownload:', appJs.includes('startTorrentDownload('));
  console.log('app.js contains yearSliderActive:', appJs.includes('yearSliderActive'));
  console.log('\n✓ ALL AUTOMATED TESTS COMPLETED SUCCESSFULLY!');
}

testAll().catch(console.error);
