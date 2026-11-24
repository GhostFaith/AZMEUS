const fs = require('fs');
const path = require('path');

const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
if (!token) {
  console.error('No token found');
  process.exit(1);
}

const releaseBody = `## ⚡ AZMEUS v1.0.0-alpha — Primeiro Release Público (Alpha)

Bem-vindo ao primeiro release oficial do **AZMEUS** (Dark Gaming Vault & Desktop Launcher)!

> [!WARNING]
> **Aviso de Versão Alpha**: Este é o primeiro release público de teste antecipado (*Early Access Alpha*). Todas as principais funcionalidades estão operacionais, mas novas atualizações de otimização e refinamento de interface serão disponibilizadas periodicamente. O seu feedback é fundamental!

---

### 🚀 O que está incluído nesta versão:
- **Arquitetura de Catálogo Neutro & Multi-Fonte**: Leitor avançado de feeds JSON adicionados pelo utilizador, com desduplicação canónica inteligente e preservação de Remakes e Remastered como cartões distintos.
- **Motor Duplo de Download In-Launcher**:
  - Download direto HTTP/HTTPS de alta velocidade com sondas automáticas, barra de progresso real e suporte a pausa/retomada.
  - Cliente WebTorrent P2P integrado com verificação rigorosa de integridade (eliminação do bug de falso 100%).
- **Modo Big Picture a 60 FPS**: Interface de consola cinematográfica (10-foot UI) com navegação fluida por D-Pad, anéis de foco ciano neon e suporte completo a comandos Xbox e DualSense.
- **Rastreador Universal de Conquistas**:
  - Varredura e parsing local de saves e estatísticas de jogo em tempo real.
  - Sincronização automática com metadados e ícones oficiais em alta resolução da Steam.
  - Notificações cyber com chime melódico Web Audio API e subida de nível de perfil do jogador.
- **Hub de Recompilações Nacionais de PC**: Integração com projetos de recompilação estática de código aberto (Zelda: Majora's Mask PC Recomp) para jogabilidade nativa a 60/120 FPS e suporte a telas ultrawide (requer ROM do próprio utilizador).
- **Metadados Visuais SteamGridDB & HowLongToBeat**: Carregamento assíncrono de banners heróicos, logótipos oficiais, capas 92:43 e tempos de conclusão de jogos.
- **Privacidade Absoluta & Safe Harbor**: 100% local, construído em Rust & Tauri v2 com zero telemetria e modelo de cliente neutro.

---

### 📦 Instalação & Execução
1. Baixe o executável **\`AZMEUS.exe\`** abaixo.
2. Execute diretamente no Windows 11 ou Windows 10 (64-bit).
3. Se necessário, certifique-se de que o Microsoft Edge WebView2 Runtime está ativo no sistema.`;

async function updateReleaseAZMEUS() {
  console.log('1. Updating release on Ghost-Faith/AZMEUS...');
  const res = await fetch('https://api.github.com/repos/Ghost-Faith/AZMEUS/releases/456247693', {
    method: 'PATCH',
    headers: {
      'Authorization': 'token ' + token,
      'User-Agent': 'AZMEUS-Release-Sync',
      'Accept': 'application/vnd.github+json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ body: releaseBody })
  });
  if (res.ok) {
    console.log('Successfully updated release on Ghost-Faith/AZMEUS!');
  } else {
    console.error('Failed to update AZMEUS release:', res.status, await res.text());
  }
}

async function createReleaseAZMEUSWebsite() {
  console.log('2. Checking release on Ghost-Faith/AZMEUS-website...');
  const repo = 'Ghost-Faith/AZMEUS-website';
  const tag = 'v1.0.0-alpha';
  
  const listRes = await fetch(`https://api.github.com/repos/${repo}/releases`, {
    headers: { 'Authorization': 'token ' + token, 'User-Agent': 'AZMEUS-Release-Sync', 'Accept': 'application/vnd.github+json' }
  });
  const releases = await listRes.json();
  let release = Array.isArray(releases) ? releases.find(r => r.tag_name === tag) : null;
  
  if (!release) {
    console.log('Creating release ' + tag + ' on ' + repo + '...');
    const createRes = await fetch(`https://api.github.com/repos/${repo}/releases`, {
      method: 'POST',
      headers: {
        'Authorization': 'token ' + token,
        'User-Agent': 'AZMEUS-Release-Sync',
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        tag_name: tag,
        target_commitish: 'main',
        name: 'AZMEUS v1.0.0-alpha — Dark Gaming Vault (Alpha Preview)',
        body: releaseBody,
        draft: false,
        prerelease: true
      })
    });
    if (!createRes.ok) {
      console.error('Failed to create release on ' + repo + ':', createRes.status, await createRes.text());
      return;
    }
    release = await createRes.json();
    console.log('Release created successfully! ID:', release.id);
  } else {
    console.log('Release already exists on ' + repo + '. ID:', release.id);
  }
  
  // Upload asset if not already uploaded
  const existingAsset = release.assets && release.assets.find(a => a.name === 'AZMEUS.exe');
  if (existingAsset) {
    console.log('Asset AZMEUS.exe already exists on release ' + release.id);
    return;
  }
  
  console.log('Uploading AZMEUS.exe to ' + repo + ' release...');
  const exePath = path.join(__dirname, '..', 'AZMEUS.exe');
  const fileBytes = fs.readFileSync(exePath);
  console.log('File size to upload:', (fileBytes.length / (1024*1024)).toFixed(2) + ' MB');
  
  const uploadUrl = `https://uploads.github.com/repos/${repo}/releases/${release.id}/assets?name=AZMEUS.exe`;
  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Authorization': 'token ' + token,
      'User-Agent': 'AZMEUS-Release-Sync',
      'Content-Type': 'application/vnd.microsoft.portable-executable',
      'Content-Length': String(fileBytes.length)
    },
    body: fileBytes
  });
  
  if (uploadRes.ok) {
    const assetData = await uploadRes.json();
    console.log('Successfully uploaded AZMEUS.exe to ' + repo + '! Download URL:', assetData.browser_download_url);
  } else {
    console.error('Failed to upload asset:', uploadRes.status, await uploadRes.text());
  }
}

async function run() {
  await updateReleaseAZMEUS();
  await createReleaseAZMEUSWebsite();
}

run().catch(console.error);
