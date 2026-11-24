# Mapa da Arquitetura Atual — GameLinker Launcher (Fase 0)

> **Documento emitido pelo Agente 0 (Arquiteto / Orquestrador Técnico)**  
> **Status:** Aprovado  
> **Data:** Novembro de 2026  
> **Objetivo:** Auditar e documentar formalmente o estado real do projeto, mapeando componentes, pontos de entrada, comunicação, dependências e dados.

---

## 1. Visão Geral do Sistema

O **GameLinker** é um launcher desktop para descoberta, organização e download de jogos multiplataforma (consoles retro, consoles modernos e PC). A aplicação combina uma interface gráfica fluida e escura (inspirada em Hydra Launcher, Recomp Launcher e Epic Games Store) com um backend nativo Tauri v2 / Rust e serviços auxiliares de agregação.

```mermaid
graph TD
    subgraph Frontend["Frontend (Webview2)"]
        UI["index.html + style.css"]
        App["app.js (GameLinkerApp)"]
        Storage["LocalStorage (Favoritos, Filtros, Visualização)"]
    end

    subgraph DesktopLayer["Camada Desktop (Tauri v2)"]
        TauriCore["Tauri Core v2.12 (Rust)"]
        TauriConf["tauri.conf.json"]
        Window["Janela Nativa (1280x820, Dark Theme)"]
    end

    subgraph ServiceLayer["Serviço Auxiliar (Node.js)"]
        Server["server.js (HTTP localhost:3000)"]
        SteamGridProxy["Proxy SteamGridDB + Steam Store"]
        SourcesEngine["Agregador de Fontes JSON & Normalizador"]
    end

    subgraph Persistence["Persistência Local (Filesystem)"]
        SourcesJson["sources.json (Metadados das fontes)"]
        SourcesData["sources_data/ (Arquivos JSON brutos)"]
        BundledSources["bundled_sources/ (ROMs PT local fallback)"]
        CoversCache["covers_cache.json (Cache de URLs de capas)"]
        ConfigJson["config.json (Chave personalizada SteamGridDB)"]
        RtPsJson["rt_ps.json (Catálogo unificado atual)"]
    end

    UI --> App
    App --> Storage
    App -- "Fetch HTTP (Dev/Transição)" --> Server
    Server --> SteamGridProxy
    Server --> SourcesEngine
    SourcesEngine --> SourcesJson
    SourcesEngine --> SourcesData
    SourcesEngine --> BundledSources
    SourcesEngine --> RtPsJson
    SteamGridProxy --> CoversCache
    SteamGridProxy --> ConfigJson
    Window --> UI
    TauriCore --> Window
```

---

## 2. Inventário de Componentes e Ficheiros

| Componente | Ficheiro(s) | Papel Atual | Diretriz de Evolução |
| :--- | :--- | :--- | :--- |
| **Interface (UI)** | `index.html`<br>`style.css` | Estrutura semântica e estilos em tons escuros (OLED preto `#000000`, cyber HUD, sidebar persistente, cards 3:4). | **Manter e preservar**. Não migrar para React. Adicionar views de biblioteca e downloads reutilizando os tokens CSS existentes. |
| **Lógica Frontend** | `app.js` | Classe `GameLinkerApp`. Gere estado de navegação, pesquisa, filtros, paginação, modais, observador de capas e requisições. | **Manter estrutura modular**. Refatorar chamadas `fetch('/api/...')` para invocar contratos IPC do Tauri quando disponíveis. |
| **Camada Desktop** | `src-tauri/` | Configuração do Tauri v2, manifesto Cargo, plugins de log e janela nativa Windows. | **Desenvolver comandos nativos Rust** para filesystem, processos, downloads e integrações de sistema. |
| **Serviço Local** | `server.js` | Servidor HTTP local (porta 3000). Agrega fontes remotas, gerencia fallbacks, contorna Cloudflare (ROMs PT) e faz proxy seguro de capas SteamGridDB. | **Auditoria realizada (ADR-002)**: Manter durante a Fase 0 e Fase 1; migrar endpoints para Rust de forma faseada e sem quebra de compatibilidade. |
| **Scripts de Arranque** | `start.bat`<br>`start-desktop.bat`<br>`build-tauri.bat` | Scripts auxiliares para inicialização no navegador, execução direta do desktop nativo e compilação do binário Tauri. | Manter como atalhos práticos para o utilizador. |

---

## 3. Fluxos de Dados e Pontos de Entrada

### 3.1. Inicialização da Aplicação
1. **Desktop (`start-desktop.bat` ou `npm run tauri:dev`):**
   - Verifica se o serviço local está a correr na porta 3000. Se não estiver, inicia `node server.js` em background.
   - Executa `src-tauri/target/debug/GameLinker.exe`.
   - A janela WebView2 do Tauri abre e carrega a aplicação.
2. **Frontend (`app.js` - `init()`):**
   - Configura observador de capas (`IntersectionObserver`).
   - Carrega preferências de favoritos do `LocalStorage`.
   - Dispara `loadSourcesList()` (`GET /api/sources`) e `loadData()` (`GET rt_ps.json`).
   - Mapeia jogos com IDs estáveis e indexa em `gamesById` (evitando bugs de ordenação).

### 3.2. Consulta de Capas (SteamGridDB)
1. Conforme os cards entram na tela (via scroll), o `IntersectionObserver` aciona `loadCoverForElement()`.
2. O frontend verifica o cache local em memória (`clientCoverCache`). Se não tiver, consulta `GET /api/cover?title=...`.
3. O backend consulta `covers_cache.json`. Se não tiver, contacta a API do SteamGridDB usando a chave protegida (sem expô-la no cliente) e, em fallback, a Steam Store Search API.
4. O resultado é retornado e gravado em `covers_cache.json`.

### 3.3. Adição e Sincronização de Fontes
1. O utilizador submete uma URL ou clica numa fonte recomendada.
2. `POST /api/sources` recebe `{ url, name }`.
3. O serviço busca o JSON remoto (ou espelhos GitHub / `bundled_sources/`).
4. Grava em `sources_data/src_<timestamp>.json`, atualiza `sources.json` e chama `regenerateCombinedData()`.
5. `regenerateCombinedData()` consolida todas as fontes ativas num único `rt_ps.json` e `data.js`.
6. O frontend recarrega os dados com `loadData()` e renderiza o catálogo instantaneamente.

---

## 4. Diagnóstico de Riscos e Débito Técnico

1. **Dependência de Servidor HTTP Local (Node.js):**
   - *Risco:* Se a porta 3000 estiver ocupada ou bloqueada por firewall/antivírus, a aplicação não carrega dados.
   - *Mitigação:* Planeamento da migração faseada para comandos Rust nativos (ADR-002).
2. **Dimensão do Ficheiro de Catálogo Unificado:**
   - *Risco:* Com 16 fontes ativas, `rt_ps.json` atinge mais de 70 MB e mais de 114.000 jogos, tornando o parse JSON via HTTP pesado na memória do navegador.
   - *Mitigação:* Implementação planeada de indexação nativa ou base de dados local SQLite (ADR-003) para consultas paginadas e sob demanda.
3. **Persistência de Favoritos:**
   - *Risco:* Favoritos baseados em índices numéricos podem desalinhar caso o catálogo mude radicalmente.
   - *Mitigação:* Transição para chave composta estável (`sourceId + title + hash`).
