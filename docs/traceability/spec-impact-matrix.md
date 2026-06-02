# Spec Impact Matrix — WA Cha
> Gerado pelo Reversa Architect · 2026-06-02
> Leitura: cada linha = componente que impacta cada coluna (●=alto, ○=médio, ·=baixo)

---

## Matriz: Componentes × Módulos Impactados

| Componente | main | messaging | scheduling | extraction | groups | automation | accounts | numbers | security | core |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **WaSenderForm** | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |
| **RunSingle/RunGroup** | ○ | ● | ○ | · | · | · | ● | ○ | ● | ● |
| **SingleLauncher/GroupLauncher** | ● | ● | ○ | · | · | · | ● | ● | · | ○ |
| **ScheduleSingle/AllSchedules** | ● | ● | ● | · | · | · | · | · | · | ● |
| **ScheduleChecker.exe** | · | ● | ● | · | · | · | · | · | · | ● |
| **WaSenderBrowser** | ● | ● | · | ● | ● | ● | ● | · | · | ● |
| **WAPIHelper.dll** | · | ● | · | ● | ● | ● | · | ● | ● | · |
| **WPPHelper.dll** | · | ● | · | ● | ● | ● | ● | ● | ● | · |
| **db.db (SQLite)** | · | ○ | ● | · | · | ● | ● | · | · | ● |
| **Config (ProjectCommon)** | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |
| **Strings.cs (i18n + flags)** | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |
| **AutomationCommon** | · | ● | · | ● | ● | ● | · | · | · | ● |
| **HTTPScraper** | · | · | · | ● | · | · | · | · | · | · |
| **PCUtils (checkSchedule)** | ● | · | ● | · | · | · | · | · | · | ● |
| **SqLiteBaseRepository** | · | · | ● | · | · | ● | ● | · | · | ● |

---

## Componentes de Alto Impacto Transversal

### WaSenderForm (hub central)
Impacta TODOS os módulos. Qualquer mudança aqui tem risco máximo. Primeira candidata a refatoração no WA Chat.

### Config (ProjectCommon)
Lida centralmente com settings, paths e feature flags — impacta todos os módulos. Estável mas crítica.

### Strings.cs (i18n + feature flags)
Define o comportamento de 20 ferramentas + idioma + feature toggles. Mudança aqui afeta a UI inteira.

### WAPIHelper.dll / WPPHelper.dll
DLLs externas fechadas — qualquer mudança no WhatsApp Web pode quebrar estas integrações sem aviso.

---

## Componentes de Baixo Acoplamento (candidatos a reutilização no WA Chat)

| Componente | Por que reutilizar |
|---|---|
| `HTTPScraper` | Simples, bem definido, sem dependências de UI |
| `EmailExtractor` | Lógica de extração independente (precisa de fix de HTTPS) |
| `AutomationCommon` | Status display utilities reutilizáveis |
| `Logger` | Simples e portátil |
| `GeneralSettings` model | Schema de configurações relevante como base |

---

## Impacto das Dívidas Técnicas

| Dívida | Módulos afetados | Risco ao WA Chat |
|---|---|---|
| DT-001: WaSenderForm God Class | TODOS | ● Alto — refatorar completamente |
| DT-002: Bug delay From/From | messaging | ● Alto — comportamento incorreto |
| DT-003: Bug messages[2] ao invés de [3] | messaging | ● Alto — dados incorretos no Group |
| DT-004: HTTP update sem TLS | core | ● Alto — vetor de ataque |
| DT-008: 0% cobertura de testes | TODOS | ● Alto — qualquer mudança é risco |
| DT-009: Força HTTP no EmailExtractor | extraction | ○ Médio — scraping quebrado em HTTPS-only |
| DT-010: UserAgent Chrome 67 | extraction | ○ Médio — pode ser bloqueado |
| DT-011: schedules não recarregados | scheduling | ○ Médio — bug de runtime |
