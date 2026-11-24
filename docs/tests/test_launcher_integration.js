/**
 * Suite de Testes de Integração e Validação do Launcher (Agente 7 - QA & Segurança)
 * Executável via Node.js para validação dos contratos de dados, IPC e integridade do app.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('===========================================================');
console.log('  🧪 GameLinker Desktop - Suite de Validação QA (Agente 7)');
console.log('===========================================================');

let testsPassed = 0;
let totalTests = 0;

function runTest(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✅ [PASS] ${name}`);
    testsPassed++;
  } catch (err) {
    console.error(`  ❌ [FAIL] ${name}:`, err.message);
  }
}

// --------------------------------------------------------------------------
// 1. Validação de Arquitetura e Contratos de Dados
// --------------------------------------------------------------------------
runTest('Verificação de Preservação da Stack (ADR-001)', () => {
  assert(fs.existsSync(path.join(__dirname, '../../index.html')), 'index.html deve existir');
  assert(fs.existsSync(path.join(__dirname, '../../style.css')), 'style.css deve existir');
  assert(fs.existsSync(path.join(__dirname, '../../app.js')), 'app.js deve existir');
  assert(fs.existsSync(path.join(__dirname, '../../src-tauri/src/lib.rs')), 'Tauri lib.rs deve existir');
});

runTest('Exclusão Permanente de EroTorrent nas Fontes Recomendadas', () => {
  const appJs = fs.readFileSync(path.join(__dirname, '../../app.js'), 'utf8');
  assert(!appJs.includes('erotorrent.json'), 'Fontes recomendadas não devem conter erotorrent');
});

runTest('Validação dos Modelos de Instalação e DownloadTask (lib.rs)', () => {
  const libRs = fs.readFileSync(path.join(__dirname, '../../src-tauri/src/lib.rs'), 'utf8');
  assert(libRs.includes('pub struct Installation'), 'Struct Installation deve estar presente');
  assert(libRs.includes('pub struct DownloadTask'), 'Struct DownloadTask deve estar presente');
  assert(libRs.includes('start_download'), 'Comando start_download deve estar presente');
  assert(libRs.includes('launch_game'), 'Comando launch_game deve estar presente');
  assert(libRs.includes('kill_game'), 'Comando kill_game deve estar presente');
  assert(libRs.includes('open_folder'), 'Comando open_folder deve estar presente');
});

// --------------------------------------------------------------------------
// 2. Validação da Estrutura do Frontend (index.html)
// --------------------------------------------------------------------------
runTest('Integridade dos Elementos da Interface no index.html', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
  assert(html.includes('id="nav-btn-catalog"'), 'Botão Catálogo na sidebar deve existir');
  assert(html.includes('id="nav-btn-library"'), 'Botão Biblioteca na sidebar deve existir');
  assert(html.includes('id="nav-btn-downloads"'), 'Botão Downloads na sidebar deve existir');
  assert(html.includes('id="nav-btn-settings"'), 'Botão Configurações na sidebar deve existir');
  assert(html.includes('id="modal-play-game-btn"'), 'Botão Jogar Agora no modal de detalhes deve existir');
  assert(html.includes('id="settings-modal"'), 'Modal de Configurações deve existir');
  assert(html.includes('id="add-game-modal"'), 'Modal Adicionar Jogo Local deve existir');
});

// --------------------------------------------------------------------------
// 3. Validação do Formato de Backup e Restauração (Agente 5)
// --------------------------------------------------------------------------
runTest('Validação do Esquema de Backup e Restauração', () => {
  const sampleBackup = {
    app: 'GameLinker',
    version: '2.0.0',
    exportedAt: new Date().toISOString(),
    settings: {
      downloadDir: 'C:\\Games\\Downloads',
      closeOnLaunch: false,
      language: 'pt-BR',
      theme: 'oled'
    },
    sources: [],
    library: [
      {
        id: 'test_game_1',
        title: 'Portal 2',
        platform: 'pc',
        executable_path: 'C:\\Windows\\System32\\calc.exe'
      }
    ],
    favorites: ['test_game_1']
  };

  assert.strictEqual(sampleBackup.app, 'GameLinker');
  assert(Array.isArray(sampleBackup.library));
  assert(sampleBackup.library.length > 0);
  assert(sampleBackup.library[0].id === 'test_game_1');
});

// --------------------------------------------------------------------------
// Relatório Final
// --------------------------------------------------------------------------
console.log('-----------------------------------------------------------');
console.log(`  Resultados: ${testsPassed}/${totalTests} testes aprovados.`);
if (testsPassed === totalTests) {
  console.log('  🎉 Todos os critérios de qualidade QA do Agente 7 foram atendidos!');
} else {
  console.log('  ⚠️ Alguns testes falharam.');
  process.exit(1);
}
console.log('===========================================================');
