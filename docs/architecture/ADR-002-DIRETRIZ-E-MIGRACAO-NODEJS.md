# ADR-002: Auditoria e Estratégia de Migração do Node.js (server.js)

## Status
**APROVADO** (Agente 0 — Arquiteto / Orquestrador Técnico)

## Contexto
O ficheiro `server.js` desempenha atualmente funções essenciais no ecossistema do GameLinker:
1. **Servidor HTTP local**: Serve o frontend estático na porta `3000` durante o desenvolvimento.
2. **Proxy e Cache de Capas (SteamGridDB & Steam Store API)**: Encapsula a API key do SteamGridDB (configurada pelo utilizador em `config.json` ou via `STEAMGRID_API_KEY`), trata cabeçalhos CORS, realiza buscas em duas etapas (SteamGridDB autocomplete -> grid -> hero -> Steam Store fallback) e mantém o ficheiro `covers_cache.json`.
3. **Consolidação e Sincronização de Fontes**: Baixa fontes remotas, contorna limitações de Cloudflare via espelhos comunitários (`HYDRALINKS_COMMUNITY_MIRRORS`), aceita uploads manuais de JSON, normaliza dados de jogos e consolida tudo nos ficheiros `rt_ps.json` e `data.js`.
4. **Gerenciador de Fontes**: Rotas `/api/sources`, `/api/sources/:id/toggle`, `/api/sources/:id/sync`, `/api/sources/:id`, `/api/config`.

A especificação multiagente determina:
> *"O Agente 0 deve localizar todos os usos de Node.js e identificar quem o inicia, como comunica com a aplicação e que operações executa."*
> *"Não assumir que é necessário nem removê-lo sem perceber como é usado."*
> *"Se fizer operações que Tauri/Rust já conseguem executar, comparar custos e planear uma eventual migração faseada, sem remover nada até existir equivalência testada."*

## Decisão e Plano de Fases

### Fase 0 e Fase 1 (Transição e Estabilização)
- O Node.js (`server.js`) é mantido como **serviço auxiliar de desenvolvimento e backend local**.
- O executável Tauri v2 (`GameLinker.exe`) consome os dados do `server.js` na porta 3000 ou através de IPC híbrido.
- O script `start-desktop.bat` inicia o Node.js em background caso a porta 3000 não esteja ativa, e abre a janela nativa do Tauri.

### Fase 2 e Fase 3 (Migração Nativa Progressiva para Rust)
As operações executadas pelo Node.js serão migradas para comandos nativos Rust (`tauri::command`) na seguinte ordem estrita:
1. **Comando Rust `fetch_game_cover(title: String, api_key: Option<String>)`**:
   - Rust com biblioteca `reqwest` faz a chamada ao SteamGridDB e Steam Store.
   - Cache de capas persistido diretamente em JSON ou SQLite pelo Rust.
2. **Comando Rust `sync_sources()` e `add_source(url: String, name: String)`**:
   - Download de fontes, validação e mesclagem executadas diretamente em threads em background em Rust (usando `tokio` e `serde_json`).
   - Elimina o tempo de bloqueio de 70 MB no Node.js.
3. **Desativação Final do Node.js**:
   - Somente após 100% das rotas de `server.js` terem comandos Rust equivalentes e validados em testes pelo Agente 7, o `server.js` deixará de ser executado no runtime do utilizador.

## Consequências
- Zero quebra de funcionalidades durante a evolução desktop.
- Transição segura e documentada.
- No produto final (Fase 4), o launcher será um executável único 100% nativo sem necessidade de ter Node.js instalado na máquina do utilizador.
