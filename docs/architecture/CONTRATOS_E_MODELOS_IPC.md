# Contratos de Dados Partilhados e Especificação IPC (Tauri v2)

Este documento estabelece os contratos canónicos entre todos os Agentes (Agentes 0 a 7), servindo como especificação obrigatória para o Frontend (JavaScript puro), Backend Nativo (Rust / Tauri v2) e persistência de dados.

---

## 1. Modelos Partilhados de Dados (Shared Data Models)

### 1.1 Modelo `Game` (Catálogo e Descoberta)
Representa um item de jogo proveniente de um repositório comunitário ou adicionado ao catálogo.
```typescript
interface Game {
  /** Identificador determinístico e estável único: hash ou `${sourceId}_${slug}` */
  id: string;
  /** Título oficial completo do jogo */
  title: string;
  /** Título normalizado para pesquisa rápida (minúsculas, sem acentos nem caracteres especiais) */
  normalizedTitle: string;
  /** URIs de download (magnets, direct download links, mirrors) */
  uris: string[];
  /** URI primária para download direto ou torrent */
  primaryUri: string;
  /** Indica se a URI primária é download direto via HTTP/HTTPS */
  isDirect: boolean;
  /** Indica se possui pelo menos um link magnet */
  hasMagnet: boolean;
  /** Tamanho formatado em string legível (ex: "4.2 GB", "850 MB") */
  fileSize: string;
  /** Tamanho em bytes para ordenação numérica precisa */
  sizeBytes: number;
  /** Plataforma / Console (ex: "ps1", "ps2", "ps3", "ps4", "switch", "pc", "snes", etc.) */
  platform: string;
  /** Data de upload original em formato ISO-8601 */
  uploadDate: string;
  /** Timestamp numérico em ms correspondente à data de upload */
  timestamp: number;
  /** Descrição ou notas formatadas em HTML */
  descriptionHtml?: string;
  /** URL do tópico oficial do fórum, se aplicável */
  forumUrl?: string;
  /** Tags extraídas do título (ex: ["DLC", "MOD", "PT-BR", "ISO", "v1.04"]) */
  tags: string[];
  /** BTIH (BitTorrent Info Hash) se for torrent */
  hash?: string;
  /** ID da fonte à qual o item pertence */
  sourceId: string;
  /** Nome legível da fonte (ex: "Rutracker Consoles", "FitGirl Repacks") */
  sourceName: string;
}
```

### 1.2 Modelo `Installation` (Biblioteca de Jogos Instalados - Agente 2 e Agente 4)
Representa uma entrada na biblioteca de jogos instalados localmente no PC.
```typescript
interface Installation {
  /** ID único da instalação local (UUID v4) */
  id: string;
  /** ID do jogo correspondente no catálogo (opcional se adicionado manualmente) */
  gameId?: string;
  /** Título amigável do jogo */
  title: string;
  /** Plataforma (ex: "pc", "ps2", "switch", etc.) */
  platform: string;
  /** Caminho absoluto do executável principal (.exe, .bat, emulator binary) */
  executablePath: string;
  /** Diretório de trabalho para execução (working directory) */
  workingDir?: string;
  /** Argumentos de inicialização adicionais (ex: "-fullscreen -novid") */
  launchArguments?: string;
  /** Caminho do arquivo de imagem ou ROM (.iso, .nsp, .rom, .bin) se executado via emulador */
  targetFilePath?: string;
  /** URL ou caminho local da capa personalizada do jogo */
  coverUrl?: string;
  /** URL ou caminho local do banner horizontal do jogo */
  bannerUrl?: string;
  /** Data da adição à biblioteca (ISO-8601) */
  addedAt: string;
  /** Data e hora da última vez jogado (ISO-8601) */
  lastPlayedAt?: string;
  /** Tempo total acumulado jogado em segundos */
  totalPlayTimeSeconds: number;
  /** Estado atual da instalação: 'ready' | 'running' | 'missing_executable' */
  status: 'ready' | 'running' | 'missing_executable';
  /** Tags ou categorias locais definidas pelo usuário (ex: ["RPG", "Zerei", "Multiplayer"]) */
  userTags: string[];
}
```

### 1.3 Modelo `Session` (Sessões e Execução de Jogos - Agente 4)
Representa uma sessão de jogo iniciada pelo Launcher.
```typescript
interface Session {
  /** ID único da sessão (UUID) */
  id: string;
  /** ID da instalação local executada */
  installationId: string;
  /** PID do processo no Windows */
  pid: number;
  /** Timestamp de início da sessão (ISO-8601) */
  startedAt: string;
  /** Timestamp de término da sessão (ISO-8601) */
  endedAt?: string;
  /** Duração da sessão em segundos */
  durationSeconds?: number;
  /** Código de encerramento do processo (0 = sucesso, >0 = código de erro) */
  exitCode?: number;
}
```

### 1.4 Modelo `DownloadTask` (Gestão de Downloads - Agente 3)
```typescript
interface DownloadTask {
  id: string;
  gameId: string;
  title: string;
  sourceUrl: string;
  destinationPath: string;
  status: 'queued' | 'downloading' | 'paused' | 'extracting' | 'completed' | 'error' | 'cancelled';
  totalBytes: number;
  downloadedBytes: number;
  progressPercent: number;
  speedBytesPerSec: number;
  etaSeconds?: number;
  error?: string;
  createdAt: string;
  completedAt?: string;
}
```

### 1.5 Modelo `Source` (Repositórios e Fontes - Agente 1)
```typescript
interface Source {
  id: string;
  name: string;
  url?: string;
  enabled: boolean;
  lastSync?: string;
  gameCount: number;
  fileName: string;
  badge?: string;
  type?: 'direct' | 'hydra' | 'local';
}
```

### 1.6 Modelo `UserSettings` (Configurações Gerais - Agente 5)
```typescript
interface UserSettings {
  defaultDownloadPath: string;
  defaultEmulators: Record<string, string>; // platform -> path to emulator exe
  theme: 'oled_black';
  language: 'pt-BR' | 'en';
  steamgridApiKey?: string;
  closeOnLaunch: boolean;
  discordRichPresence: boolean;
}
```

---

## 2. Contratos IPC (Tauri Commands)

Todos os comandos Tauri são invocados a partir do frontend via `window.__TAURI__.core.invoke('nome_do_comando', { args })`.

### 2.1 Comandos de Execução e Gestão de Jogos (`tauri_game_manager`)
| Comando Tauri | Argumentos | Resposta | Erro | Descrição |
|---|---|---|---|---|
| `launch_game` | `{ installationId: string }` | `{ success: boolean, pid: number, sessionId: string }` | `{ code: string, message: string }` | Inicia o executável ou emulador associado com argumentos. |
| `kill_game` | `{ sessionId: string }` | `{ success: boolean }` | `{ code: string, message: string }` | Encerra o processo de um jogo em execução de forma segura. |
| `get_running_games` | `{}` | `Session[]` | `{ code: string, message: string }` | Lista todas as sessões de jogos atualmente em execução. |
| `select_file_dialog` | `{ title: string, filterName: string, extensions: string[] }` | `string \| null` | `{ code: string, message: string }` | Abre a caixa de diálogo nativa do Windows para escolher um `.exe` ou `.iso`. |
| `select_directory_dialog` | `{ title: string }` | `string \| null` | `{ code: string, message: string }` | Abre a caixa de diálogo nativa para seleção de pastas. |

### 2.2 Comandos da Biblioteca (`tauri_library`)
| Comando Tauri | Argumentos | Resposta | Erro | Descrição |
|---|---|---|---|---|
| `get_library` | `{}` | `Installation[]` | `{ code: string, message: string }` | Retorna todos os jogos instalados na biblioteca. |
| `save_installation` | `{ installation: Installation }` | `{ success: boolean, installation: Installation }` | `{ code: string, message: string }` | Cria ou atualiza um jogo na biblioteca local. |
| `delete_installation` | `{ installationId: string }` | `{ success: boolean }` | `{ code: string, message: string }` | Remove um jogo da biblioteca (sem apagar os ficheiros do disco). |
| `open_folder_in_explorer` | `{ path: string }` | `{ success: boolean }` | `{ code: string, message: string }` | Abre o diretório do jogo no Windows Explorer. |

---

## 3. Eventos Nativos Tauri (IPC Events)

O backend Rust emite eventos assíncronos para o frontend via `app_handle.emit("event-name", payload)`. O frontend ouve com `window.__TAURI__.event.listen("event-name", callback)`.

| Nome do Evento | Payload | Descrição |
|---|---|---|
| `game://session-started` | `{ sessionId: string, installationId: string, pid: number }` | Emitido quando um jogo inicia com sucesso. |
| `game://session-ended` | `{ sessionId: string, installationId: string, durationSeconds: number, exitCode: number }` | Emitido quando o processo do jogo termina ou é fechado. |
| `download://progress` | `DownloadTask` | Emitido periodicamente durante o progresso de download/extração. |
| `library://updated` | `{ action: 'added' \| 'updated' \| 'deleted', installationId: string }` | Notifica o frontend para recarregar a visualização da biblioteca. |
