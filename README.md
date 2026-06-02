# WA Chat

Plataforma de automação de WhatsApp Web para envio em massa, extração de dados e gestão de grupos.

> Produto criado a partir de engenharia reversa completa do WA Sender 3.7 — documentação completa em `/docs`.

---

## Visão Geral

O **WA Chat** é um app Windows Desktop que automatiza o WhatsApp Web para:

- **Envio em massa** para contatos individuais e grupos (até 5 mensagens por campanha)
- **Agendamento** de campanhas com execução automática
- **Extração de dados** do Google Maps, websites e redes sociais
- **Gestão de grupos** (criar, entrar, extrair membros)
- **Automação** (auto-reply bot, aquecimento de contas)
- **Multi-conta** com balanceamento de carga

---

## Stack Tecnológica (Planejada)

| Camada | Tecnologia |
|---|---|
| UI | .NET / WinForms + MaterialSkin |
| Automação WA (padrão) | WebView2 + WPP |
| Automação WA (legado) | Selenium + ChromeDriver + WAPI |
| Automação WA (premium) | WhatsApp Business API Oficial |
| Banco de dados | SQLite (local) |
| Exportação | EPPlus (Excel) |
| Validação | FluentValidation |

### Roadmap de Stack

```
Fase 1 → WPP/WebView2 como padrão, WAPI/Selenium como legado
Fase 2 → WhatsApp Business API Oficial como tier premium
Fase 3 → Deprecar WAPI/Selenium
```

---

## Documentação

A documentação completa gerada pela análise reversa está em `/docs`:

| Arquivo | Descrição |
|---|---|
| `docs/architecture.md` | Visão arquitetural completa |
| `docs/domain.md` | Regras de negócio e glossário |
| `docs/sdd/11-roadmap-wa-chat.md` | **Roadmap de melhorias priorizadas** |
| `docs/state-machines.md` | Máquinas de estado |
| `docs/c4-context.md` | Diagrama C4 Contexto |
| `docs/c4-containers.md` | Diagrama C4 Containers |
| `docs/erd-complete.md` | ERD do banco |
| `docs/confidence-report.md` | Relatório de confiança (87%) |
| `docs/sdd/` | 11 specs SDD completas |
| `docs/user-stories/` | 4 fluxos com critérios de aceitação |
| `docs/adrs/` | 6 decisões arquiteturais |

---

## Funcionalidades Principais

### Envio de Mensagens
- Até 5 mensagens por campanha (texto, imagem, vídeo, áudio, documento, sticker, vídeo-nota, localização, contato vCard, enquetes)
- Personalização via Key Markers: `{{nome}}`, `{{cidade}}`, `{{RANDOM}}`
- Modo rotação: envia uma mensagem aleatória por contato
- Safe Mode: só envia para contatos com chat existente

### Anti-Ban
- FriendlyNumbers: intercala números amigos na lista real
- Delays aleatórios configuráveis entre envios
- Warmer: aquece contas novas com troca bidirecional de mensagens
- Multi-conta com rotação automática

### Extração de Dados
- Google Maps: nome, telefone, categoria, endereço, website, coordenadas, e-mail
- Websites: e-mail via scraping (2 estágios: home + página de contato)
- WhatsApp: contatos, membros de grupos, chats ativos

### Agendamento
- Campanha para data/hora futura
- ScheduleChecker.exe roda em background (inicializa com Windows)
- Execução automática sem app principal aberto

---

## Bugs Corrigidos vs Legado WA Sender

| # | Bug | Status |
|---|---|---|
| BUG-001 | Delay randômico `From/From` em vez de `From/To` | A corrigir |
| BUG-002 | Índice errado `messages[2]` ao preencher `messages[3]` no Group | A corrigir |
| BUG-003 | Auto-update via HTTP sem TLS | A corrigir |
| BUG-004 | EmailExtractor força HTTP em sites HTTPS | A corrigir |
| BUG-005 | Timeout de 5s do EmailExtractor não cancela a request | A corrigir |
| BUG-006 | ScheduleChecker não recarrega schedules criados depois | A corrigir |

---

## Organização / Contato

**Unnica** · [joaobateraneto@gmail.com](mailto:joaobateraneto@gmail.com)
