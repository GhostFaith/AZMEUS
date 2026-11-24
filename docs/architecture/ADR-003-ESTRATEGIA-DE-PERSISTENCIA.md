# ADR-003: Estratégia de Persistência e Critérios de Adoção de SQLite

## Status
**APROVADO** (Agente 0 — Arquiteto / Orquestrador Técnico)

## Contexto
O GameLinker atualmente utiliza:
1. `localStorage`: Armazenamento de favoritos (`gamelinker_favorites`), modo de visualização (`grid` ou `list`), tamanho de página, e preferências de filtro.
2. Ficheiros JSON no disco:
   - `sources.json`: Lista de fontes cadastradas e metadados.
   - `sources_data/*.json`: Arquivos individuais brutos baixados de cada repositório.
   - `rt_ps.json` e `data.js`: Catálogo unificado com mais de 114.000 títulos (70 MB).
   - `covers_cache.json`: Dicionário de capas resolvidas (SteamGridDB / Steam).
   - `config.json`: Chave personalizada de API e configurações.

A especificação multiagente (*Página 5, Seção 4*) define:
- **LocalStorage**: Apenas para preferências pequenas e estado simples da interface; evitar bibliotecas extensas ou histórico grande.
- **JSON local**: Configurações exportáveis, backups, dados auxiliares; evitar múltiplos escritores concorrentes.
- **SQLite (a avaliar)**: Biblioteca local, instalações, histórico de sessões, downloads ativos e relações entre entidades. Evitar adicioná-lo sem migração planeada e schema definido.

## Decisão

1. **LocalStorage**:
   - Mantido para preferências de interface: tema, ordenação padrão, filtros rápidos, IDs de favoritos leves.
2. **JSON Local**:
   - Mantido para exportação de configurações do usuário (`settings.json`), lista de fontes (`sources.json`) e cache de capas leve.
3. **Persistência da Biblioteca e Execução (Fase 1)**:
   - Os dados de jogos instalados manualmente, caminhos de executáveis, argumentos de linha de comando e tempo de jogo serão armazenados estruturadamente em `library.json` (gerenciado pelo Rust em `app_data_dir/library.json`).
4. **Critérios para Transição para SQLite (Fase 2 / Fase 3)**:
   - O SQLite (`rusqlite` ou `tauri-plugin-sql`) será introduzido quando a fila de downloads (Fase 2) ou o histórico de sessões detalhado (Fase 1/2) atingirem concorrência ou exigirem queries relacionais complexas.
   - Enquanto o modelo de dados for uma coleção de instalações locais (< 5.000 jogos instalados na máquina do utilizador), o formato JSON com leitura em memória e atomic write em Rust oferece velocidade instantânea e zero dependência de compilação C/SQLite no toolchain MinGW.

## Consequências
- Simplicidade imediata na Fase 1 sem complexidade de migrações SQL.
- Formato aberto e inspecionável pelo utilizador (pode fazer backup fácil do arquivo `library.json`).
- Caminho limpo para SQLite planeado para o Agente 3 (Downloads).
