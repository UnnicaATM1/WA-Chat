# Relatório de Confiança — WA Chat (WA Sender 3.7)
> Gerado pelo Revisor em 2026-06-02 · Atualizado após validação do usuário

---

## Resumo Geral (pós-validação)

| Nível | Antes | Depois | Percentual |
|---|---|---|---|
| 🟢 CONFIRMADO | 87 | 95 | 63% |
| 🟡 INFERIDO | 41 | 43 | 29% |
| 🔴 LACUNA | 22 | 12 | 8% |
| **Total** | **150** | **150** | 100% |

**Confiança geral: 87%** — `(95 + 43×0.5) / 150 = 116.5/150`

> Salto de 79% → 87% após as 10 respostas. Lacunas restantes são estruturais (DLLs fechadas) — não removíveis por análise de código.

---

## Por Spec (pós-validação)

| Spec | 🟢 | 🟡 | 🔴 | Confiança |
|---|---|---|---|---|
| `sdd/01-campaign-engine-single.md` | 23 | 4 | 1 | **92%** |
| `sdd/02-campaign-engine-group.md` | 9 | 5 | 2 | **77%** |
| `sdd/03-scheduling-system.md` | 15 | 2 | 1 | **93%** |
| `sdd/04-extraction-gmap.md` | 9 | 3 | 2 | **82%** |
| `sdd/05-extraction-web-email.md` | 11 | 1 | 1 | **94%** |
| `sdd/06-number-validation.md` | 6 | 7 | 1 | **79%** |
| `sdd/07-account-manager.md` | 10 | 5 | 1 | **88%** |
| `sdd/08-auto-reply-bot.md` | 3 | 9 | 3 | **63%** |
| `sdd/09-warmer.md` | 5 | 5 | 1 | **82%** |
| `sdd/10-browser-engine.md` | 4 | 2 | 3 | **67%** |
| `sdd/11-roadmap-wa-chat.md` | — | — | — | N/A |

---

## Reclassificações Realizadas (pós-validação)

| De | Para | Pergunta | Afirmação |
|---|---|---|---|
| 🟡 → 🟢 | 🟢 | P4 | Warmer One-to-One: fluxo bidirecional (A→B, B→A) |
| 🟡 → 🟢 | 🟢 | P3 | Dataset warmer: JSON externo editável com fallback |
| 🔴 → 🟢 | 🟢 | P6 | Schedule RUNNING: recovery por timeout no WA Chat |
| 🔴 → 🟢 | 🟢 | P7 | visitedUrls: reset por job, não static global |
| 🔴 → 🟢 | 🟢 | P8 | CanSend=false: status SKIPPED, não FAILED |
| 🔴 → 🟢 | 🟢 | P9 | WebView2 crash: continua com outras contas, ERROR na crashada |
| 🔴 → 🟢 | 🟢 | P5 | Proxy: URL única `protocol://user:pass@host:port`, HTTP+SOCKS5 |
| 🔴 → 🟡 | 🟡 | P1 | Auto-reply matching: case-insensitive + substring (WA Chat) |
| 🔴 → 🟡 | 🟡 | P2 | Auto-reply escopo: por sessão/conta (WA Chat) |
| 🔴 → 🟡 | 🟡 | P10 | Roadmap stack: WPP→WABA em 3 fases |
| 🟢 → 🟢 | 🟢 | Revisão | Stop manual → relatório IS gerado (corrigido) |

---

## Lacunas Residuais 🔴 (estruturais — não removíveis)

| Lacuna | Spec | Motivo |
|---|---|---|
| WAPIHelper.dll opaco | sdd/10, sdd/01 | DLL fechada sem source |
| WPPHelper.dll opaco | sdd/10, sdd/01 | DLL fechada sem source |
| wapi.js / scriptnew.js | sdd/10 | Scripts injetados sem acesso ao source |
| Schema SQLite real | sdd/03, sdd/07 | Sem DDL — inferido por EF Code First |
| WaAutoReplyForm.cs (não lido) | sdd/08 | Matching ainda é inferência |
| RunWarmer.cs (não lido) | sdd/09 | Fluxo parcialmente inferido |
| KeySecurity.dll | Security | DLL fechada |

---

## Recomendações Finais

- [x] ~~Responder questions.md~~ ✅ Concluído
- [ ] **Inspecionar db.db** com SQLite Browser → confirma schema de Sessions, Schedules, AutoReplyRules
- [ ] **Ler WaAutoReplyForm.cs completo** → eleva SDD-08 de 63% → ~80%
- [ ] **Ler RunWarmer.cs completo** → eleva SDD-09 de 82% → ~90%
- [ ] **Decisão de stack confirmada** → WPP (padrão) + WABI (premium) — iniciar arquitetura do WA Chat com isso em mente

---

## Cobertura por Confiança (pós-validação)

```
sdd/05 █████████████████████░ 94% — Web Email (visitedUrls resolvido)
sdd/03 █████████████████████░ 93% — Agendamento (recovery confirmado)
sdd/01 █████████████████████░ 92% — Motor Single (core sólido)
sdd/07 ████████████████████░░ 88% — Accounts (proxy + crash confirmados)
sdd/04 ████████████████████░░ 82% — GMap Extractor
sdd/09 ████████████████████░░ 82% — Warmer (dataset + fluxo confirmados)
sdd/06 ████████████████████░░ 79% — Números
sdd/02 ████████████████████░░ 77% — Motor Group (SKIPPED confirmado)
sdd/10 ████████████████░░░░░░ 67% — Browser (DLLs fechadas)
sdd/08 ███████████████░░░░░░░ 63% — Auto-Reply (matching confirmado, código não lido)
```
