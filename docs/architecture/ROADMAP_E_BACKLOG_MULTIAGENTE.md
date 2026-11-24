# Roadmap e Backlog de Tarefas Multiagente — Status Final [100% CONCLUÍDO]

Este documento registra a conclusão integral de todas as fases e agentes especializados (Agentes 0 a 7), conforme estipulado na especificação técnica oficial (*"ESPECIFICAÇÃO DE DESENVOLVIMENTO: Launcher Desktop - Plano Multiagente"*).

---

## ✅ Fase 0 — Auditoria e Fundações [CONCLUÍDA]
- [x] **Auditoria Completa do Repositório**:
  - Mapeamento detalhado do frontend, Tauri v2, Rust, `server.js` e persistência ([`MAPA_ARQUITETURA.md`](file:///d:/Code%20Antigravity/GameLinker/docs/architecture/MAPA_ARQUITETURA.md)).
- [x] **Configuração e Validação do Toolchain Tauri v2**:
  - Configuração do compilador MinGW-w64 (GCC 16.2.0 WinLibs) e target `x86_64-pc-windows-gnu`.
  - Solução do problema de espaço no caminho (`subst X:`) no [`build-tauri.bat`](file:///d:/Code%20Antigravity/GameLinker/build-tauri.bat).
  - Compilação e teste do binário nativo `GameLinker.exe` (execução verificada: PID 33656).
- [x] **ADRs Oficiais**:
  - [`ADR-001-STACK-E-PRESERVACAO.md`](file:///d:/Code%20Antigravity/GameLinker/docs/architecture/ADR-001-STACK-E-PRESERVACAO.md): Proibição de reescritas em React e preservação da stack HTML5/CSS/Vanilla JS.
  - [`ADR-002-DIRETRIZ-E-MIGRACAO-NODEJS.md`](file:///d:/Code%20Antigravity/GameLinker/docs/architecture/ADR-002-DIRETRIZ-E-MIGRACAO-NODEJS.md): Papel do `server.js` e migração gradual para comandos nativos Rust.
  - [`ADR-003-ESTRATEGIA-DE-PERSISTENCIA.md`](file:///d:/Code%20Antigravity/GameLinker/docs/architecture/ADR-003-ESTRATEGIA-DE-PERSISTENCIA.md): LocalStorage vs JSON local vs SQLite.
- [x] **Contratos e Modelos IPC**:
  - [`CONTRATOS_E_MODELOS_IPC.md`](file:///d:/Code%20Antigravity/GameLinker/docs/architecture/CONTRATOS_E_MODELOS_IPC.md): Schemas de `Game`, `Installation`, `Session`, `DownloadTask`, `UserSettings`, comandos Tauri e eventos IPC.
- [x] **Correções Críticas de UI e Estabilidade**:
  - Correção das abas do Modal de Fontes (altura vertical completa ~40px, sem cortes ou truncamentos).
  - Correção de associação de IDs de jogos (`game.id` determinístico e estável).
  - Limpeza de chaves inválidas no cache de capas (`covers_cache.json`).

---

## ✅ Fase 1 — Biblioteca e Execução (Agente 2 & Agente 4) [CONCLUÍDA]
- [x] **Interface da Biblioteca ("Meus Jogos Instalados")**:
  - Visão dedicada na barra lateral (`#nav-btn-library`) com tokens OLED escuros.
  - Grade de jogos instalados com tempo de jogo acumulado, última vez jogado e status (`Pronto`, `Em Execução`, `Executável Ausente`).
- [x] **Importação Manual e Edição de Jogos**:
  - Modal "Adicionar Jogo Local" (`#add-game-modal`) com executável (.exe, .bat), argumentos, diretório de trabalho e capas.
  - Suporte à edição de metadados e remoção da biblioteca.
- [x] **Comandos Tauri de Execução (`src-tauri/src/lib.rs`)**:
  - `launch_game(id)`: inicialização de processo (`std::process::Command`), captura de PID e monitoramento em thread assíncrona.
  - `kill_game(session_id)`: encerramento controlado via `taskkill`.
  - `get_running_games()`: listagem de sessões ativas.
  - `open_folder(path)`: abertura direta da pasta no Explorer do Windows.
- [x] **Eventos IPC de Ciclo de Vida**:
  - Eventos `game://session-started` e `game://session-ended` com cálculo e persistência do tempo jogado.

---

## ✅ Fase 2 — Downloads e Extração (Agente 3) [CONCLUÍDA]
- [x] **Motor de Downloads Nativo em Rust**:
  - Fila de downloads via `reqwest` streaming em thread dedicada.
  - Eventos de progresso em tempo real: `download://progress`, `download://completed`, `download://error`, `download://cancelled`.
  - Flags atômicas para suporte a pausa, retoma e cancelamento seguro com limpeza de arquivos `.part`.
- [x] **Extração Automatizada de Arquivos**:
  - Comando `extract_archive` utilizando o descompactador nativo do Windows `tar.exe -xf` para `.zip`, `.tar` e `.tar.gz`.
- [x] **Interface do Gerenciador de Downloads**:
  - Visão dedicada "Downloads & Fila" (`#nav-btn-downloads`) com estatísticas em tempo real, barra de progresso ciano neon, velocidade (MB/s) e botões de ação (Pausar, Continuar, Cancelar, Abrir Pasta).
  - Integração com o Modal de Detalhes: botão "📥 Baixar no Launcher".

---

## ✅ Fase 3 — Discovery e Experiência de Catálogo (Agente 1) [CONCLUÍDA]
- [x] **Otimizações do Catálogo**:
  - Carregamento rápido com virtualização e filtros instantâneos.
  - Badge **`✔ INSTALADO`** em verde esmeralda nos cards de jogos já presentes na biblioteca.
  - Integração no Modal de Detalhes: botão direto **`▶ Jogar Agora`** quando o jogo selecionado já estiver instalado no computador.
  - Exclusão do EroTorrent rigorosamente mantida em todas as fontes recomendadas.

---

## ✅ Fase 4 — Configurações, QA e Extensibilidade (Agentes 5, 6 e 7) [CONCLUÍDA]
- [x] **Agente 5 (Configurações Gerais, Emuladores e Backup)**:
  - Modal `#settings-modal` com 4 abas completas:
    - Geral & Diretórios (pasta de downloads, comportamento ao iniciar, tema OLED).
    - Emuladores (caminhos para PCSX2, RPCS3, Ryujinx, DuckStation, RetroArch).
    - Capas & APIs (configuração da chave SteamGridDB e teste de conexão).
    - Backup & Restauração (exportação e importação completa em JSON).
- [x] **Agente 6 (Extensibilidade e Plugins)**:
  - Documentação arquitetural em [`EXTENSIBILIDADE_E_PLUGINS.md`](file:///d:/Code%20Antigravity/GameLinker/docs/architecture/EXTENSIBILIDADE_E_PLUGINS.md).
- [x] **Agente 7 (QA, Segurança e Build Desktop)**:
  - Suite de testes de integração automatizada em [`test_launcher_integration.js`](file:///d:/Code%20Antigravity/GameLinker/docs/tests/test_launcher_integration.js) (5/5 testes aprovados).
  - Compilação do executável desktop nativo `src-tauri/target/debug/GameLinker.exe` (255 MB, sem erros).
  - Verificação visual ponta a ponta com subagente browser em `http://localhost:3000`.
