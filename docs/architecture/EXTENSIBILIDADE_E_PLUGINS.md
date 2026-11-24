# Arquitetura de Extensibilidade e Sistema de Plugins (Agente 6)

Este documento define as diretrizes, contratos e fronteiras de segurança para a extensibilidade do GameLinker, conforme estipulado pelo plano multiagente da especificação técnica.

---

## 1. Princípios de Extensibilidade e Segurança

A extensibilidade do GameLinker foi desenhada sob o modelo **Seguro por Padrão (Secure by Default)**:
1. **Sem Execução Arbitrária**: Nenhuma extensão de terceiros ou fonte comunitária pode executar código shell arbitrário sem validação explícita do processo e consentimento do usuário.
2. **Separação de Responsabilidades**:
   - Fontes e Repositórios são dados declarativos (JSON).
   - Emuladores e Runners são executáveis locais validados.
   - Scripts customizados são isolados no backend Tauri via IPC controlado.
3. **Imutabilidade de Fontes Críticas**: A exclusão do EroTorrent é permanente nas recomendações oficiais.

---

## 2. Especificação do Manifesto de Fontes JSON (Community Sources)

As fontes de dados do GameLinker seguem o formato de manifesto padronizado da comunidade Hydra e compatível com GameLinker v2:

```json
{
  "name": "Nome da Fonte Comunitária",
  "version": "1.0.0",
  "description": "Descrição do repositório e acervo de jogos.",
  "downloads": [
    {
      "title": "Super Mario Odyssey (Update 1.3.0)",
      "uris": [
        "https://archive.org/download/super_mario_odyssey.nsp",
        "magnet:?xt=urn:btih:3A7F8B..."
      ],
      "uploadDate": "2024-05-10T12:00:00.000Z",
      "fileSize": "5.6 GB",
      "tags": ["NS", "Update", "PT-BR"],
      "hash": "3A7F8B..."
    }
  ]
}
```

### Regras de Validação de Fontes
- `uris` deve conter links válidos HTTP/HTTPS ou URIs no formato `magnet:?xt=urn:btih:`.
- `title` é sanitizado contra tags HTML e caracteres maliciosos (`escapeHtml`).
- Os identificadores de jogos são determinísticos: hash BTIH para torrents ou `${sourceId}_${index}` para DDL.

---

## 3. Runners e Integração com Emuladores (Agente 4 & Agente 5)

O GameLinker permite vincular emuladores nativos para inicialização direta com 1 clique de ROMs e imagens ISO/NSP/CHD:

| Plataforma | Emulador Padrão Suportado | Padrão de Execução no Windows |
| :--- | :--- | :--- |
| **PlayStation 1 (PS1)** | DuckStation / ePSXe | `duckstation.exe -batch -fullscreen "[ROM_PATH]"` |
| **PlayStation 2 (PS2)** | PCSX2 (v2.x Qt) | `pcsx2.exe -batch -fullscreen -nogui "[ROM_PATH]"` |
| **PlayStation 3 (PS3)** | RPCS3 | `rpcs3.exe --no-gui "[ROM_PATH]"` |
| **Nintendo Switch** | Ryujinx | `Ryujinx.exe "[ROM_PATH]"` |
| **Retro (SNES/GBA/N64)** | RetroArch | `retroarch.exe -L "[CORE_PATH]" "[ROM_PATH]"` |
| **PC / Windows** | Executável Direto | `"[EXE_PATH]" [LAUNCH_ARGS]` |

---

## 4. Estratégia de Migração e Ciclo de Vida do Node.js (ADR-002)

- O servidor `server.js` atua atualmente como servidor de desenvolvimento e fallback para proxy de dados e imagens.
- O executável de produção desktop utiliza Tauri v2 nativo compilado com MinGW GCC, executando requisições e downloads via Rust (`reqwest` streaming + `std::process::Command`).
- A transição definitiva para empacotamento desktop sem dependência de Node.js em runtime é garantida pelo build Tauri nativo em `src-tauri/target/debug/GameLinker.exe` e instalador release.
