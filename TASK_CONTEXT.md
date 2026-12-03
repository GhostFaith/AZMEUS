# AZMEUS — Task & Session Continuity Context (TASK_CONTEXT.md)

*Last Updated: 2026-12-03*

---

## 1. Current Project State
- **Status**: Production-ready, optimized (RAM, startup, rendering & HTTP gzip), compiled (`AZMEUS.exe`), backed up at `d:\Code Antigravity\AZMEUS - design antigo` (pre-v2 design) and `d:\Code Antigravity\AZMEUS_Backup_2026-11-26`, and verified with headless Edge CDP suite across all views (`01`..`09`).
- **Design System**: **AZMEUS Minimalist v2** (from Penpot `AZMEUS Design`) is now the principal/default theme (`azmeus-v2`), with **AZMEUS First design** (`first-design`) and its variants (`obsidian`, `neon-violet`) preserved in Settings. Zero emojis across the entire UI (`index.html`, `js/`, `styles/`) — replaced by Lucide-style SVG icons (`window.azIcon(...)` in `js/utils/dom.js`).
- **New v2 Features Implemented**:
  - **Shell (`styles/layout/`, `server.js`, `js/core/app-core.js`)**: `#sidebar-disk-widget` powered by `GET /api/disk-space` (`fs.statfsSync`), topbar live `#topbar-net-pill` (`MB/s`), and compact Quick Launch status dots.
  - **Grid `2:3` & Compact List `92:43`**: `2:3` SteamGridDB portrait cards in Grid mode (`01`, `02`, `03`) with `READY`/`INSTALLED` pills, achievement bar, and HLTB badges; `190×89px` (`01B`/`03B` Home/Library) and `150×70px` (`02B` Catalogue) horizontal `92:43` covers in Compact List mode; Catalogue quick-filter chips (`All`, `Installed`, `RecompHub`, `Controller Ready`, `2024–2026`).
  - **Downloads (`04`)**: KPI strip + live 60s SVG bandwidth sparkline with Peak MB/s.
  - **Game Details (`05`)**: `Controller Ready` pill, HLTB Main/Extras strip, 4-thumbnail Screenshots strip (`GET /api/screenshots?title=...` in `server.js` via `resolveSteamAppId` + Steam Store `appdetails`), 2-column Sources & Achievements layout without browser links.
  - **Player Profile (`06` & `06B`)**: Detected Emulators 2×2 grid (`RUNE`, `OnlineFix`, `Goldberg / GSE Saves`, `CODEX / FLT`), Recently Unlocked 3-card strip, 7-day Weekly Playtime chart, Completion Milestones progress card, game-filter carousel, and Reveal Secret cyber toggle switch.
  - **Settings (`07` & `07B`) & Modals (`08` Big Picture, `09` Modals)**: 2-column General & Downloads/Paths cards with cyber toggle switches, Recomp ROM directory, concurrency/seed/SHA-256 selectors, DMCA Safe Harbor About card, zero-emoji Big Picture category tabs (`Início`, `Installed`, `Favorites`, `RecompHub`, `Recent`, `All`, `Downloads`), and minimalist `#0d1017` modal styling.
- **Official Website Repository**: Cloned and isolated at `d:\Code Antigravity\AZMEUS-website` (GitHub: `GhostFaith/AZMEUS-website`). Fully decoupled from desktop launcher codebase to prevent any platform risk or cross-contamination. Configured with Vercel Web Analytics (`@vercel/analytics`).
- **Desktop Wrapper**: Tauri v2 (`AZMEUS.exe`) compiles cleanly via `build-tauri.bat`.
- **Catalog Architecture**: Neutral client model (Stremio / Hydra model). 0 bundled piracy sources. Clean by default, with support for official legal recompilations (RecompLauncher Hub) and user-added external JSON repositories.
- **Architecture**: Modular CSS (`styles/`), modular JavaScript (`js/`), automated zero-dependency bundler (`scripts/build-js.js`), and permanent AI documentation (`AGENTS.md` + `docs/ai-context/`).

---

## 2. Recent Major Changes
1. **Complete CSS Modularization (Fase 2)**:
   - Decomposed 4,979-line `style.css` into 28 focused modules under `styles/` (`base/`, `layout/`, `components/`, `modals/`, `pages/`).
   - Created `styles/main.css` manifest and transformed `style.css` into a clean forwarder for backward compatibility.
2. **Complete JavaScript Modularization (Fase 3)**:
   - Decomposed 8,180-line `app.js` into 22 modular files under `js/` (`constants/`, `core/`, `utils/`, `services/`, `storage/`, `components/`, `views/`, `modals/`).
   - Built `scripts/build-js.js` as an instant (<50ms) bundler that verifies syntax via `node --check app.js`.
   - Updated `package.json` with `"build": "node scripts/build-js.js"`.
3. **Permanent AI Documentation Engine (Fase 6 & 7)**:
   - Created `AGENTS.md` in the project root as a master index.
   - Authored deep-dive context documents in `docs/ai-context/`: `architecture.md`, `database.md`, `systems.md`, `known-issues.md`, `decisions.md`, `code-organization.md`.
4. **Downloads Engine Hardening**:
   - Implemented direct download streaming backend in `server.js` with redirect resolution, Content-Disposition extraction, speed calculation, and ETA.
   - Fixed WebTorrent false-100% premature completion bug with strict length and piece verification guards.
5. **UI & UX Refinement**:
   - Removed duplicate header profile pill and language quick toggle.
   - Big Picture mode upgraded with cinematic entrance transitions, 3px cyan focus ring with glow, and official AZMEUS brand logo.
   - Title deduplication algorithm unified editions while strictly preserving Remake and Remastered games as separate cards.
   - View mode toggle (Grid vs Compact Table) fixed and persisted in `localStorage`.
6. **Correção do falso 100% em Downloads Diretos (DDL)**:
   - `server.js`: progresso real via `Content-Length`/`Content-Range` ou sonda `HEAD`; barra indeterminada quando o tamanho é desconhecido; validação do tamanho em disco antes de marcar `completed`; tratamento de `aborted`/`close`/timeout; retries automáticos (3x) e retoma com `Range` sobre ficheiro `.part`; pausa já não descarta chunks em voo; nomes saneados e `Content-Disposition` consistente com `file_path`.
   - `src-tauri/src/lib.rs`: sonda `HEAD` para tamanho total, validação `downloaded == total` antes de concluir, emissão do progresso final, pausa com `Condvar` (sem busy-wait) e remoção do `downloaded_bytes = total` fabricado.
7. **Auditoria 1:1 Penpot & Correções em Tempo Real (2026-12-03)**:
   - **Downloads & Topbar em Tempo Real (0 cliques)**: Extraído `updateLiveNetworkMetrics()` e `startGlobalLiveSpeedLoop()` (1s) em `js/views/downloads-view.js`, polling ativo a `1000ms` em `js/services/downloads.js`, suporte a `speed_bytes_per_sec` de DDL + `downloadSpeed` de Torrent, sparkline de 60 amostras (`#dl-sparkline-polyline` + `#dl-sparkline-peak`), KPIs ao vivo por DOM direto e atualização global de `#topbar-net-speed` / `#topbar-net-pill` em qualquer página (incluindo eventos `download://progress` em `js/core/app-core.js`).
   - **Home Compact List (`01B`) & Disco (`NVMe`)**: `renderHomeInstalledCard()` e `renderHomeCard()` em `js/views/home-view.js` agora renderizam botões `Play Now`/`Download`, `Details` e `Heart` no modo Compact List `92:43`; `/api/disk-space` em `server.js` exibe `NVMe <Drive>:`.
   - **Modais (`09 · Modals & Sub-flows`)**: Bordas `#262D3D`, fundo `#0D1017`, `border-radius: 14px`, pílulas de passos (`1. Select ROM`, `2. Verify Hash`, `3. Compile Native`) e destaque `#8B5CF6` em `#recomp-setup-modal`, abas pill em `#artwork-picker-modal`, e diálogo de confirmação danger em `styles/modals/modal-base.css`, `styles/modals/game-details.css` e `index.html`.
   - **Perfil (`Detected Emulators`)**: `/api/achievements/all` em `server.js` agora verifica os diretórios reais em disco (`RUNE`, `OnlineFix`, `Goldberg / GSE Saves`, `CODEX / FLT`) e devolve `detectedEmulators` isolado das fontes JSON em `js/modals/profiles-modal.js`.
   - **Catálogo (`Installed` O(1))**: Adicionado `_libByCanonTitle` (`Map`) em `rebuildLibraryIndex()` + cache `_canonKey` em `js/storage/storage.js` e filtragem única em `applyFiltersAndSort()` (`js/views/catalog-view.js`, `js/core/app-core.js`), reduzindo o filtro `Installed` para `~7.8 ms` em 34.521 jogos.
   - Frontend modular: `js/services/downloads.js`, `js/views/downloads-view.js`, `js/core/app-core.js` — barra indeterminada, estados/percentagens consistentes, re-render apenas em mudança de estado e proteção contra eventos Tauri atrasados a reverter a pausa.
   - CSS: `styles/pages/downloads.css` ganhou `.download-progress-fill.indeterminate` com animação.

7. **Correção de Cancelamento de Downloads, Escopo de View Mode, Unificação de Remasters e Visibilidade da Biblioteca**:
   - **Cancelamento de Downloads**: Corrigido em `server.js`, `js/services/downloads.js` e `js/views/downloads-view.js`. Botões de cancelamento/remoção agora aparecem para todos os estados (`downloading`, `paused`, `completed`, `error`). O estado local é limpo imediatamente e as chamadas aos endpoints `/api/download/cancel` e `/api/torrent/cancel` são robustas para cancelamento por `id` ou `hash`.
   - **Escopo do Seletor de Modo (Grid vs List)**: Em `js/core/app-core.js`, o seletor `.view-toggle` agora é automaticamente ocultado na aba Downloads e re-exibido em Home, Catálogo e Biblioteca. Ao alternar entre Grid e Lista, o app re-renderiza a página ativa (`renderHomeView()`, `renderLibraryView()` ou `render()`), em vez de forçar a exibição do catálogo.
   - **Unificação de Remasters e Edições no Catálogo**: Em `js/utils/titles.js` e `js/core/app-core.js`, a chave canónica e limpeza de títulos agora unifica edições "Remastered", "Remaster", "Deluxe", etc., sob o mesmo card do jogo base (ex: *"Marvel's Spider-Man Remastered"* unificado com *"Marvel's Spider-Man"*), mantendo jogos derivados distintos (ex: *"Miles Morales"*).
   - **Correção da Biblioteca Vazia ("6 Disponíveis")**: Em `js/views/library-view.js` e `styles/pages/catalog.css`, a biblioteca agora suporta tanto o modo Grelha (`.games-grid`) quanto o modo Lista (`.games-table-wrapper`). O bug onde a classe `.list-view` ocultava o grid da biblioteca foi eliminado; todos os 6 itens instalados e cadastrados são agora exibidos em ambos os modos.
   - **Polimento Visual das Capas (Grid View)**: Em `styles/components/cards.css`, `js/views/catalog-view.js`, `js/views/home-view.js` e `js/views/library-view.js`, o wrapper das capas agora utiliza camadas posicionadas por z-index, com transição suave `opacity` e manipuladores `onload` / `onerror` para manter o placeholder sob falhas de rede.

8. **Filtros Laterais Sticky, Capas no Catálogo, Paginação Fixada, Biblioteca Enriquecida e Páginas Dedicadas (Full-Page Views)**:
   - **Barra Lateral Sticky de Filtros no Catálogo**: Em `index.html` e `styles/pages/catalog.css`, criada a estrutura `.catalog-layout` com `.catalog-filters-sidebar` fixada à esquerda com `position: sticky; top: 0; width: 270px; height: calc(100vh - 84px)`. Todos os filtros (fonte, plataforma, tipo, ordenação, género, slider de ano e itens por página) agora acompanham continuamente o utilizador durante o scroll down.
   - **Capas na Tabela do Catálogo e Paginação Fixada no Fundo**: Em `js/views/catalog-view.js` e `styles/components/table.css`, adicionada coluna `Capa` na visualização em lista com miniaturas 46x62px (`.table-cover-wrap`), placeholder estilizado e observador de carregamento assíncrono (`coverObserver`). Badges de plataformas foram compactados (máx 3 visíveis + `+N`) para evitar filas verticais esticadas. A paginação foi ancorada com `margin-top: auto` no fundo da `.catalog-content-wrap`, eliminando o bug de paginação flutuante a meio da tabela.
   - **Visualização da Biblioteca em Alta Visibilidade**: Em `js/views/library-view.js` e `styles/pages/library.css`, as miniaturas da tabela da biblioteca foram ampliadas de 36x50px para 68x94px (`.library-table-cover-wrap`) com realce ciano e sombra suave ao passar o cursor. Títulos de jogos ampliados para `1.05rem` bold, caminhos de executáveis formatados e pílulas de estado/tempo de jogo redimensionadas.
   - **Páginas Dedicadas (Full-Page Views) para Detalhes do Jogo e Definições**: Em `index.html`, `styles/modals/modal-base.css`, `js/modals/game-details.js`, `js/modals/settings-modal.js` e `js/core/app-core.js`, os popups apertados de 680px foram transformados em páginas completas (`.fullpage-view`) ocupando 100% da área útil ao lado da sidebar. Cada página conta com uma barra superior fixa (`.fullpage-topbar`) com botão `[ ← Voltar ]` e breadcrumb interativo. O banner de detalhes do jogo agora expande até 400px de altura panorâmica com logótipo oficial do SteamGridDB e comandos de download/jogar de fácil acesso.
   - **Deduplicação Reforçada & Recompilação do Bundle**: Em `js/utils/titles.js`, refinado o tratamento de títulos duplos russo/inglês para priorizar a parte latina antes da remoção de cirílico e limpos sufixos como `SSE Fix`, `+ +` e intervalos de anos `(2018-2022)`. Executado `node scripts/build-js.js`, gerando `app.js` (8.585 linhas) 100% validado sintaticamente.

9. **Arrasto de Janela Nativo, Filtros Fixos à Direita, Capas 92:43 Amplas, Detalhes em Página Completa e Resolução de Deduplicação**:
   - **Arrasto de Janela (Titlebar)**: Em `styles/layout/titlebar.css`, configurado `-webkit-app-region: drag` e `app-region: drag` no `#app-titlebar` e regiões com `data-tauri-drag-region`, com `no-drag` estrito nos controlos da janela (`.titlebar-ctrl-btn`, `.titlebar-right`). No backend Tauri (`src-tauri/src/lib.rs`), comando `app_start_dragging` invocado no evento `mousedown` e duplo-clique para maximizar.
   - **Filtros Fixos no Lado Direito**: Em `styles/pages/catalog.css`, a barra lateral `.catalog-filters-sidebar` foi ancorada com `order: 2`, `position: sticky; top: 76px; height: calc(100vh - 110px)`. Acompanha o utilizador durante todo o scroll sem conflito com a topbar, espelhando a permanência da sidebar esquerda.
   - **Capas Horizontais 92:43 (150x70px) em Lista**: Em `styles/components/table.css`, `styles/pages/library.css` e `styles/pages/home.css`, as capas no modo lista foram padronizadas para `150x70px` (proporção SteamGrid 92:43), substituindo miniaturas verticais estreitas. Em `js/views/home-view.js`, o modo lista da Home foi enriquecido com badges de plataforma, nota, ano, género, tamanho e botão de favoritos.
   - **Página de Detalhes do Jogo Redesenhada**: Em `index.html` e `styles/modals/game-details.css`, os botões de ação principal (`Play Now`, `Download Torrent`, `DDL`, `Setup Recomp`) foram posicionados no canto inferior esquerdo do banner, e botões secundários (`Favorito`, `Adicionar à Biblioteca`) no canto inferior direito. O scroll interno de fontes e requisitos foi substituído por fluxo de documento contínuo na página inteira.
   - **Definições em Largura Total (Sem Fechar ao Salvar)**: Em `styles/modals/modal-base.css`, removida restrição `modal-dialog-lg` de 960px em fullpage; abas, cabeçalho e rodapé agora estendem-se a 100% da largura. Em `js/modals/settings-modal.js`, salvar preferências exibe toast de sucesso e permanece na página de configurações.
   - **Botão "Explorar Catálogo" nos Downloads**: Em `js/views/downloads-view.js` e `js/core/app-core.js`, implementada delegação de eventos para `data-action="goto-catalog"`, corrigindo a ligação tanto no estado vazio quanto no cabeçalho com downloads ativos.
   - **Deduplicação de Títulos (Spider-Man e Variantes)**: Em `js/utils/titles.js`, implementada remoção prévia de colchetes antes de divisões de idioma, tratamento de palavras unidas por pontos (`Marvels.Spider-Man.Miles.Morales`), corte de sufixos `+`, backports e release groups. Todos os 19 Spider-Man Remastered, 24 Spider-Man 2 e 18 Miles Morales foram unificados sob cartões limpos e únicos.

10. **Página Dedicada de Perfil (Full-Page View), Reorganização de Fontes & Correção do "Não Responde" nos Diálogos**:
   - **Página Completa do Perfil do Jogador (`.fullpage-view`)**: Em `index.html`, `styles/modals/profiles.css` e `js/modals/profiles-modal.js`, o modal de perfil (`#profiles-modal`) foi convertido no mesmo modelo de página inteira que Detalhes e Definições (`.fullpage-topbar`, botão `[ ← Voltar ]`, breadcrumbs `AZMEUS / Central do Jogador & Contas`, largura de 100% e layout expandido com avatar 84px, cartões de estatísticas e abas limpas).
   - **Reorganização das Fontes & Correção do Botão Ativar/Desativar**: Em `index.html`, `styles/modals/settings-sources.css`, `js/modals/settings-modal.js` e `server.js`, a lista de fontes ativas foi movida para a secção inferior com espaço vertical amplo e sem a restrição anterior de 280px. O botão de ativação/desativação foi reformulado como um interruptor cyber com indicador de estado (`🟢 Ativa` vs `⚪ Desativada`). Foi implementada atualização otimista na interface (0ms de latência) e o endpoint `/api/sources/:id/toggle` no `server.js` foi desvinculado do processamento síncrono pesado, respondendo instantaneamente em background.
   - **Eliminação do "Não Responde" na Seleção de Pastas e Ficheiros**: Em `src-tauri/src/lib.rs`, foi integrada a API do Windows `DisableProcessWindowsGhosting()` na inicialização do aplicativo, desativando permanentemente a criação de janelas fantasma pelo DWM do Windows. As funções `pick_directory` e `pick_file` foram tornadas assíncronas via `tauri::async_runtime::spawn_blocking`. Em `server.js` e `src-tauri/src/lib.rs`, foram eliminadas as janelas invisíveis de topo (`$top` a `-32000, -32000`), garantindo que o explorador de ficheiros execute de forma suave e sem travar a interface.

11. **Sistema de Conquistas Reais dos Jogos & Rastreador Multi-Emulador (Inspirado no Hydra Launcher)**:
   - **Eliminação de Mock/Placeholders**: Removidas conquistas genéricas dinâmicas (`dyn_first_...`, etc.) e implementado pipeline completo de metadados reais da Steam via API e cache local (`achievements_cache/<appId>.json`).
   - **Resolução Automática de AppID**: `resolveSteamAppId` verifica diretórios do jogo (`steam_appid.txt`, `steam_settings`, ficheiros `.ini`), consulta `steam_appids_cache.json` e faz fallback transparente para a API Store Search da Steam.
   - **Rastreador Universal de Emuladores de PC**: `scanUnlockedAchievementsForApp` e `scanAllLocalEmulatorsAchievements` realizam varredura e parsing de ficheiros `.ini` e `.json` dos emuladores mais populares:
     - **RUNE**: `C:\Users\Public\Documents\Steam\RUNE\<appId>\achievements.ini` e `%APPDATA%\Steam\RUNE\...`
     - **OnlineFix**: `C:\Users\Public\Documents\OnlineFix\<appId>\Stats\Achievements.ini` e `...\<appId>\Achievements.ini`
     - **Goldberg & GSE Saves**: `%APPDATA%\Goldberg SteamEmu Saves\<appId>\achievements.json` e `%APPDATA%\GSE Saves\<appId>\achievements.json`
     - **CODEX**: `C:\Users\Public\Documents\Steam\CODEX\<appId>\achievements.ini`
     - **FLT (FairLight)**: `%APPDATA%\FLT\<appId>\achievements.ini` e `%PROGRAMDATA%\Steam\RLD!\...`
     - **Diretório Local do Jogo**: `<gameDir>\steam_settings\achievements.json`, `achievements.ini`
   - **Validação Local em Tempo Real**: No sistema do utilizador, detetadas com 100% de precisão as 14 conquistas de *Marvel's Spider-Man 2* (RUNE 2651280), as 20 de *We Were Here Tomorrow* (OnlineFix 2315050), as 4 de *Dumb Ways to Build*, totalizando 71 conquistas desbloqueadas e 32.734 XP.
   - **Monitorização em Tempo Real durante Gameplay**: Em `js/core/app-core.js`, ao iniciar um jogo (`launchGame`), é ativado o `startAchievementMonitor(inst)` que consulta `/api/game-achievements/check-recent` a cada 7 segundos. Novas conquistas disparadas em jogo tocam o chime melódico Web Audio API (`playAchievementChime`), exibem toast cyber e sobem o nível do perfil. Ao encerrar o jogo (`stopAchievementMonitor`), é feito um sync final.
   - **UI de Detalhes do Jogo & Central do Jogador**: Em `js/modals/game-details.js`, `js/modals/profiles-modal.js`, `styles/modals/game-details.css` e `styles/modals/profiles.css`, adicionados filtros de estado ("Todas", "Desbloqueadas", "Bloqueadas"), barra de pesquisa em tempo real, seletor de jogos em carrossel horizontal de pílulas, ícones oficiais da Steam em alta resolução, carimbo de data/hora de desbloqueio, pílula de fonte emuladora e revelação com 1 clique de conquistas secretas. Adicionado botão `[ 🔄 Verificar Conquistas Locais ]`.

12. **Remoção de Caixas de Seleção, Paginação Corrigida, Filtros Laterais Sticky, Banner PC Recomp, Eliminação do Botão Browser e Downloads Reforçados**:
    - **Remoção dos Quadrados de Seleção**: Em `js/views/catalog-view.js`, eliminadas todas as checkboxes indesejadas dos cards do catálogo (`.card-select-wrap`) e das linhas/cabeçalho da tabela (`#select-all-page`), removendo o quadrado branco e libertando espaço para as capas e títulos.
    - **Correção da Paginação Flutuante a Meio da Tabela**: Em `styles/pages/catalog.css`, `.catalog-content-wrap` e `.games-container` foram desacoplados de restrições de altura flexbox (`width: 100%; height: auto; flex: none;`). A `.pagination-container` teve `margin-top: auto` removido e padding inferior de 4rem adicionado, garantindo que renderiza 100% das vezes abaixo de todas as linhas da tabela.
    - **Barra de Filtros Sticky que Segue o Scroll**: Em `styles/pages/catalog.css`, `.catalog-layout` foi configurado com `align-items: flex-start`, e a barra `.catalog-filters-sidebar` foi otimizada com layout compacto (`gap: 0.65rem; custom-select 32px; padding: 1rem 1rem 1.5rem`), permitindo que todas as 8 secções de filtros caibam em ~420px de altura e acompanhem o scroll vertical do utilizador sem scrollbars internas.
    - **Correção do Corte de Texto no Card PC Recomp**: Em `styles/modals/game-details.css`, `.modal-recomp-highlight-card` foi atualizado para `height: auto !important; min-height: fit-content !important; overflow: visible !important;` e `.recomp-highlight-left` com `flex: 1; min-width: 0`, exibindo a tag de destaque superior, título e descrição completa sem truncamento vertical.
    - **Remoção do Botão "Browser" em Detalhes do Jogo**: Em `index.html` e `js/modals/game-details.js`, o botão externo `#modal-download-link` e as âncoras de navegador nas listas de mirrors foram removidas/ocultadas permanentemente. A ação principal é agora exclusivamente o botão nativo `#modal-start-download-btn` (`Baixar no Launcher`).
    - **Pausa, Retoma e Cancelamento Imediato de Downloads**:
      - Em `server.js`: No evento `torrent.on('download')`, foi adicionada a verificação `if (task.status !== 'paused') task.status = 'downloading';` para impedir que pacotes de rede revertam downloads pausados. O endpoint `/api/torrent/pause`, `/api/torrent/resume` e `/api/torrent/cancel` passaram a resolver tarefas tanto por `id` como por `infoHash`.
      - Em `js/services/downloads.js`: Removido o bloqueio síncrono `confirm(...)` nos botões de cancelar, efetuando o cancelamento e atualização da interface de forma instantânea (0ms).

13. **Persistência Universal de Artes, Big Picture Dual-Shelf Paridade/Sem Sobreposição & Auditoria de Velocidade/RAM (`/goal`)**:
    - **Persistência Completa de Artes Personalizadas (`Heavy Rain` e variantes)**:
      - `server.js`: `cleanTitleForSearch` expandido para limpar tags de release (`steamrip.com`, `elamigos`, `codex`, `skidrow`, `reloaded`, `rune`, `tenoke`, `goldberg`); `POST /api/steamgrid/select` passou a aceitar `extraTitles`, atualizar todas as variantes normalizadas em `covers_cache.json` / `heroes_cache.json` / `logos_cache.json` e sincronizar todos os itens correspondentes em `library_installations.json` devolvendo `updatedLibraryItems`.
      - `js/modals/game-details.js` e `js/storage/storage.js`: Corrigida assinatura de `saveInstallation(inLib, { silent: true })`, envio de `extraTitles`, aplicação imediata de `applyClientArtOverrides()` no `loadLibrary()` e encerramento limpo do `#artwork-picker-modal` com `closeArtworkPickerModal()` via `Escape`.
    - **Big Picture `🏠 Início` Paridade Visual e Zero Sobreposição (`styles/pages/bigpicture.css`)**:
      - Títulos `Os Meus Jogos` e `Jogos em Destaque` agora exibem apenas o título da fila atualmente selecionada (`display: none !important` no cabeçalho da fila inativa).
      - Tamanhos unificados com `clamp(216px, 14.2vw, 250px)` e `scale(1.17) translateY(-8px)` (`293x439px` em 1080p) em `Início` e `Em Destaque`.
      - Fila inferior inativa (`bp-home-focus-my .bp-carousel-wrap`) reposicionada acima do Spotlight (`bottom: 245px; height: 168px`) com gradiente radial de desvanecimento simétrico à fila superior.
    - **Otimização de Bugs, Velocidade e RAM**:
      - `index.html`: Removida importação duplicada de `style.css` sobre `styles/main.css`.
      - `server.js`: Fast boot com `ensureCombinedDataReadyOnBoot()` reutilizando `rt_ps.json` sem re-parsear 14 fontes no boot; compressão `zlib` gzip em memória para `/rt_ps.json` (`83.58 MB` -> gzip); remoção da retenção permanente de `combinedDataCache` no heap do Node e remoção de escrita síncrona de `data.js` (`~83.58 MB`); gravação debounced assíncrona dos caches com flush garantido em `SIGINT`/`SIGTERM`.
      - `js/core/app-core.js`, `js/storage/storage.js`, `js/views/home-view.js`, `js/views/catalog-view.js`, `js/views/library-view.js`, `js/views/bigpicture-view.js`, `js/services/downloads.js`: Índice O(1) em memória para `getGameInLibrary` (`rebuildLibraryIndex`), cache O(N) em passo único para prateleiras da Home (eliminando 3 ordenações de 34.603 itens), zero-copy + lazy `_searchBlob` em `applyFiltersAndSort`, correção de deteção de filtro por ano (`minYear`/`maxYear`), debounce em busca/sliders, busca O(1) de favoritos na Biblioteca, array `EMPTY_TAGS` partilhado, relógio do Big Picture inativo fora de modo Big Picture e polling adaptativo de downloads/sessões em repouso.
      - Verificação final: `test_api_suite.js` **38/38 Passed**, CDP Edge `0` erros JS, `loadMs` `~1.35s–1.40s`, `jsHeapMB` reduzido para `122 MB` (`132 MB` pós-busca), `homeFirstMs` `4.1ms`, `search` em cache `9.9ms`.
      - Em `src-tauri/src/lib.rs`: Adicionados cabeçalhos HTTP padrão (`Accept`, `Accept-Language`, `Accept-Encoding: identity`) para streams DDL e suavizada a verificação de integridade para evitar falhas falsas em transferências chunked ou estimadas.
    - **Responsividade do Grid Mode**: Em `styles/components/cards.css`, `.games-grid` agora utiliza breakpoints fluidos (`minmax(200px, 1fr)` em telas normais, `minmax(220px, 1fr)` a 1200px e `minmax(240px, 1fr)` a 1600px), com ações de card unificadas para manter o alinhamento inferior perfeito.
    - **Validação de Compilação**: Bundle compilado com `node scripts/build-js.js` (8.929 linhas, 0 erros), `node --check server.js` verificado e `cargo check` em `src-tauri` executado com sucesso através da unidade virtual `subst X:`. Servidor auxiliar ativo na porta 3000.

13. **Responsividade da Visualização em Lista Compacta, Capas 190x89px, Correção de Botões Cortados e Desbloqueio de Navegação no Perfil**:
    - **Correção dos Botões Cortados ("[iew D]")**: Em `styles/components/cards.css`, a regra `.card-actions .btn-secondary { width: 32px; }` forçava erradamente qualquer botão com a classe `.btn-secondary` (como "Ver Detalhes" / "View Details") a 32px de largura. Foi substituída por seleção estrita de botões de ícone (`.btn-icon`, `[data-action="copy-link"]`, `[data-action="toggle-fav"]`, `[data-action="toggle-fav-installed"]`). Em `styles/pages/home.css` e `js/views/home-view.js`, os botões de ação receberam altura uniforme de 38px, padding de 1.15rem e remoção de estilos inline conflitantes.
    - **Ampliação das Capas no Modo Lista (Todas as Páginas)**: As miniaturas horizontais 92:43 foram ampliadas em ~75% de área útil (de 150x70px para 190x89px com `aspect-ratio: 92/43`) em `styles/components/table.css` (`.table-cover-wrap`), `styles/pages/library.css` (`.library-table-cover-wrap`) e `styles/pages/home.css` (`.card-cover-wrap`), proporcionando clareza e fidelidade gráfica superior no Home, Catálogo e Biblioteca.
    - **Eliminação do Espaço Vazio de 270px & Responsividade Fluida**: Em `styles/pages/catalog.css`, corrigida a restrição `width: calc(100% - 270px)` de `.catalog-content-wrap` para `width: 100%`, expandindo totalmente na Biblioteca e na Home quando a barra lateral de filtros está oculta (eliminando o corte que ocorria na coluna de Plataforma).
    - **Tabelas Totalmente Responsivas (Catálogo e Biblioteca)**:
      - Em `js/views/catalog-view.js` e `styles/components/table.css`: Adicionadas classes semânticas nas colunas (`col-cover`, `col-source`, `col-year`, `col-rating`, `col-type`, `col-size`, etc.), ocultação progressiva de colunas acessórias em media queries (1350px, 1100px, 850px, 650px) e scrollbar horizontal customizada ciano sobre fundo escuro.
      - Em `js/views/library-view.js` e `styles/pages/library.css`: Removido o padding inline restritivo de 2rem, adicionadas classes semânticas nas colunas e colapso responsivo de `col-playtime`, `col-status` e `col-platform` a 1100px, 900px e 768px.
      - Em `styles/pages/home.css`: Layout dos cards com empilhamento vertical e dimensões adaptativas abaixo de 780px.
    - **Desbloqueio da Navegação ao Abrir o Perfil**: Em `js/modals/profiles-modal.js`, implementado `closeProfilesModal()` com gerenciamento de estado `.active` no botão da sidebar. Em `js/core/app-core.js`, `switchView` e o atalho de favoritos agora fecham imediatamente `#profiles-modal` se aberto, permitindo trocar instantaneamente entre Home, Catálogo, Biblioteca, Downloads e Configurações sem travar na tela de perfil.
    - **Validação de Compilação**: Bundle compilado com `node scripts/build-js.js` (8.959 linhas, 0 erros) e sintaxe de `server.js` validada com sucesso.

14. **Fixação Permanente da Barra Lateral de Filtros (Fixed Sidebar no Lado Direito - Sem Perda no Scroll)**:
    - **Diagnóstico da Causa Raiz**: O uso anterior de `position: sticky` no `.catalog-filters-sidebar` falhava porque o elemento pai `.catalog-layout` estava inserido num container flex com `flex: 1`, clampando a altura do pai à altura da janela visível. Ao rolar além da altura do pai (~400px), o elemento sticky atingia o limite inferior do container e era puxado para cima ("acompanhava um pouco e depois perdia-se").
    - **Resolução Arquitetural com `position: fixed`**:
      - Em `styles/base/variables.css`: Adicionadas variáveis de layout padronizadas `--titlebar-height: 34px`, `--topbar-height: 77px`, `--filters-sidebar-width: 270px`.
      - Em `styles/layout/topbar.css`: Definida altura explícita `height: var(--topbar-height); box-sizing: border-box;` no `.launcher-topbar`.
      - Em `styles/pages/catalog.css`: Convertido `.catalog-filters-sidebar` para `position: fixed; top: calc(var(--titlebar-height) + var(--topbar-height)); right: 0; bottom: 0; width: var(--filters-sidebar-width); height: calc(100vh - var(--titlebar-height) - var(--topbar-height)); z-index: 85;`. Adicionada scrollbar fina ciano customizada para telas menores.
      - Em `styles/pages/catalog.css`: `.catalog-content-wrap` agora assume `width: calc(100% - var(--filters-sidebar-width)); max-width: calc(100% - var(--filters-sidebar-width));` quando a barra está ativa, e `width: 100% !important` quando oculta (`.hidden` em Home/Library/Downloads).
    - **Resultado**: A barra lateral de filtros comporta-se exatamente como a barra lateral esquerda (`.launcher-sidebar`), permanecendo 100% fixa e acessível durante todo o scroll de 48 jogos e 1000+ páginas, com 0ms de atraso e sem nunca sair da tela.
    - **Validação**: `node scripts/build-js.js` compilou perfeitamente (8.959 linhas, 0 erros), `node --check server.js` passou, e `cargo check` em `src-tauri` via `subst X:` concluiu sem erros em 0.64s. Servidor ativo em `127.0.0.1:3000`.

15. **Blindagem Jurídica Completa (O Modelo Stremio / Hydra Launcher) & Reset de Histórico Git**:
    - **Arquitetura de Cliente Neutro (Safe Harbor DMCA & UE)**: O AZMEUS foi totalmente desvinculado de catálogos e repositórios externos protegidos por direitos de autor. A aplicação nasce 100% limpa por padrão (`sources.json: []`), funcionando estritamente como um leitor/organizador neutro de ficheiros JSON. A responsabilidade jurídica sobre fontes externas adicionadas recai exclusivamente sobre o utilizador e os servidores de terceiros.
    - **Fontes Oficiais & RecompLauncher Hub**: Mantida a integração com o catálogo 100% legal de código aberto `RecompLauncher Hub` (portes nativos de PC que exigem que o próprio jogador forneça a sua ROM legalmente obtida).
    - **Eliminação de Fontes e Caches Pesados**: Excluídos ficheiros de catálogo pré-gerados (`rt_ps.json` e `data.js` de 117MB cada), todos os ficheiros de scrape em `sources_data/` e caches locais de capas e appids.
    - **Higienização de Código e Interface**: Removidas referências a domínios de terceiros e grupos de releases em `index.html`, `js/constants/platforms.js`, `js/constants/i18n.js`, `js/views/catalog-view.js`, `js/views/home-view.js` e `server.js`. Telas vazias exibem estado informativo neutro e elegante.
    - **Proteção no `.gitignore`**: Adicionadas regras estritas ignorando `covers_cache.json`, `heroes_cache.json`, `logos_cache.json`, `steam_appids_cache.json`, `achievements_cache/`, `library_installations.json`, `accounts.json`, `profiles.json` e dados baixados.
    - **Histórico Git Limpo do Zero**: O repositório Git foi reinicializado a partir do zero (`git init`), eliminando do banco de objetos Git qualquer rastro histórico de dados passados.

15. **Aprimoramento do Modo Big Picture: Zero Saídas Involuntárias, Resolução Definitiva do Deslocamento/Seleção e Logótipos Oficiais SteamGridDB**:
    - **Centralização Geométrica Perfeita do Carrossel (Bug do Card Desaparecer)**:
      - Diagnóstico: O carrossel utilizava `cardWidth = 260 + 24` (284px) estático no JavaScript para calcular o `translateX(-index * 284)`, enquanto o CSS definia os cards com `flex: 0 0 210px` e `gap: 1.85rem` (29.6px, total ~240px). A cada passo para a direita, acumulava-se um erro de ~44px, fazendo com que o card selecionado ficasse para trás e saísse da tela à esquerda a partir do 10º card.
      - Resolução: Em `styles/pages/bigpicture.css`, cards fixados em `flex: 0 0 220px; width: 220px;`, `.bp-carousel-wrap` com `overflow: hidden; padding: 1.5rem 0`, e `.bp-carousel-track` com `transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)`. Em `js/views/bigpicture-view.js`, a posição é calculada dinamicamente via `cardCenter = activeCard.offsetLeft + (activeCard.offsetWidth / 2)` e `targetOffset = (wrapWidth / 2) - cardCenter`. Qualquer card em qualquer índice ou resolução permanece 100% centralizado na tela, com re-cálculo automático em redimensionamento (`resize`).
    - **Logótipos Oficiais do SteamGridDB no Spotlight com Fallback Robusto**:
      - Em `index.html` e `styles/pages/bigpicture.css`, criada a estrutura `.bp-spotlight-title-container` contendo a imagem `.bp-spotlight-logo` e o título h1 `.bp-spotlight-title`.
      - Em `js/views/bigpicture-view.js`, o logótipo oficial em PNG de alta resolução é consultado no cache de logos do cliente (`clientLogoCache`) ou carregado assincronamente via `/api/logo?title=...`. Ao carregar com sucesso (`onload`), exibe o logótipo com sombra cinematográfica e brilho ciano suave; caso ocorra falha de rede (`onerror`) ou o jogo não possua logótipo, realiza fallback transparente para texto estilizado normal.
    - **Navegação 100% Imersiva sem Saídas Não Intencionais (Full-Page Views no Big Picture)**:
      - Em `styles/modals/modal-base.css`, criada a classe `.modal-backdrop.fullpage-view.in-bigpicture` (`position: fixed; inset: 0; width: 100vw; height: 100vh; z-index: 99995; background: #030408;`).
      - Em `js/modals/game-details.js`, `js/modals/settings-modal.js`, `js/modals/profiles-modal.js` e `js/views/downloads-view.js`, as páginas de Detalhes do Jogo (`#game-modal`), Configurações (`#settings-modal`), Central do Jogador (`#profiles-modal`) e Gerenciador de Downloads (`#downloads-modal`) abrem como páginas de console em tela cheia no Big Picture, exibindo botão `[ 🎮 ← Voltar ao Big Picture ]`.
      - Ao clicar em "Voltar" (ou pressionar `B`, `Esc` ou `Backspace`), o modal fecha e o utilizador regressa diretamente ao carrossel do Big Picture, sem nunca ser lançado para o ambiente de trabalho.
      - Ao clicar em "JOGAR AGORA" em um jogo instalado, o jogo é iniciado sem fechar o Big Picture, mantendo a experiência de console ativa em background.
      - Adicionados botões dedicados de `[ Downloads ]` (com badge de contagem em tempo real), `[ Definições ]` e pílula de perfil clicável na topbar do Big Picture, além da categoria `📥 Downloads` no seletor de categorias.
      - O botão `[ Sair ]` (`#bp-btn-exit`) e `F11` são agora os únicos pontos de saída do Big Picture.
    - **Validação de Compilação**: Bundle compilado com `node scripts/build-js.js` (9.330 linhas, 0 erros), `node --check server.js` verificado e servidor ativo em `127.0.0.1:3000`.

16. **Eliminação do Piscar de Texto/Logo, Fullscreen Real, Animação Cinemática AZMEUS, Teclado Virtual (OSK) e Navegação de Modais por Comando**:
    - **Eliminação Total do Piscar de Texto/Logo (Zero Flicker)**:
      - Diagnóstico: Ao trocar de jogo no carrossel, o texto era forçado a `classList.remove('hidden')` antes de verificar o cache ou disparar a imagem. Ao carregar a logo, o texto era escondido repentinamente, gerando um flash perceptível.
      - Resolução: Em `js/views/bigpicture-view.js`, o cache de logótipos (`clientLogoCache`) é inspecionado de forma síncrona antes de alterar o DOM. Se já estiver em cache, o texto permanece 100% oculto (`hidden`) desde o frame zero e a imagem entra diretamente sem piscar. Se for novo, exibe o texto e faz cross-fade suave via CSS `transition: opacity 0.2s ease` apenas quando a logo chegar.
    - **Fullscreen Real & Animação Cinemática de Boot com Logo AZMEUS**:
      - Em `src-tauri/src/lib.rs`, adicionado o comando nativo `app_set_fullscreen` (`window.set_fullscreen(fullscreen)`), registrado no handler do Tauri e validado via `cargo check`.
      - Em `js/views/bigpicture-view.js`, `setFullscreen(enable)` aciona a API Tauri v2 com fallback para HTML5 Fullscreen.
      - Em `index.html` e `styles/pages/bigpicture.css`, criado `#bp-transition-curtain`: cortina de inicialização cinemática com anel de energia pulsante (`bpRingPulse`), logótipo AZMEUS em levitação com brilho ciano/roxo (`bpLogoBounce`), tipografia imponente e barra de carregamento gradiente (`bpBarFill`).
    - **Navegação de Modais por Comando (Páginas no Modo Big Picture)**:
      - Em `js/components/gamepad.js`, ao abrir qualquer página/modal no Big Picture (`#game-modal`, `#settings-modal`, `#profiles-modal`, `#downloads-modal`), o D-pad e os analógicos agora navegam suavemente entre todos os botões, abas e inputs da página (`.gamepad-focused`), `A` clica no elemento focado, `LB/RB` alternam sub-abas e `B` fecha o modal voltando ao carrossel.
      - Em `styles/pages/bigpicture.css` e `styles/modals/modal-base.css`, foco de comando com anel ciano 3px e glow `box-shadow: 0 0 25px rgba(0, 240, 255, 0.7)` para visibilidade perfeita em televisões e monitores.
    - **Pesquisa no Catálogo & Teclado Virtual On-Screen Keyboard (OSK)**:
      - Em `index.html` e `styles/pages/bigpicture.css`, adicionada barra de pesquisa `#bp-search-container` na topbar com atalho `[ Y ] Pesquisar`.
      - Criado o componente de Teclado Virtual `#bp-osk-overlay` com grid QWERTY completo, números, barra de espaço, tecla de apagar, limpar e concluir.
      - Suporte total a comando: D-pad navega em 2D pelas teclas, `A` digita a letra, `X` apaga (backspace), `Y` insere espaço e `B` conclui/fecha.
      - A pesquisa filtra o catálogo em tempo real, atualizando o carrossel e o spotlight no Big Picture instantaneamente.
    - **Validação de Compilação**: Bundle compilado com `node scripts/build-js.js` (9.714 linhas, 0 erros), `cargo check` do Rust passou em 0.58s e backend ativo na porta 3000.

16. **Responsividade Fluida da Tabela Compacta: Remoção de Diretório e Encaixe de Metadados Sob o Nome**:
    - **Remoção Definitiva do Caminho do Executável**: Em `js/views/library-view.js`, removido o texto monospace cinzento do caminho local (`item.executable_path`) por debaixo do título dos jogos na visualização em lista. O botão de pasta (`data-action="open-folder"`) permanece totalmente funcional sem poluir a interface.
    - **Encaixe Responsivo de Metadados Sob o Nome**:
      - Em telas largas (> 1150px na Biblioteca, > 1250px no Catálogo), as colunas permanecem distribuídas horizontalmente (`PLATFORM`, `PLAYTIME`, `STATUS` ou `PLATFORMS`, `RATING`, `TYPE`, `SIZE`).
      - À medida que a janela é redimensionada/encolhida, as colunas da direita ocultam-se progressivamente e os seus dados (Plataforma, Estado, Tempo de Jogo/Tamanho, Classificação, Tipo de Link) encaixam fluidamente por debaixo do título do jogo (`.table-title-meta`).
    - **Layout Unificado para Biblioteca e Catálogo**:
      - Em `js/views/library-view.js` e `styles/pages/library.css`: Criado `.library-title-meta` que herda os badges quando as colunas colapsam a ≤ 1100px.
      - Em `js/views/catalog-view.js` e `styles/components/table.css`: Criado `.catalog-title-meta` que herda os badges e metadados quando as colunas colapsam a ≤ 1140px.
      - A coluna de ações (`.col-actions`) mantém-se permanentemente fixada à margem direita com `width: 1%; white-space: nowrap; text-align: right;`, garantindo visibilidade total dos botões ("Jogar", "Baixar", "Configurar", "Pasta", "Favorito", "Remover") sem cortes ou sobreposições.
    - **Validação de Compilação**: Bundle compilado com `node scripts/build-js.js` (9.734 linhas, 0 erros sintáticos) e sintaxe de `server.js` validada.

17. **Correção de Posicionamento de Estado, Capas +20% em Modo Lista, Título ao Lado da Capa e Filtros Múltiplos com Accordion de Fontes**:
    - **Correção da Pílula "Missing Executable" Flutuante**: Em `styles/pages/library.css` e `js/views/library-view.js`, a regra `.library-card-status-pill` que herdava `position: absolute; top: 10px; right: 10px;` foi restrita exclusivamente a `.library-card .library-card-status-pill` (cards em grelha). Nas tabelas e nos metadados inline (`.games-table`, `.library-table`, `.library-title-meta`), a pílula passou a ter `position: static !important; display: inline-flex !important; margin: 0 !important;`, eliminando o bug visual onde a pílula vermelha flutuava isolada no topo direito da janela.
    - **Capas Ampliadas em ~20% no Modo Compact List (Todas as Páginas)**:
      - Em `styles/components/table.css` (`.table-cover-wrap`): De 190x89px para 230x108px (proporção SteamGrid 92:43), com escalonamento responsivo fluido (180x84px a 1350px, 150x70px a 1140px, 125x58px a 960px, 105x49px a 768px).
      - Em `styles/pages/library.css` (`.library-table-cover-wrap`): De 190x89px para 230x108px, com adaptação progressiva em telas menores.
      - Em `styles/pages/home.css` (`.card-cover-wrap` no modo lista): De 190x89px para 230x108px, com 175x82px a 950px e largura flexível em mobile.
    - **Título Imediatamente ao Lado da Capa no Catálogo**:
      - Em `js/views/catalog-view.js`: A coluna `col-title` foi movida para logo após `col-cover` (`Capa` → `Título do Jogo` → `Plataformas` → `Tamanho` → `Nota` → `Fonte` → `Tipo` → `Ano` → `Ações`), garantindo que o nome do jogo venha imediatamente após a imagem em vez de intermediado por rating ou plataformas.
    - **Filtros Multi-Choice e Accordion Colapsável em Detalhes do Jogo (`#game-modal`)**:
      - Em `js/modals/game-details.js` e `styles/modals/game-details.css`: Implementada barra de ferramentas `.modal-sources-filter-bar` com menus suspensos multi-seleção (`.modal-multi-dropdown`) para **Plataformas** e **Fontes**, com contadores dinâmicos, caixas de seleção interativas e atalho de "Selecionar Todas".
      - Adicionados botões de ação rápida: `[ ⊟ Fechar Todas ]`, `[ ⊞ Abrir Todas ]` e `[ 💻 Abrir Só PC ]`.
      - Cada grupo de plataforma na lista de versões (`.modal-platform-group`) foi transformado em um accordion colapsável com cabeçalho interativo (`.modal-platform-group-header`), indicador chevron dinâmico (`▼` / `▶`) e contagem de versões. O utilizador pode fechar ou expandir plataformas individualmente com 1 clique.
      - Adicionado listener de fecho ao clicar fora dos menus dropdown.
    - **Eliminação de Truncamento de Botões ("[iew D]")**:
      - Em `styles/components/cards.css` e `styles/pages/home.css`, os botões de ação dentro de `.card-actions` receberam `min-width: fit-content; white-space: nowrap; flex: 1 1 auto;`, eliminando o clamp forçado que truncava "View Details" para "iew D".
    - **Validação de Compilação**: Bundle compilado com `node scripts/build-js.js` (10.012 linhas, 0 erros), `node --check server.js` verificado e servidor ativo na porta 3000.

18. **Eliminação do Scroll Desnecessário e Integração Natural da Barra de Filtros de Fontes**:
    - **Causa Raiz do Corte e Scroll Interno**: O container `#modal-platform-tabs` possuía `overflow-x: auto` e `display: flex` remanescentes das antigas abas horizontais. Ao injetar a barra de ferramentas `.modal-sources-filter-bar` dentro dele, o browser aplicou automaticamente corte vertical (`overflow-y: hidden`), adicionando uma scrollbar horizontal/vertical e cortando o menu suspenso aberto a ~60px de altura.
    - **Resolução**:
      - Em `styles/modals/game-details.css`: A classe `.modal-platform-tabs` e a nova classe `.modal-sources-toolbar-container` foram configuradas com `display: block !important; overflow: visible !important; border: none !important; padding: 0 !important; width: 100% !important;`.
      - `#modal-sources-selector-section` e `.modal-sources-filter-bar` agora possuem `overflow: visible !important; position: relative; z-index: 50;`.
      - O menu `.multi-dropdown-menu` recebeu `z-index: 1000 !important; max-height: 360px; box-sizing: border-box;`, flutuando livremente sobre o conteúdo da página sem nunca ser cortado ou confinado por containers com scroll.
      - A barra de ferramentas faz agora parte fluida e contínua do fluxo vertical da página inteira.

19. **Website Oficial para Render.com, Lembretes de Versão Alpha e Primeiro Release Público (`v1.0.0-alpha`)**:
    - **Criação da Pasta `website/` Pronta para Render.com**: Desenvolvida a estrutura completa do website de apresentação do AZMEUS inspirado na arquitetura de design do MiEarbuddy (repositório do utilizador) e estilizado com o design escuro OLED e acentos ciano neon da aplicação nativa.
    - **Configuração Completa para o Render**:
      - `website/render.yaml` e raiz `render.yaml`: Configurados para hospedagem com runtime `static`, CDN global, sem cold starts e cabeçalhos de segurança (`X-Frame-Options`, `nosniff`, `CORS`).
      - `website/serve.js`: Servidor estático HTTP autónomo com suporte a MIME types, rotas limpas e entrega de executáveis.
      - `website/package.json`: Scripts `"start": "node serve.js"`.
      - `website/README.md`: Guia passo a passo de publicação no Render.com e execução local.
    - **Lembrete e Destaque da Versão Alpha (1º Release)**:
      - Adicionado na barra superior fixa com pílula pulsante (`Alpha 1.0`).
      - Adicionado no banner de destaque do Hero e em cartão de aviso específico (*Release Notice*).
      - Adicionado nos botões de download e na secção de FAQ detalhando o estado de Early Access do projeto.
    - **Primeiro Release no GitHub & Upload do Executável**:
      - Compilado binário Rust/Tauri em modo release otimizado (`src-tauri/target/release/AZMEUS.exe`, 24.4 MB, redução de 90% em relação ao debug).
      - Criado o primeiro release oficial `v1.0.0-alpha` via API REST no repositório `GhostFaith/AZMEUS`.
      - Realizado o upload do asset `AZMEUS.exe`.
      - Links de download do site configurados para redirecionar diretamente para o executável do release: `https://github.com/GhostFaith/AZMEUS/releases/download/v1.0.0-alpha/AZMEUS.exe`.
    - **Internacionalização Bilíngue Completa**: Módulo `website/scripts/i18n.js` com suporte completo a Português (PT) e Inglês (EN), com alternância instantânea e persistência em `localStorage`.
    - **Componentes Interativos**: Simulador de busca do catálogo com deduplicação instantânea e chime melódico real de conquistas sintetizado via Web Audio API.
    - **Repositório Isolado & Deploy Online Imediato**:
      - Criado o repositório público independente [GhostFaith/AZMEUS-website](https://github.com/GhostFaith/AZMEUS-website) contendo exclusivamente os arquivos estáticos do site (eliminando 100% de conflitos com scanners de P2P/torrent do Render/Vercel).
      - Integradas capturas reais da aplicação (incluindo substituição da imagem principal pela versão limpa sem sobreposições do Snipping Tool) e logótipo oficial.
      - Ativado e publicado via **GitHub Pages**: O site já se encontra 100% online em: `https://GhostFaith.github.io/AZMEUS-website/` (com status HTTP 200 OK).

20. **Estabilização Vertical do Spotlight e Carrossel no Modo Big Picture (Zero Deslocamento)**:
    - **Causa Raiz do Deslocamento da Lista**: A `.bp-spotlight-card` e o container de título `.bp-spotlight-title-container` não possuíam altura rígida no CSS flexbox. Conforme o utilizador navegava entre jogos com logótipos altos (SteamGridDB com até 110px), logótipos em banner curto (30px) ou títulos em texto padrão, o spotlight expandia ou encolhia verticalmente. Por ter `flex: 1` e alinhamento centrado (`align-items: center`), o container pai do carrossel (`.bp-carousel-wrap`) sofria alteração de altura disponível e recalculava a sua posição vertical a cada jogo, fazendo toda a lista de jogos subir e descer (pular) no ecrã.
    - **Resolução Implementada**:
      - Em `styles/pages/bigpicture.css`: Fixada a altura de `.bp-spotlight-card` com `height: 215px; min-height: 215px; max-height: 215px; flex-shrink: 0; box-sizing: border-box; overflow: hidden;`.
      - `.bp-spotlight-meta` recebeu `flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: flex-end; height: 100%;`.
      - `.bp-spotlight-title-container` recebeu altura fixa de 92px (`height: 92px; min-height: 92px; max-height: 92px; flex-shrink: 0; overflow: hidden;`), acomodando logótipos (`max-height: 92px; max-width: 440px; object-fit: contain; object-position: left bottom;`) e títulos de texto (`align-items: flex-end; margin: 0; line-height: 1.15;`) no mesmo espaço delimitado.
      - `.bp-spotlight-desc` recebeu clamp estrito de 2 linhas (`height: 2.7em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-overflow: ellipsis; flex-shrink: 0;`).
      - `.bp-main-stage` e `.bp-carousel-wrap` receberam `min-height: 0;`, garantindo que o espaço vertical do carrossel é matematicamente constante em 100% do tempo.
      - O carrossel de jogos agora permanece absolutamente fixo na sua linha horizontal, sem qualquer salto ou subida da lista ao alternar jogos com logótipos de qualquer proporção.

21. **Diagnóstico da Execução e Recompilação Completa do Binário Release `AZMEUS.exe`**:
    - **Causa da Persistência Relatada pelo Utilizador**: O binário `AZMEUS.exe` na raiz do projeto (apontado pelo atalho na Área de Trabalho) datava de 23/11/2026 14:21 (instância anterior ainda em execução com os assets antigos embutidos). Como o Tauri compila o frontend diretamente dentro do executável `.exe`, as alterações de CSS e JS feitas no disco não eram refletidas no `.exe` sem uma recompilação completa do Cargo.
    - **Ações Realizadas**:
      - `taskkill /f /im AZMEUS.exe` para libertar o arquivo bloqueado pelo Windows.
      - Adicionado `flex: 0 0 215px;` em `.bp-spotlight-card` no CSS para máxima rigidez.
      - Atualizado `build-tauri.bat` para compilar diretamente em modo otimizado `--release` (25 MB vs 255 MB do debug) e copiar para a raiz `AZMEUS.exe` e atualizar o atalho do Desktop.
      - Forçada a re-embutição dos assets estáticos via `build.rs` e recompilação concluída com sucesso (24.97s).
      - Binário verificado: `AZMEUS.exe` (25.6 MB, atualizado em 24/11/2026 03:21:57).

22. **Remoção do Efeito de Brilho/Sombra Artificial Atrás dos Logótipos no Big Picture**:
    - **Causa**: Em `styles/pages/bigpicture.css`, `.bp-spotlight-logo` possuía `filter: drop-shadow(0 6px 20px rgba(0, 0, 0, 0.95)) drop-shadow(0 0 16px rgba(0, 240, 255, 0.35));`. Isso gerava uma auréola ciana/verde difusa e uma mancha escura borrada atrás de logótipos transparentes do SteamGridDB.
    - **Resolução**: Substituído por `filter: none;`, exibindo os logótipos oficiais com renderização 100% nítida e limpa, sem halos ou efeitos secundários.
    - **Compilação**: Recompilado binário Rust em modo release (`AZMEUS.exe`, 25.6 MB, 24/11/2026 03:25:21) e substituído na raiz do projeto.

23. **Correção Definitiva do Rodapé "Save Preferences" nas Definições (Posicionamento & Visibilidade)**:
    - **Diagnóstico da Causa Raiz**:
      1. `.modal-backdrop.fullpage-view .modal-body` herdava `min-height: 0` e possuía `flex: 1` (`flex-basis: 0`), enquanto o container pai `.modal-dialog` tinha `height: auto` e `min-height: calc(100% - 54px)`. Quando a lista de conteúdo ultrapassava a tela (ex: 17 fontes com ~1500px), o flexbox calculava a altura do pai exclusivamente pelo `min-height` da viewport (~700-800px). Como `.modal-body` tinha `overflow: visible`, as fontes excedentes transbordavam visualmente para fora, enquanto `.modal-footer` (`margin-top: auto`) ficava travado nos ~500px iniciais, cortando exatamente no meio da lista das fontes.
      2. O rodapé com "Save Preferences" era exibido incondicionalmente em todas as abas, incluindo "Fontes & Repositórios", "Backup & Restauração" e "Info & Status", onde não há campos de formulário para salvar (fontes e backups possuem ações próprias imediatas).
    - **Resolução Implementada**:
      - Em `styles/modals/modal-base.css`: `.modal-dialog` atualizado para `min-height: calc(100vh - 34px - 54px)` (e `calc(100vh - 54px)` no Big Picture). `.modal-body` reconfigurado para `flex: 1 0 auto; min-height: auto; overflow: visible;`, garantindo que o corpo do modal expanda naturalmente com todo o seu conteúdo e empurre o container sem nenhum colapso flex.
      - Em `styles/modals/modal-base.css`: `.modal-footer` em fullpage agora conta com `position: sticky; bottom: 0; z-index: 30; background: rgba(5, 6, 8, 0.95); backdrop-filter: blur(16px); box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.6);`, ancorando elegantemente na margem inferior do ecrã com estilo cyber escuro.
      - Em `js/modals/settings-modal.js`: Em `switchSettingsTab`, adicionada lógica de visibilidade condicional. O rodapé com "Save Preferences" é automaticamente ocultado (`.classList.add('hidden')`) nas abas "Fontes & Repositórios", "Backup & Restauração", "Info & Status" e "Capas & APIs", sendo exibido estritamente onde há preferências a salvar ("Geral & Diretórios" e "Emuladores").
      - Em `index.html`: Adicionado `id="settings-modal-footer"` para referência semântica.
      - Em `js/modals/settings-modal.js`: Toast de confirmação localizado para Português e Inglês ("Configurações salvas com sucesso! ⚙️" / "Preferences saved successfully! ⚙️").
    - **Validação de Compilação**: Bundle JS compilado via `node scripts/build-js.js` (10.013 linhas, 0 erros sintáticos), `node --check server.js` verificado e binário `AZMEUS.exe` recompilado com sucesso via `build-tauri.bat` em modo release (25.6 MB).

24. **Integração Dinâmica da Hydra Library (Filtro Estrito "Trusted" & Assistente Cloudflare Downloads)**:
    - **Demanda & Blindagem Legal**: Manter o modelo de cliente neutro (100% legal e Safe Harbor DMCA/UE) e permitir à aplicação aceder dinamicamente aos links da biblioteca Hydra (`https://library.hydra.wiki/sources/`), filtrando **estritamente pelas fontes com status "Trusted"** (14 repositórios verificados pela comunidade: FitGirl, SteamRip, Online-Fix, DODI, Free GOG, Redump, ByXatab, Empress, AtopGames, RexaGames, ROMs Português, KaOsKrew, Gamebounty e Tiny-Repacks).
    - **Backend (`server.js`)**:
      - `GET /api/hydra/sources`: Consome a API pública `https://api.hydralibrary.com/sources?status=Trusted` com cache em memória de 10 minutos (`?refresh=true` para forçar recarga imediata) e filtro estrito `status.includes('Trusted')`.
      - `POST /api/sources/detect-downloads`: Inspeciona a pasta de Downloads do utilizador (`os.homedir() + '/Downloads'`) à procura de arquivos manifest `.json` baixados recentemente ou com nome específico, importando e indexando automaticamente para `sources_data/` e `sources.json`.
      - `POST /api/sources`: Trata bloqueios de Cloudflare Turnstile (HTTP 403 em `hydralinks.cloud`), retornando `{ success: false, cloudflare: true, url, suggestedFileName }` com suporte integrado à importação assistida.
    - **Frontend & Interface (`index.html`, `js/modals/settings-modal.js`, `styles/modals/settings-sources.css`, `js/core/app-core.js`, `js/constants/i18n.js`)**:
      - Nova aba nas Definições: `tab-hydra` (`🛡️ Hydra Library (Trusted)`).
      - Renderização dos 14 repositórios em cartões cyber escuros com emblemas de confiabilidade, contagem de jogos, data de sincronização e ações `[ ➕ Adicionar Fonte ]`, `[ 🌐 Abrir Link ]` e `[ 📋 Copiar URL ]`.
      - Assistente Cloudflare: Drawer visual inteligente que permite abrir o link no navegador com 1 clique (`[ 🌐 Abrir e Baixar no Navegador ]`) para validar o desafio anti-bot e, com o botão `[ ⚡ Detetar Automático da Pasta Downloads ]`, importar o `.json` salvo sem nenhuma digitação manual de caminhos.
    - **Validação de Compilação**: Bundle JS compilado via `node scripts/build-js.js` (10.277 linhas, 0 erros sintáticos), `node --check server.js` verificado e endpoint `/api/hydra/sources` testado com sucesso com 14 fontes retornadas.

25. **Sincronização do 1º Release Oficial (`v1.0.0-alpha`) em Todos os Repositórios AZMEUS e no Website**:
    - **Repositório Principal (`GhostFaith/AZMEUS`)**: Atualizada a nota oficial do release `v1.0.0-alpha` (Release ID: `456247693`) com descrição jurídica saneada, enfatizando a arquitetura de cliente neutro e o binário `AZMEUS.exe` (24.44 MB) validado com digest SHA-256.
    - **Repositório do Website (`GhostFaith/AZMEUS-website`)**: Criado o release oficial `v1.0.0-alpha` (Release ID: `456301035`) no GitHub e realizado o upload do binário executável `AZMEUS.exe` diretamente nos assets do release.
    - **Website Local e Espelhos (`website/`)**:
      - Copiados os executáveis `AZMEUS.exe` e `AZMEUS-v1.0.0-alpha.exe` para a raiz da pasta `website/`.
      - Atualizado `website/README.md` com emblemas de release e links de download direto para ambos os repositórios oficiais.
      - Efetuado commit e push limpo das atualizações para a branch `main` de `GhostFaith/AZMEUS-website`.

26. **Diálogo Interativo de Desafio Cloudflare (Confirmação Humana, Auto-Detecção em Tempo Real & Auto-Fecho)**:
    - **Demanda do Utilizador**: Ao adicionar qualquer link protegido por desafio anti-bot (Cloudflare Turnstile), perguntar se o utilizador deseja aceder ao link para passar o desafio; em caso afirmativo, abrir o link, monitorizar a chegada do ficheiro por trás dos panos, importá-lo automaticamente e fechar todas as telas auxiliares ("fechas tudo"), mantendo a ação 100% legítima realizada pelo utilizador.
    - **Backend (`server.js`)**:
      - Adicionado import `const os = require('os');` no topo de `server.js`.
      - Refinamento do endpoint `POST /api/sources/detect-downloads`: ordenação decrescente por data de modificação recente (últimos 30 minutos), correspondência inteligente de prefixo para suportar ficheiros renomeados pelo navegador (ex: `fitgirl (1).json`), e atualização in-place de fontes já cadastradas para prevenir duplicatas.
    - **Frontend & Modal Interativo (`index.html`, `styles/modals/settings-sources.css`, `js/modals/settings-modal.js`, `js/core/app-core.js`, `js/constants/i18n.js`)**:
      - Criado o componente `#cloudflare-challenge-modal` com duas etapas fluidas:
        - **Etapa 1 (Pergunta e Confirmação)**: Apresenta cartão cyber escuro com o nome da fonte, explicação do Turnstile e botões `[ 🚀 Sim, Aceder e Passar Desafio ]` e `[ Cancelar ]`.
        - **Etapa 2 (Escuta em Tempo Real com Radar)**: Ao confirmar, o link abre no navegador externo e o modal passa ao modo de escuta com animação de radar ciano (`.radar-pulse`), barra pulsante e temporizador ao vivo.
      - Polling contínuo a cada 1.2s: Assim que o utilizador passa o Turnstile e o ficheiro `.json` é entregue na pasta `Downloads`, o AZMEUS detecta-o instantaneamente, importa para `sources_data/`, regenera o catálogo, dispara o toast comemorativo de sucesso e **fecha automaticamente o modal de verificação**.
      - Opção de contingência: Botão `[ 📋 Já Copiei o JSON (Colar) ]` para importar do clipboard caso o navegador exiba o JSON em texto em vez de download.
    - **Validação**:
      - Bundle compilado via `node scripts/build-js.js` (10.457 linhas, 0 erros).
      - `node --check server.js` validado e testado com sucesso no servidor ativo na porta 3000.

27. **Resolução da Abertura de Links Externos no Navegador (Eliminação do Bloqueio do WebView2 no Tauri)**:
    - **Diagnóstico da Causa Raiz**: No ambiente desktop Tauri v2 (que utiliza o motor Microsoft Edge WebView2 no Windows), chamadas a `window.open(url, '_blank')` e links `<a target="_blank">` são suprimidas por padrão pelo WebView2. Por isso, o navegador do sistema não abria ao clicar no botão.
    - **Resolução Implementada**:
      - **Backend Node (`server.js`)**: Criado o endpoint `POST /api/open-external-url` que aciona `cmd.exe /c start "" "<url>"` com validação rigorosa de protocolo HTTP/HTTPS, acionando o navegador padrão do Windows de forma nativa.
      - **Backend Tauri Rust (`src-tauri/src/lib.rs`)**: Adicionado o comando nativo `app_open_url` no `invoke_handler` para redundância direta em Rust.
      - **Frontend Centralizado (`js/core/app-core.js`, `js/modals/settings-modal.js`)**:
        - Implementado `GameLinkerApp.prototype.openExternalUrl(url)` com fallback automático em cascata.
        - Substituídas todas as chamadas de `window.open` por `this.openExternalUrl(url)`.
        - Adicionado interceptor de cliques global para todos os links `a[target="_blank"]` e botões de abertura externa.
    - **Validação & Recompilação**:
      - JS compilado via `node scripts/build-js.js` (10.505 linhas, 0 erros).
      - Recompilado binário de produção `AZMEUS.exe` (25.6 MB, release otimizado) via `build-tauri.bat`.
      - Servidor Node reiniciado com a nova rota ativa e aplicação `AZMEUS.exe` em execução.

28. **Auditoria Completa de Botões Mortos, Automação Pós-Download, System Tray, Emuladores, Throttling, HLTB Real, Cloud Saves & Migração Rust**:
    - **Backup em Pasta À Parte**: Criada cópia limpa de segurança em `d:\Code Antigravity\AZMEUS_Backup_2026-11-25` (154 ficheiros fonte, configurações, assets e docs).
    - **Auditoria e Correção de Botões Mortos & Bugs de Frontend**:
      - Substituídas chamadas inexistentes `app.openSettings('sources')` por `app.openSettingsModal('tab-cfg-sources')` / `app.openSourcesModal('tab-hydra')` em `index.html`, `js/views/catalog-view.js`, `js/views/home-view.js` e `js/core/app-core.js`, adicionando também o botão `#btn-open-sources-hub` nas Definições para acesso direto ao `#sources-modal`.
      - Corrigidos `TypeError` em `js/modals/game-details.js` (`this.handleSetupRecomp` -> `this.openRecompSetupModal`), `js/views/home-view.js` (`this.launchInstalledGame` -> `this.launchGame(item.id)` e desbloqueio de `[data-action="toggle-fav"]` na lista), e `js/views/bigpicture-view.js` (`this.pauseDirectDownload`/`resumeDirectDownload` -> `this.pauseDownload`/`resumeDownload`).
      - Corrigido `#btn-reset-filters` duplicado no estado vazio do catálogo (`#btn-empty-reset-filters`), erro de mapeamento `en` vs `en-US` em `js/modals/settings-modal.js`, abas Capas & APIs lendo/exibindo no `#settings-modal` (`#cfg-api-test-result`), atalho `/` ignorado dentro de inputs, `Escape` e comando `B` fechando qualquer modal aberto, e manipulação segura de `fav_*` na Biblioteca.
      - Eliminado risco de escape de barras invertidas do Windows e aspas em `onclick="..."` em `js/views/downloads-view.js` (`data-action="open-folder"`) e `js/modals/game-details.js` (`data-uri`, `data-secret-desc`, `this.value`).
      - Ligados `#profile-ach-filter-pills` (Todas/Desbloqueadas/Bloqueadas) e `#btn-sync-save-cloud` + corrigidos payloads de `/api/saves/list`, `/api/saves/backup` e `/api/saves/restore` em `js/modals/profiles-modal.js` e `js/modals/game-details.js`.
    - **Automação Pós-Download & Discord RPC**:
      - Adicionado `POST /api/post-download/inspect` e `inspectGameFolderArtifacts()` + escape seguro PowerShell/7-Zip em `server.js`.
      - Em `js/services/downloads.js` e `js/views/downloads-view.js`, downloads concluídos disparam extração automática (se `autoExtract`), mostram botões contextuais (`📦 Extrair`, `💿 Montar ISO`, `🔗 Vincular`, `📁 Abrir Pasta`) e vinculam automaticamente `.exe`/ROMs na Biblioteca.
      - Adicionado `POST /api/discord/presence` em `server.js`, disparado por `launchGame()` e limpo em `killGame()` / `game://session-ended`.
    - **System Tray, `closeOnLaunch` & Temas Visuais**:
      - Habilitada feature `tray-icon` no `src-tauri/Cargo.toml` e implementado `TrayIconBuilder` + comandos `app_hide_to_tray` e `app_show_from_tray` em `src-tauri/src/lib.rs`, com ocultação/restauração automática quando `settings.closeOnLaunch` está ativo.
      - Adicionados temas reais (`oled`, `obsidian`, `neon-violet`) em `styles/base/variables.css`, `index.html` e `applyTheme()` em `js/core/app-core.js`.
    - **Emuladores (Auto-Deteção, Presets & Runner de ROMs/ISOs)**:
      - Adicionado `GET /api/emulators/detect` em `server.js` e UI de presets/auto-deteção em `#tab-cfg-emulators` (`#btn-detect-emulators`, `#btn-apply-emu-presets`, `cfg-emu-args-*`).
      - `launchGame()` em `js/core/app-core.js`, `server.js` e `src-tauri/src/lib.rs` deteta ROMs/ISOs e executa automaticamente o emulador configurado com os respetivos argumentos CLI.
    - **Bandwidth Throttling & HowLongToBeat Real**:
      - Limites `maxDownloadKBps` e `maxUploadKBps` aplicados em tempo real no WebTorrent (`throttleDownload`/`throttleUpload`), no stream DDL de `server.js` e no loop `reqwest` de `src-tauri/src/lib.rs`.
      - Substituído mock de hash em `getHowLongToBeatData()` por consulta real ao endpoint `/api/search/site/init` + `/api/search/site` do HowLongToBeat com cache persistente em `hltb_cache.json`.
    - **Cloud Saves Multi-Provedor (Google Drive / OneDrive / Pasta Personalizada)**:
      - `/api/saves/cloud/*` suporta auto-deteção de Google Drive / OneDrive ou pasta personalizada (`#input-cloud-sync-folder`), sincronização bi-direcional (`pushed`/`pulled`) e abertura direta da pasta de snapshots (`#btn-cloud-open-folder`).
    - **Migração Rust (`ADR-002`)**:
      - Adicionado comando nativo `fetch_game_cover` em `src-tauri/src/lib.rs` (SteamGridDB + fallback Steam Store) com fallback automático em `js/services/api.js`.

29. **Correções de HLTB, Cancelamento de Torrents, Seeding / "Nunca Semear", Importação JSON e Big Picture Home + Comando**:
    - **HLTB sem estado antigo (`js/modals/game-details.js`)**: Ao abrir um jogo em `#game-modal`, `#modal-hltb-bar` é ocultado e limpo imediatamente antes da requisição, e respostas assíncronas antigas são ignoradas se `activeModalGame.id` já tiver mudado.
    - **Cancelamento de Torrents & Indicador de Seeding / "Nunca Semear" (`server.js`, `js/services/downloads.js`, `js/views/downloads-view.js`, `index.html`, `js/modals/settings-modal.js`, `js/storage/storage.js`)**:
      - Em `server.js`: Adicionados `activeTorrentInstances` e `cancelledTorrentKeys` para localizar e destruir instâncias WebTorrent tanto por `taskId` quanto por `infoHash` ou `uri`, impedindo callbacks tardios de ressuscitar torrents cancelados; adicionada proteção de tombstone (5s) em `pollTorrents()`.
      - Adicionado estado explícito `seeding` (`🌱 Semeando (↑ X MB/s)`) com bytes enviados, botão `[ ⏹️ Parar Seeding ]` (`/api/torrent/stop-seeding`) e checkbox **Nunca semear torrents após concluir (`#cfg-never-seed`)** nas Definições.
    - **Importação de Ficheiros `.json` Válidos (`server.js`, `js/core/app-core.js`, `index.html`)**:
      - Corrigido desencontro em `POST /api/sources/import` que lia apenas `body.content` enquanto o frontend enviava `{ jsonText, name }` (`body.content ?? body.jsonText ?? body.data`), adicionada remoção de UTF-8 BOM (`\uFEFF`), suporte a chaves `data`/`list`/`torrents` em `extractDownloadsFromRawJson()`, reset de `#file-input` após leitura e atalho direto `[ 📁 Importar .JSON ]` (`#btn-cfg-import-json`) nas Definições.
    - **Modo Big Picture: Home, Filtros, Logos Proporcionais & Navegação Total por Comando (`index.html`, `styles/pages/bigpicture.css`, `js/views/bigpicture-view.js`, `js/components/gamepad.js`)**:
      - Criada a aba padrão **`🏠 Início`** (`data-cat="home"`) com duas prateleiras horizontais: **📚 Os Meus Jogos** em cima e **🔥 Jogos em Destaque** em baixo.
      - Adicionados filtros inline (`#bp-filter-platform`, `#bp-filter-type`, `#bp-filter-sort`, `#bp-filter-reset`) combináveis com a pesquisa/OSK.
      - Logótipos compactos/quadrados (ex: Zelda) detetam proporção `< 1.95` no `onload` e exibem emblema ampliado (`98px`) ao lado do título legível (`.bp-logo-emblem` + `.bp-title-beside-emblem`), mantendo wordmarks largas (ex: Mirror's Edge Catalyst) em tela limpa.
      - Implementada navegação por zonas no comando (`navigateBigPictureZone` / `activateBigPictureFocusedElement` / `backBigPictureZone`) cobrindo Topbar (Pesquisa, Downloads, Definições, Perfil, Sair), Categorias, Filtros, Prateleiras/Carrossel, Ações do Spotlight e todos os modais.

30. **Importação Multi-JSON, Remoção Total de Recomendações, Art Picker SteamGridDB, Home Cards, HLTB Loading & Big Picture Renovado**:
    - **Importação Múltipla de JSONs (`index.html`, `js/core/app-core.js`, `js/modals/settings-modal.js`)**: `#file-input` ganhou `multiple`, e `processUploadedFiles()` importa vários `.json` de uma só vez (via seletor ou drag-and-drop) com refresh único de catálogo e toast consolidado.
    - **Zero Fontes Recomendadas (`index.html`, `js/constants/platforms.js`, `js/views/catalog-view.js`, `js/views/home-view.js`, `js/modals/settings-modal.js`, `js/core/app-core.js`)**: Removidas completamente as abas `#tab-suggestions`, `#tab-hydra` ("Hydra Hub"), lista `RECOMMENDED_SOURCES` e botões de adição recomendada; o utilizador adiciona apenas URLs próprias ou ficheiros `.json`.
    - **Test Connection com Campo em Branco (`server.js`, `js/services/api.js`, `index.html`)**: `/api/config/test` testa automaticamente com a chave padrão integrada quando o input está vazio (`usedDefault: true`) e exibe dica explícita nas definições de API SteamGridDB.
    - **Exportação de Backup com Escolha de Pasta (`server.js`, `js/storage/storage.js`)**: `exportBackup()` abre diálogo nativo Windows (`GET /api/dialog/save-file` -> `POST /api/backup/export-to-path`) para o utilizador escolher o destino e mostra o caminho exato no toast de confirmação.
    - **HLTB Visível em Carregamento (`styles/components/hltb.css`, `js/modals/game-details.js`)**: `#modal-hltb-bar` mantém-se visível desde a abertura do modal com animação `.is-loading` (`⏳ ...`) antes de preencher valores ou `N/D`.
    - **Cards do Menu Home & Bug PC Recomp (`js/views/home-view.js`, `styles/pages/home.css`, `styles/modals/game-details.css`)**: Alinhado layout em grelha dos cards da Home (pílulas compactas sem quebras de linha, títulos 2 linhas, ações alinhadas) e corrigido `.modal-recomp-highlight-card.hidden { display: none !important; }` para não surgir em jogos sem Recomp.
    - **Definições por Jogo + Seletor de Arte SteamGridDB (`server.js`, `index.html`, `js/modals/game-details.js`, `js/modals/local-game-modal.js`, `styles/modals/game-details.css`)**: A página do jogo inclui `Configurar`, `Abrir Pasta`, resumo do executável/pasta/download e gaveta interativa para escolher Capa (Grid), Banner (Hero) e Logótipo a partir de todas as opções do SteamGridDB (`/api/steamgrid/assets` e `/api/steamgrid/select`).
    - **Big Picture Início (`index.html`, `styles/pages/bigpicture.css`, `js/views/bigpicture-view.js`)**: No `🏠 Início`, a fila superior mostra **Os Meus Jogos** ordenados por recentemente jogados (`last_played_at`), e logo abaixo fica o carrossel horizontal grande centrado no ecrã para **Jogos em Destaque**, acessível carregando Para Baixo no comando/teclado.

31. **Correções de UX, Modal Personalizado, Disney/Pixar Matching, Apagar Todas as Fontes & Centralização Big Picture**:
    - **Gestor Importar / Colar JSON & Progresso Multi-Ficheiro (`styles/modals/modal-base.css`, `styles/modals/recomp-setup.css`, `styles/modals/settings-sources.css`, `index.html`, `js/modals/settings-modal.js`, `js/core/app-core.js`)**: Corrigida sobreposição (`z-index: 100010`/`100020`), estado explícito de separadores em `openSourcesModal()`, CSS sintático em `recomp-setup.css` e barra de progresso em tempo real (`#upload-status` e `#cfg-upload-status`) para importação múltipla de `.json` tanto nas Definições quanto no modal dedicado.
    - **Confirmações Temáticas AZMEUS (`index.html`, `styles/modals/modal-base.css`, `js/components/toast.js`, `js/modals/profiles-modal.js`, `js/services/downloads.js`, `js/storage/storage.js`, `js/modals/settings-modal.js`)**: Criado `#azmeus-confirm-modal` via `showConfirmModal()` e removidas todas as chamadas nativas `confirm()` (`localhost:3000 says`).
    - **Botão "Apagar Todas as Fontes" (`index.html`, `js/modals/settings-modal.js`, `js/core/app-core.js`, `server.js`)**: Adicionado `#btn-cfg-delete-all-sources` ao lado de Sincronizar Tudo com confirmação Sim/Não personalizada e rota `DELETE /api/sources`.
    - **Correspondência Disney / Pixar no SteamGridDB (`server.js`)**: Adicionados `stripStudioPrefixForArt()`, `buildArtSearchQueries()`, `scoreArtCandidateName()` e `searchSteamStoreAppId()` para priorizar o título real do jogo (ex: *Ratatouille*, *WALL-E*) e rejeitar correspondências falsas por estúdio (ex: *Brave*), além de limpeza de entradas erradas em cache.
    - **Persistência Completa de Artes Personalizadas & Big Picture Home Final (`server.js`, `src-tauri/src/lib.rs`, `js/services/api.js`, `js/core/app-core.js`, `js/modals/game-details.js`, `styles/pages/bigpicture.css`)**:
      - Adicionado `GET /api/logos/cache` em `server.js`, campo `logo_url` na struct `Installation` em `lib.rs`, e pré-carregamento unificado de `covers`/`heroes`/`logos` antes de `loadData()` com `applyClientArtOverrides()` + `saveInstallation()` para persistir alterações após fechar e reabrir a app.
      - No Big Picture `🏠 Início`, a fila ativa ocupa o mesmo tamanho (`220px`, `scale(1.16)`) e posição central exata da aba `Em Destaque`, enquanto a fila inativa (`112px`) recua para trás (`z-index: 5`) com filtro de desvanecimento radial forte (`radial-gradient`) para nunca atrapalhar texto nem logótipo.
    - **Modal Dedicado Change Art com Botão Salvar & Embedding Tauri (`index.html`, `styles/modals/game-details.css`, `js/modals/game-details.js`, `server.js`, `src-tauri/build.rs`)**: Alterado Change Art para modal centrado (`#artwork-picker-modal`) com pré-seleção em separadores e botão **💾 Salvar Alterações**; corrigido `ReferenceError: loadLibrary is not defined` em `POST /api/steamgrid/select` (`getLibraryInstallations()`); e adicionadas diretivas `cargo:rerun-if-changed` em `src-tauri/build.rs` para re-embutir sempre o frontend atualizado no `AZMEUS.exe`.

32. **Correção do Ecrã Branco no Arranque, Abertura Instantânea do Perfil, Google Drive Multi-Contas para Saves, Redesign Base (VILauncher-Inspired) & Correção de Cortes no Big Picture**:
    - **Eliminação do Ecrã Branco no Arranque**:
      - `src-tauri/tauri.conf.json`: Adicionado `"backgroundColor": "#050608"` na janela principal do WebView2.
      - `index.html`: CSS crítico escuro inline no `<head>`, carregamento não-bloqueante de Google Fonts (`media="print"` + `onload`), e watchdog de recuperação após 8s.
      - `server.js`: Adicionado `GET /api/health`; `server.listen()` agora vincula a porta 3000 imediatamente enquanto `ensureCombinedDataReadyOnBoot()` corre de forma assíncrona via `setImmediate` + `bootReadyPromise`.
      - `src-tauri/src/lib.rs`: Fallback para caminhos padrão do Node no Windows (`C:\Program Files\nodejs\node.exe`) e logging de erro em stderr.
      - `js/constants/platforms.js` & `js/core/app-core.js`: Timeout `AbortController` de 15s em `apiFetch()`, chamadas de boot paralelizadas com `Promise.allSettled`, `try/catch/finally` garantindo `finishSplashScreen()`, e failsafe de 5.5s na splash screen.
    - **Abertura Instantânea do Perfil (<2ms)**:
      - `js/modals/profiles-modal.js`: Separado `initProfilesEngine()` em `bindProfilesListeners()` (guardado contra duplicação) e `refreshProfilesData()`; `openProfilesModal()` mostra o modal imediatamente com dados em cache (~1.4ms em Edge CDP) enquanto `refreshAuthUI()`, `refreshCloudUI()` e `/api/game-achievements/summary?fast=1` atualizam em segundo plano sem bloquear.
      - `server.js`: `/api/game-achievements/summary` otimizado com cache de 5 minutos, concorrência limitada (4), modo `?fast=1` local-first com enriquecimento assíncrono (~28ms) e `computeSavesBytes()` em cache.
    - **Google Drive Multi-Contas para Saves (`server.js`, `index.html`, `styles/modals/cloud-saves.css`, `js/modals/profiles-modal.js`, `js/modals/game-details.js`, `js/core/app-core.js`, `.gitignore`)**:
      - Fluxo OAuth 2.0 PKCE + REST API v3 (`/api/cloud/gdrive/oauth/start|callback|poll`) com tokens encriptados AES-256-GCM em `cloud_accounts.json`, renovação automática de `refresh_token`, e revogação ao desconectar.
      - Suporte completo a **uma ou múltiplas contas** (Google Drive OAuth e/ou pastas locais Cloud), definição de conta padrão, associação por jogo (`save_mappings.json` com paths portáteis `%APPDATA%`/`%DOCUMENTS%`), e desconexão individual sem apagar ficheiros remotos.
      - Proteções para saves: bloqueio quando o jogo está em execução, backup automático `pre_restore_*.zip` antes de restaurar, verificação e deduplicação por **SHA-256**, deteção e resolução de conflitos (`keep_both` / `use_local` / `use_cloud`), exclusão de ficheiros temporários (`*.log`, `*.tmp`, `Cache/`, `CrashDumps/`), verificação de quota Drive, fixação de marcos (`📌`), fila offline (`pending_cloud_sync.json`) e `autoSyncOnExit`.
    - **Redesign Base Inspirado no VILauncher (Preservando 100% das Cores, Features, Imagens e Informação)**:
      - `styles/base/variables.css`, `styles/layout/sidebar.css`, `styles/layout/topbar.css`, `index.html`, `js/views/library-view.js`, `js/storage/storage.js`: Barra lateral refinada (`268px`) com lista rápida pesquisável da Biblioteca (`#sidebar-library-list`), topbar compacta de `62px`, e separadores com sublinhado ciano em Perfis e Definições.
      - `index.html`, `styles/modals/game-details.css`, `js/modals/game-details.js`: Página de Detalhes do Jogo reorganizada com Hero Showcase atmosférico, thumbnail de capa, barra horizontal de métricas chave, separadores em sublinhado (`Overview & Fontes`, `Cloud Saves`, `Conquistas`, `Definições & Pasta`) e grelha de 2 colunas no Overview.
    - **Correção Visual no Modo Big Picture (`styles/layout/topbar.css`, `styles/pages/bigpicture.css`, `js/views/bigpicture-view.js`)**:
      - Removida regra duplicada em `topbar.css`; `overflow-x: clip; overflow-y: visible;` nas faixas do carrossel com padding vertical seguro (`40px 0 34px`), dimensionamento responsivo `clamp(156px, min(13.2vw, 24.5vh), 228px)` e media query para `max-height: 820px`. Verificado em Edge headless CDP a `1280x820` e `1920x1080` com `clippedTop: false` e `clippedBottom: false` e `0` erros JS.
  - [x] **33. Release Alpha 1.0.0: Drive `Azmeus/Saves/<Jogo>`, Hero Limpo, Descompactador Nativo `.PKG` e Navegação Lateral**:
    - **Google Drive & Pastas Cloud (`server.js`, `index.html`, `js/modals/profiles-modal.js`, `js/core/app-core.js`)**:
      - Criada hierarquia automática `Azmeus/Saves/<Nome do jogo>/<Ficheiros Save>` tanto via Google Drive API v3 (`ensureAzmeusSavesRoot`, `gdriveEnsureNestedFolder`, `gdriveCollectFolderFiles`) como via pastas cloud locais (`resolveCloudSyncTarget`).
      - `syncGameWithAccount` sincroniza diretamente os ficheiros reais de save (preservando subpastas, excluindo `.log`/`.tmp`/caches quando configurado, com hashing por ficheiro + árvore SHA-256, deteção de conflitos e cópia `_pre_restore`), com fallback para snapshots `.zip`.
      - UX de `#tab-profile-cloud` atualizada para `🔑 Iniciar Sessão Google & Conectar Drive`.
    - **Detalhes do Jogo Hero Limpo (`index.html`, `styles/modals/game-details.css`, `js/modals/game-details.js`)**:
      - Removida a capa vertical duplicada (`#modal-hero-cover-thumb` / `.gd-hero-thumb-wrap`) deixando apenas o logotipo/título e banner wide com altura reduzida (`min-height: 255px; max-height: 295px`) para evitar cortes verticais.
    - **Descompactador Nativo de `.PKG` PS4 no Install Recomp (`scripts/pkg-unpacker.js`, `server.js`, `index.html`, `styles/modals/recomp-setup.css`, `js/modals/recomp-modal.js`, `js/modals/local-game-modal.js`)**:
      - Implementado descompactador `.pkg` em Node.js puro baseado em `Muggle345/PKGInstall` (RSA-PKCS1 com `FakeKeyset` / `PkgDerivedKey3Keyset`, AES-128-CBC, HMAC-SHA256, AES-128-XTS por setor PFS e descompressão PFSC zlib) com rotas `/api/pkg/inspect`, `/api/pkg/unpack` e `/api/pkg/status`.
      - Adicionado botão `📦 Tem um ficheiro .PKG? Descompactar PKG` e painel `#recomp-pkg-panel` dentro de `#recomp-setup-modal` com progresso em tempo real e botão direto `✅ Usar Pasta no Recomp`.
    - **Correção de Navegação da Library Lateral (`js/modals/game-details.js`, `js/views/library-view.js`)**:
      - Clicar num jogo da barra lateral (`#sidebar-library-list`) fecha automaticamente `#profiles-modal`, `#settings-modal` e `#downloads-modal` e abre `#game-modal` (inclusive sintetizando jogos locais não indexados no catálogo).
    - **Proteção Legal & Higiene de Repositório GitHub (`LEGAL.md`, `LICENSE`, `SECURITY.md`, `src-tauri/Cargo.toml`, `.gitignore`, `config.example.json`, `scripts/pkg-unpacker.js`, `server.js`)**:
      - Criados `LEGAL.md` (cliente neutro, Safe Harbor DMCA/UE, DMCA § 1201, Fair Use nominativo e procedimento de notificação/takedown), `LICENSE` (MIT License, espelhada em `src-tauri/Cargo.toml`), `SECURITY.md` e `config.example.json`.
      - Limpo `sources.json` para `[]`, removidos `sources.json` e `config.json` do rastreamento Git (`git rm --cached`) e adicionados juntamente com `pkg_keys.json` ao `.gitignore`.
      - Removido o endpoint `/api/hydra/sources` e referências residuais a `api.hydralibrary.com`, `library.hydra.wiki` e `hydralinks.cloud` em `server.js`, `js/constants/i18n.js`, `js/core/app-core.js` e `js/modals/settings-modal.js`, além de reforçada a lista `blockedPrefixesOrFiles` do servidor estático.
      - Removidas chaves RSA embutidas de `scripts/pkg-unpacker.js` (carregamento apenas via `pkg_keys.json` local ou variáveis de ambiente) e removida a chave API SteamGridDB embutida de `server.js`, `index.html`, `js/` e `docs/architecture/ADR-002-DIRETRIZ-E-MIGRACAO-NODEJS.md`.

---

## 3. Files Modified & Created

### Created:
- `LEGAL.md`, `LICENSE`, `SECURITY.md`, `config.example.json`
- `styles/base/variables.css`, `styles/base/reset.css`
- `styles/layout/titlebar.css`, `styles/layout/main-layout.css`, `styles/layout/sidebar.css`, `styles/layout/topbar.css`
- `styles/components/buttons.css`, `styles/components/badges.css`, `styles/components/inputs.css`, `styles/components/cards.css`, `styles/components/table.css`, `styles/components/empty-state.css`, `styles/components/batch-bar.css`, `styles/components/pagination.css`, `styles/components/toasts.css`, `styles/components/hltb.css`
- `styles/modals/modal-base.css`, `styles/modals/game-details.css`, `styles/modals/recomp-setup.css`, `styles/modals/scan-games.css`, `styles/modals/settings-sources.css`, `styles/modals/cloud-saves.css`, `styles/modals/profiles.css`
- `styles/pages/splash.css`, `styles/pages/catalog.css`, `styles/pages/home.css`, `styles/pages/library.css`, `styles/pages/downloads.css`, `styles/pages/bigpicture.css`
- `styles/main.css`
- `js/constants/platforms.js`, `js/constants/i18n.js`
- `js/core/app-core.js`
- `js/utils/dom.js`, `js/utils/formatters.js`, `js/utils/titles.js`
- `js/services/api.js`, `js/services/downloads.js`
- `js/storage/storage.js`
- `js/components/toast.js`, `js/components/gamepad.js`
- `js/views/home-view.js`, `js/views/catalog-view.js`, `js/views/library-view.js`, `js/views/downloads-view.js`, `js/views/bigpicture-view.js`
- `js/modals/game-details.js`, `js/modals/settings-modal.js`, `js/modals/profiles-modal.js`, `js/modals/scan-games.js`, `js/modals/recomp-modal.js`, `js/modals/local-game-modal.js`
- `scripts/build-js.js`, `scripts/modularize-js.js`, `scripts/pkg-unpacker.js`
- `docs/ai-context/architecture.md`, `docs/ai-context/database.md`, `docs/ai-context/systems.md`, `docs/ai-context/known-issues.md`, `docs/ai-context/decisions.md`, `docs/ai-context/code-organization.md`
- `AGENTS.md`, `TASK_CONTEXT.md`

### Modified:
- `style.css` (Clean forwarder importing `styles/main.css`)
- `app.js` (Assembled cleanly from `js/` modules via `scripts/build-js.js`)
- `index.html` (Linked `styles/main.css`, validated zero duplicate IDs)
- `package.json` (Updated build script to run `node scripts/build-js.js`)
- `server.js` (Hardened streaming and WebTorrent engines)

---

## 4. Known Issues & Operational Notes
- **MinGW `windres` Path Space Bug**: When building Tauri with MinGW on Windows, `build-tauri.bat` maps a temporary `subst X:` virtual drive to bypass GNU `windres` space bugs.
- **PowerShell Script Policy**: Run `node scripts/build-js.js` or `cmd.exe /c "npm run build"` to avoid `npm.ps1` execution policy restrictions.
- **Local Git Policy**: Local desktop repository; no remote GitHub actions or pushes.

---

## 5. Token Efficiency & Context Management Protocol
1. **Always Read `TASK_CONTEXT.md` First**: Never scan or read random source files blindly; consult this document first for the current status.
2. **Never Read Bundles**: Strictly avoid reading `app.js` or `style.css`. Always read modular sources under `js/` and `styles/`.
3. **Range-Limited File Reads**: Always specify `StartLine` and `EndLine` (under 100-150 lines per read) or use regex/Select-String.
4. **Mandatory State Update**: Update `TASK_CONTEXT.md` whenever completing any task, bug fix, or feature.
5. **Dense Documentation**: Keep `docs/ai-context/` high-density and modular so future sessions load only relevant sub-domains.

---

## 6. Next Planned Tasks
1. **Rebuild Release Binary (`AZMEUS.exe`)**: Run `.\build-tauri.bat` when ready to package the updated frontend, `tauri.conf.json`, and `lib.rs` into the desktop `.exe`.
2. **Full Node.js Sidecar Retirement (`ADR-002` Final Phase)**: Progressively migrate remaining WebTorrent/source scraping routes if moving to pure Rust P2P (`librqbit` or standalone sidecar).
3. **Interactive UI & Gamepad Regression Smoke Check**: Manual playthrough testing across Big Picture + Tray + Google Drive OAuth save sync + Emulator ROMs.

---

## 7. Auditoria Funcional & Blindagem de Segurança (2026-12-02)
- **Correções de Bugs**:
  - `server.js` (`/api/library/save`): Geração automática de `id` quando ausente na criação de uma instalação e retorno do registo `savedItem` real.
  - `js/utils/dom.js`: Proteção contra `null`/`undefined` em `normalizeText` e `extractTags`; `highlightText` reescrito para aplicar `escapeHtml` por segmento sem corromper entidades HTML (`&amp;`, `&lt;`, etc.).
  - `js/storage/storage.js`: Escape HTML de `src.id` e `src.name` no seletor de fontes (`#source-filter`).
- **Blindagem de Segurança**:
  - `server.js`: Bind estrito a `127.0.0.1`, remoção de CORS wildcard (`*`) substituído por allowlist de origens locais/Tauri e bloqueio (403) de pedidos cross-origin mutantes; limite de 32MB em `readBodyJson()`.
  - `server.js`: Normalização de caminhos estáticos via `path.resolve`/`path.relative` antes da blocklist (bloqueando bypass `/./server.js`, dotfiles e `oauth_config.json`, `backups/`, `downloads/`, `sources_data/`, `src-tauri/`).
  - `server.js`: Eliminação de injeção de comandos em `extractArchiveAsync`, `mountIsoAsync`, `dismountIsoAsync` e `--open` usando `execFile` + variáveis de ambiente (`$env:AZ_SRC`, `$env:AZ_DEST`, `$env:AZ_ISO`) sem shell `cmd.exe`.
  - `server.js`: Correção de Reflected XSS no callback OAuth do Google Drive, remoção da chave `steamgridApiKey` em texto limpo do `GET /api/config` + allowlist em `POST /api/config`, `crypto.timingSafeEqual` no login, validação de extensão `.json`/caminhos em `/api/backup/export-to-path` e bloqueio de UNC/System32 em `/api/post-download/run-installer`.
- **2ª Volta de Auditoria & Blindagem**:
  - `js/modals/profiles-modal.js` & `server.js` (`/api/auth/accounts`, `/api/auth/switch`): Corrigido bug onde `switchAuthAccount` enviava `{ userId }` mas o servidor lia apenas `accountId || id`; enriquecido `/api/auth/accounts` com `name`, `level` e `xp` do perfil; escapado `acc.avatar` e `acc.id` via `data-acc-id`.
  - `js/views/downloads-view.js`: Escapados `task.path` e `task.error` com `escapeHtml()`.
  - `server.js`: Eliminados os restantes `exec()` vulneráveis a injeção (`getChildProcessesWindows`, `isProcessRunningInWorkingDir`, `killProcessTreeWindows` com validação estrita de PID inteiro, `createLocalSaveZip`, `/api/saves/restore`, `runCompanionTick` e extração Recomp via `execFile` + `$env:...`).
  - `server.js`: Proteção anti-SSRF (`isSafeExternalHttpUrl`) em `POST /api/sources`, `POST /api/sources/:id/sync` e `POST /api/download/start` (bloqueio de esquemas não-HTTP/S, loopback e IPs privados/link-local, além de bloqueio de `destDir` UNC).
- **Cloud Saves Cross-Device & Ciclo Completo (App + Companion)** (`2026-12-02`):
  - `server.js` (`syncGameWithAccount`): Normalização canónica do nome da pasta no Google Drive + pesquisa de pasta existente por título canónico/case-insensitive para unir dispositivos com `installationId` diferentes; recuperação automática de `portableSavePath` a partir de `_azmeus_manifest.json` remoto quando o novo PC ainda não tem pasta de save local.
  - `server.js` (`runCompanionTick` / `companionSyncGameSave`): Intervalo reduzido de `15s` para `4s`; pull automático de saves ao detetar início do jogo fora do launcher e push automático ao fechar (mesmo com `autoSyncOnExit` por omissão `true`).
  - `js/core/app-core.js`: Adicionado `autoSyncGameSaveBeforeLaunch(inst)` antes de iniciar qualquer jogo em `launchGame` (Tauri e Node); corrigido `autoSyncGameSaveOnExit` para respeitar o default `true` e adicionada deteção de encerramento de jogo no monitor Node (`checkStatus`) para disparar o upload automático ao fechar.
- **Conta Google Exclusiva & Sync de Estado no Drive** (`2026-12-02`):
  - `index.html` & `js/modals/profiles-modal.js`: Menu de conta convertido para login exclusivo via Google OAuth2 (`#btn-google-account-login`), com explicação de arquitetura sem servidor externo e checkbox `#chk-google-auth-use-saves` para usar a mesma conta nos Cloud Saves.
  - `server.js` (`syncAccountStateWithDrive`, `POST /api/auth/google/sync`) & `js/core/app-core.js` (`syncGoogleAccountWithDrive`): Sincroniza `Azmeus/azmeus_account_state.json` no Google Drive ao abrir a app e ao guardar preferências (merge inteligente de perfil/XP/conquistas, preferências, biblioteca e fontes).
- **Refinamentos de Conta Google, `appDataFolder`, Personalização & Toast DDL 404** (`2026-12-03`):
  - `server.js`, `index.html`, `js/modals/profiles-modal.js`: Estado da conta movido para a pasta oculta `appDataFolder` do Google Drive (com fallback para `Azmeus/` em tokens antigos) + aviso transparente na UI; botão `Apagar Dados do Drive` com modal de confirmação dupla exigindo `<username>_delete_data` (`DELETE /api/auth/google/account-data`).
  - `js/modals/profiles-modal.js` & `server.js` (`PUT /api/profiles/:id`): Suporte completo para personalizar nickname e avatar mesmo em contas Google (usando Google por omissão e preservando/sincronizando personalizações no Drive).
  - `js/core/app-core.js`, `js/storage/storage.js`, `js/views/library-view.js`: Debounce `scheduleGoogleAccountPush()` em alterações de favoritos/biblioteca, flag offline `azmeus_account_dirty`, auto-sync de fontes recém-importadas (`newSourceIds`) e badge `☁️ Na Nuvem` para jogos `cloud_only`.
  - `server.js` & `js/services/downloads.js`: Mensagem explícita para HTTP 404/410 em downloads diretos (DDL) e toast automático imediato quando o ficheiro não existe na fonte.
- **Deduplicação `&`/`and`, Match de Capas & Card Imediato de Torrent** (`2026-12-03`):
  - `js/utils/titles.js`: `canonicalGameKey` normaliza `&` → `and`, acentos e apóstrofos (`'s`), unificando variantes como `Ratchet & Clank` e `Ratchet and Clank` num único card.
  - `server.js` (`buildArtSearchQueries`, `scoreArtCandidateName`): Gera variantes `&` e `and` na busca SteamGridDB/Steam Store e exige >= 60% de sobreposição de tokens principais com maior penalização de diferença de tamanho para evitar capas erradas.
  - `js/services/downloads.js` & `js/views/downloads-view.js`: Ao iniciar um torrent (`startTorrentDownload`), injeta imediatamente um card otimista com estado `connecting` (`🔍 A procurar torrent...` + barra indeterminada + mensagem de DHT/Trackers), evitando a lista de downloads vazia enquanto o WebTorrent procura peers.
- **Sincronização Exata e Bidirecional de Fontes no Google Drive** (`2026-12-03`):
  - `server.js` (`syncAccountStateWithDrive`, endpoints `/api/sources*`): Rastreia `sourcesUpdatedAt` em `config.json` e `azmeus_account_state.json`. Em `mode === 'startup'`, quando o estado remoto for mais recente, espelha exatamente a lista de fontes externas (removendo ficheiros locais de fontes apagadas noutro PC, atualizando `enabled`/`name` e enfileirando `newSourceIds` para download automático).
  - `js/modals/settings-modal.js`: Dispara `scheduleGoogleAccountPush()` após adicionar, alternar ou apagar fontes para manter a Drive sincronizada em tempo real.
- **Correção do Erro 400 `Missing response_type` no Login Google** (`2026-12-03`):
  - `server.js` (`/api/open-external-url`) & `src-tauri/src/lib.rs` (`app_open_url`): Substituído `rundll32.exe url.dll,FileProtocolHandler` (que truncava URLs longos / parâmetros `&` do OAuth2 no Windows) por `powershell -NoProfile -NonInteractive -Command "Start-Process -FilePath $env:AZ_URL"`.
- **Upload de Avatar por Ficheiro, Atualização Direta da Conta & Conquistas Secretas** (`2026-12-03`):
  - `index.html` & `js/modals/profiles-modal.js`: Adicionado seletor de ficheiro de imagem (`#btn-pick-profile-avatar-file`) com redimensionamento em `<canvas>` 256x256 WebP Data URL; `refreshProfilesData` e `renderProfileOverviewUI` agora atualizam imediatamente `this.activeProfile`, nome, avatar (incluindo `data:image/`) e UI da página de conta.
  - `js/modals/game-details.js`: `revealSecretAchievement(this)` agora revela tanto o título real (`data-secret-title`) quanto a descrição (`data-secret-desc`) e remove `is-secret`.
  - `server.js` (`resolveSteamAppId`): Passou a usar `cleanTitleForSearch` + `searchSteamStoreAppId` para resolver conquistas mesmo em títulos com tags de repack/versão/edição.
  - `server.js` (`DELETE /api/auth/accounts/:id`) & `js/modals/profiles-modal.js`: Adicionado botão `🗑️` por conta em `#profiles-grid-list` para remover contas associadas no dispositivo uma a uma (`removeAuthAccount`), e corrigido toast de `switchAuthAccount`.
- **Correção de Email no Perfil, Conquistas Non-Steam/Recomp & Paridade PT/EN** (`2026-12-03`):
  - `server.js` (`GET /api/profiles`) & `js/modals/profiles-modal.js`: Corrigido `refreshAuthUI` (`curData.account` em vez de `curData.user`) e enriquecimento de `email` para exibir o email real da conta Google em vez de `jogador@azmeus.local`.
  - `server.js` (`GET /api/game-achievements`): Adicionados packs de conquistas para jogos Recomp/Consola (*Zelda Ocarina of Time*, *Majora's Mask*, *WipEout*, *Super Mario 64*) e fallback universal de marcos de tempo de jogo (`AZMEUS`) quando não existe Steam AppID.
  - `js/modals/profiles-modal.js`, `js/modals/game-details.js`, `js/core/app-core.js`: Tradução PT/EN completa (`applyProfilesLanguage`, filtros/conquistas e toasts de Cloud Saves).
  - `index.html`, `js/modals/profiles-modal.js`, `js/services/downloads.js`: Adicionados atributos `data-en`/`data-pt`, `data-en-html`/`data-pt-html` e `data-en-placeholder`/`data-pt-placeholder` em todo o `#profiles-modal` (incluindo explicação Google, modal de eliminar dados do Drive e personalização de perfil) + tradução dinâmica de todos os toasts e lista de contas.
