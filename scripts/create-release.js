/**
 * Script to create the 1st Release on GitHub (v1.0.0-alpha) and upload AZMEUS.exe asset
 */

const fs = require('fs');
const path = require('path');

async function main() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token) {
    console.error('ERROR: No GITHUB_TOKEN or GH_TOKEN found in environment.');
    process.exit(1);
  }

  const repo = 'Ghost-Faith/AZMEUS';
  const tag = 'v1.0.0-alpha';

  // 1. Verify executable exists
  let exePath = path.join(__dirname, '..', 'website', 'AZMEUS-v1.0.0-alpha.exe');
  if (!fs.existsSync(exePath)) {
    exePath = path.join(__dirname, '..', 'src-tauri', 'target', 'release', 'AZMEUS.exe');
  }
  if (!fs.existsSync(exePath)) {
    console.error('ERROR: Executable not found at:', exePath);
    process.exit(1);
  }

  const fileStats = fs.statSync(exePath);
  console.log(`Executable found: ${exePath} (${(fileStats.size / (1024 * 1024)).toFixed(2)} MB)`);

  const releasePayload = {
    tag_name: tag,
    target_commitish: 'main',
    name: 'AZMEUS v1.0.0-alpha — Dark Gaming Vault (Alpha Preview)',
    body: `## ⚡ AZMEUS v1.0.0-alpha — Primeiro Release Público (Alpha)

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
3. Se necessário, certifique-se de que o Microsoft Edge WebView2 Runtime está ativo no sistema.
`,
    draft: false,
    prerelease: true
  };

  console.log(`Checking if release ${tag} already exists...`);
  const listRes = await fetch(`https://api.github.com/repos/${repo}/releases`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'AZMEUS-Release-Bot'
    }
  });

  const releases = await listRes.json();
  let release = Array.isArray(releases) ? releases.find(r => r.tag_name === tag) : null;

  if (!release) {
    console.log(`Creating release ${tag}...`);
    const createRes = await fetch(`https://api.github.com/repos/${repo}/releases`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'AZMEUS-Release-Bot'
      },
      body: JSON.stringify(releasePayload)
    });

    if (!createRes.ok) {
      const errText = await createRes.text();
      console.error(`Failed to create release (status ${createRes.status}):`, errText);
      process.exit(1);
    }
    release = await createRes.json();
    console.log(`Release created successfully! ID: ${release.id}, URL: ${release.html_url}`);
  } else {
    console.log(`Release ${tag} already exists (ID: ${release.id}).`);
  }

  // Check if asset already uploaded
  const existingAsset = release.assets && release.assets.find(a => a.name === 'AZMEUS.exe');
  if (existingAsset) {
    console.log(`Asset AZMEUS.exe already uploaded! Download URL: ${existingAsset.browser_download_url}`);
    return;
  }

  // Upload asset
  const uploadUrl = release.upload_url.replace('{?name,label}', '?name=AZMEUS.exe');
  console.log(`Uploading AZMEUS.exe to ${uploadUrl}...`);

  const fileBuffer = fs.readFileSync(exePath);

  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/vnd.microsoft.portable-executable',
      'Content-Length': fileBuffer.length.toString(),
      'User-Agent': 'AZMEUS-Release-Bot'
    },
    body: fileBuffer
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    console.error(`Failed to upload asset (status ${uploadRes.status}):`, errText);
    process.exit(1);
  }

  const asset = await uploadRes.json();
  console.log(`Asset uploaded successfully! Download URL: ${asset.browser_download_url}`);
}

main().catch(err => {
  console.error('Unhandled error:', err);
  process.exit(1);
});
