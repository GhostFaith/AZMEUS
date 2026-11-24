# ADR-001: Preservação da Stack Tecnológica e Rejeição de Reescritas Não Autorizadas

## Status
**APROVADO** (Agente 0 — Arquiteto / Orquestrador Técnico)

## Contexto
O GameLinker foi concebido e implementado com uma interface rica e altamente responsiva construída em **HTML5 semântico, CSS3 moderno (design tokens puros, tema OLED escuro, micro-interações HUD e Recomp)** e **JavaScript puro (Vanilla ES2022+)**.
Ao converter o projeto para uma aplicação Desktop nativa utilizando **Tauri v2**, surge frequentemente a tentação por parte de agentes ou desenvolvedores de descartar o código existente e introduzir frameworks como React, Vue ou Angular, ou reescrever completamente a camada visual.

A especificação oficial do projeto (*Launcher Desktop — Plano Multiagente*, versão revista, Páginas 1-7) estabelece expressamente como princípio central:
> *"Evoluir a aplicação existente. Não recomeçar do zero, não migrar automaticamente para React e não substituir tecnologias apenas por preferência pessoal do agente."*
> *"Não migrar para React por defeito: React não é requisito. Só pode ser proposto se existir um problema concreto que justifique a mudança e após aprovação do Arquiteto."*

## Decisão
1. **Frontend Oficial**: A base do frontend permanece **HTML5, CSS3 e JavaScript puro**. Nenhuma migração para React, Vue, Svelte ou outro framework SPA é permitida.
2. **Motor Desktop**: A camada de runtime e empacotamento desktop é **Tauri v2** com backend nativo em **Rust**.
3. **TypeScript**: É considerado opcional e estritamente incremental para novos módulos utilitários ou contratos IPC, sem reescrita global.
4. **Preservação de Trabalho**: Todos os componentes existentes (grade de jogos, visualização em lista, sistema de filtros, modal de detalhes Recomp HUD, gerenciador de fontes e repositórios, integração de capas SteamGridDB) devem ser preservados e enriquecidos, nunca substituídos por esqueletos vazios.

## Consequências
### Positivas
- Preserva 100% do código e das horas de design já investidas.
- Binário ultra-leve (o frontend carrega nativamente no WebView2 do Windows sem o overhead de 100+ MB de runtimes de frameworks).
- Desempenho extremo: renderização fluida mesmo com catálogos de mais de 100.000 títulos.
- Compatibilidade nativa direta com a ponte IPC do Tauri (`window.__TAURI__.core.invoke`).

### Negativas / Mitigações
- A gestão de estado precisa ser mantida modular e organizada no JavaScript.
- *Mitigação*: Agente 0 estabelece contratos claros de dados e eventos no ficheiro `CONTRATOS_E_MODELOS_IPC.md`.
