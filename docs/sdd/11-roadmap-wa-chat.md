# Roadmap de Melhorias — WA Chat
> Gerado pelo Reversa Writer · 2026-06-02
> Baseado na análise completa do WA Sender 3.7 — oportunidades para o novo produto WA Chat

---

## Contexto

O **WA Chat** é o produto novo que será criado a partir da engenharia reversa do WA Sender. Esta seção documenta as melhorias concretas e priorizadas identificadas durante a análise — não são melhorias genéricas, mas sim baseadas exatamente no que o código atual faz (e onde falha).

---

## 1. CRÍTICO — Correções de Bugs do Legado

Estas são falhas confirmadas no código que **devem** ser corrigidas no WA Chat.

### BUG-001: Delay randômico quebrado (🔴 Alto impacto)
**Onde:** `RunSingle.cs:~2019`
**Problema:** `getRandom(delayAfterMessagesFrom * 1000, delayAfterMessagesFrom * 1000)` — usa `From` nos dois parâmetros. Resultado: delay fixo (sem aleatoriedade), o que pode causar detecção de padrão pelo WA.
**Fix WA Chat:** `getRandom(delayAfterMessagesFrom * 1000, delayAfterMessagesTo * 1000)`

### BUG-002: Índice errado ao restaurar agendamento Group (🔴 Alto impacto)
**Onde:** `WaSenderForm.cs:~3553`
**Problema:** `if (_tmpwASenderGroupTransModel.messages[2].polls` ao verificar `messages[3]` — causa NullReferenceException silenciosa para polls do 4º slot.
**Fix WA Chat:** Verificar sempre `messages[i]` ao acessar `messages[i]`.

### BUG-003: Auto-update via HTTP sem TLS (🔴 Segurança crítica)
**Onde:** `WaSenderForm.cs:~573` — `http://shivjagar.in/update.zip`
**Problema:** Download não criptografado + sem verificação de hash = vetor de ataque man-in-the-middle.
**Fix WA Chat:** Sempre HTTPS + verificar SHA-256 do pacote antes de extrair.

### BUG-004: EmailExtractor força HTTP (🟡 Médio impacto)
**Onde:** `EmailExtractor.cs:54` — `url.Replace("https:", "http:")`
**Problema:** Falha em sites HTTPS-only (maioria dos sites modernos).
**Fix WA Chat:** Remover o replace — deixar HTTPS, usar `ServicePointManager.SecurityProtocol` adequado.

### BUG-005: Timeout do EmailExtractor não funciona (🟡 Médio impacto)
**Onde:** `EmailExtractor.cs` — Timer de 5s cria flag mas não cancela a request
**Fix WA Chat:** Usar `CancellationToken` com `HttpClient` e timeout real.

### BUG-006: schedules não recarregados no ScheduleChecker (🟡 Médio impacto)
**Onde:** `ScheduleChecker.cs` — lista carregada uma vez na primeira tick
**Problema:** Novos agendamentos criados após ScheduleChecker estar rodando não são detectados sem restart.
**Fix WA Chat:** Recarregar `schedules = PCUtils.checkSchedule()` a cada tick (ou via signal do WASender).

---

## 2. ARQUITETURA — Refatorações Estruturais

### ARCH-001: Eliminar God Class WaSenderForm (🔴 Prioridade máxima)
**Problema atual:** 4366 linhas numa única classe misturando UI, negócio e orquestração.
**WA Chat:** Separar em:
- `MainForm` — apenas navegação e layout
- `CampaignService` — lógica de negócio de campanha
- `CampaignViewModel` — estado da UI
- `ToolRegistry` — registro/despacho de ferramentas

### ARCH-002: Eliminar duplicação dos 10 handlers de browser (🟡)
**Problema atual:** `browser1_DocumentCompleted` ... `browser10_DocumentCompleted` — 10 métodos idênticos.
**WA Chat:** Um handler genérico com índice: `browserN_DocumentCompleted(sender, e, index)`.

### ARCH-003: Substituir BackgroundWorker por async/await consistente (🟡)
**Problema atual:** Dois métodos de envio paralelos: `SendMessage` (sync/BackgroundWorker legado) e `SendMessageSync` (async atual) — duplicação e risco de uso errado.
**WA Chat:** Usar apenas async/await com `CancellationToken`.

### ARCH-004: Substituir wapi.js/WPP por WhatsApp Business API Oficial (🔴 Estratégico)
**Problema atual:** WAPIHelper e WPPHelper são DLLs fechadas que dependem de hacks do WhatsApp Web não-oficial. Botões foram quebrados em v3.6. Community UIDs pararam de funcionar. WhatsApp pode bloquear a qualquer momento.
**WA Chat:** Avaliar migração para [WhatsApp Business API (Cloud API)](https://developers.facebook.com/docs/whatsapp) — oficial, estável, com suporte a botões, templates e webhooks.

---

## 3. FEATURES — Melhorias Funcionais Prioritárias

### FEAT-001: Painel de Dashboard moderno (🔴 UX crítica)
**Problema atual:** Dashboard é HTML/JavaScript carregado num WebBrowser IE-mode — tecnologia de 2010.
**WA Chat:** Reescrever dashboard em WinForms moderno com MaterialSkin, ou migrar para interface WPF/MAUI.

### FEAT-002: Agendamento recorrente (🟡 Alta demanda)
**Problema atual:** Agendamentos são one-shot — dispara uma vez e pronto.
**WA Chat:** Adicionar opção de recorrência: diária, semanal, mensal. A tabela `Schedule` precisa de campo `recurrenceRule`.

### FEAT-003: Templates de mensagem reutilizáveis (🟡)
**Problema atual:** Cada campanha reconfigura mensagens do zero — sem salvar templates.
**WA Chat:** CRUD de templates: salvar/carregar configuração completa de mensagens (texto + anexos + polls).

### FEAT-004: Relatório em tempo real com dashboard (🟡)
**Problema atual:** Relatório só é gerado e aberto em HTML estático ao final da campanha.
**WA Chat:** Mostrar progresso em tempo real (barra de progresso + counters) na tela principal durante execução. Relatório salvo no SQLite para consulta histórica.

### FEAT-005: Importar contatos do CSV/Excel diretamente (🟡 Já existe mas pode melhorar)
**Problema atual:** Import de Excel funciona mas sem preview — dados só aparecem no grid após importar.
**WA Chat:** Adicionar preview dos dados antes de confirmar import + validação de formato de número em tempo real.

### FEAT-006: Interface multilingual mais robusta (🟡)
**Problema atual:** Strings são `readonly static` — não recarregam sem reiniciar o app. Seleção de idioma requer restart.
**WA Chat:** Hot-reload de idioma: ao trocar idioma, recarregar todas as strings sem fechar o app.

### FEAT-007: Proxy por conta com interface mais clara (🟡 Adicionado em v3.6)
**Problema atual:** Proxy foi adicionado em v3.6 mas a interface de configuração é pouco documentada.
**WA Chat:** Interface clara de proxy: tipo (HTTP/SOCKS5), host, porta, autenticação — com teste de conexão.

### FEAT-008: NumberFilter integrado ao fluxo de campanha (🟡)
**Problema atual:** NumberFilter é ferramenta separada — usuário precisa rodar antes, exportar e reimportar.
**WA Chat:** Integrar filtro diretamente no SingleLauncher: "Validar números antes de iniciar" faz o filter em background e já marca os válidos.

### FEAT-009: Cancelar download de atualização (🟡)
**Problema atual:** Se update.zip é grande, o app trava sem feedback e sem como cancelar.
**WA Chat:** Barra de progresso de download + botão de cancelar.

---

## 4. SEGURANÇA — Melhorias de Segurança

### SEC-001: Remover download HTTP sem TLS (BUG-003 acima)

### SEC-002: Criptografar db.db (🟡)
**Problema atual:** `db.db` em texto plano — qualquer pessoa com acesso ao PC vê sessões, regras e block list.
**WA Chat:** SQLCipher ou criptografia AES no app level para dados sensíveis.

### SEC-003: Migrar para licença online (🟡 Estratégico)
**Problema atual:** Licença por hardware fingerprint — usuário perde licença ao trocar PC.
**WA Chat:** Licença online com portal de cliente (ativa/desativa por chave + limite de dispositivos). Hardware fingerprint como fator adicional, não único.

### SEC-004: Normalizar dependências hardcoded (🟢 Simples)
**Problema atual:** HtmlAgilityPack e OfficeOpenXml.Extends têm paths hardcoded apontando para `C:\Users\ADMIN\Downloads\`.
**WA Chat:** Usar apenas pacotes NuGet com paths relativos.

---

## 5. PERFORMANCE — Melhorias de Performance

### PERF-001: Eliminar UserAgent Chrome 67 desatualizado (🟢 Simples)
**Problema atual:** `"Chrome/67.0.3396.99"` (2018) pode ser bloqueado por sites modernos.
**WA Chat:** UserAgent dinâmico ou atual (Chrome 120+).

### PERF-002: Pool de conexões HTTP (🟡)
**Problema atual:** `HttpWebRequest` cria nova conexão por request — ineficiente para scraping em volume.
**WA Chat:** Usar `HttpClient` com `HttpClientHandler` compartilhado + `KeepAlive=true`.

### PERF-003: Paralelização controlada de scraping (🟡)
**Problema atual:** Email scraping é sequential `foreach` — 50 websites = 50 × 7s = ~6 minutos mínimos.
**WA Chat:** `SemaphoreSlim(5)` + `Task.WhenAll` — paralelo com máximo de 5 requests simultâneos.

---

## 6. QUALIDADE — Testes e Observabilidade

### QUAL-001: Implementar testes automatizados (🔴 Prioridade máxima)
**Problema atual:** 0% de cobertura — qualquer mudança é risco.
**WA Chat:** Mínimo:
- Unit tests: `ReplaceKeyMarker`, `FriendlyNumbers insertion`, `normalização de número`, `FindCorrectEmail`
- Integration tests: fluxo completo de campanha com browser mock

### QUAL-002: Substituir empty catch blocks por logging estruturado (🟡)
**Problema atual:** Centenas de `catch(Exception ex) { }` — erros silenciados completamente.
**WA Chat:** `Logger.Error(ex)` em todos os catches + telemetria opcional.

### QUAL-003: Eliminar `goto` do EmailExtractor (🟢 Simples)
**Problema atual:** `goto end_IL_0259` indica código decompilado/gerado.
**WA Chat:** Refatorar com `break` e variável de controle.

---

## Resumo Priorizado

| Prioridade | Item | Categoria | Esforço estimado |
|---|---|---|---|
| 🔴 P1 | BUG-001: Delay randômico | Bug | Baixo |
| 🔴 P1 | BUG-002: Índice errado Group | Bug | Baixo |
| 🔴 P1 | BUG-003: HTTP update | Segurança | Baixo |
| 🔴 P1 | ARCH-001: God Class WaSenderForm | Arquitetura | Alto |
| 🔴 P1 | ARCH-004: Avaliar WA Business API | Estratégico | Alto |
| 🔴 P1 | QUAL-001: Testes automatizados | Qualidade | Alto |
| 🟡 P2 | FEAT-001: Dashboard moderno | UX | Médio |
| 🟡 P2 | FEAT-002: Agendamento recorrente | Feature | Médio |
| 🟡 P2 | FEAT-003: Templates reutilizáveis | Feature | Médio |
| 🟡 P2 | FEAT-004: Relatório em tempo real | UX | Médio |
| 🟡 P2 | SEC-002: Criptografia db.db | Segurança | Médio |
| 🟡 P2 | SEC-003: Licença online | Negócio | Alto |
| 🟡 P2 | PERF-003: Scraping paralelo | Performance | Médio |
| 🟢 P3 | BUG-004/005: EmailExtractor HTTPS+timeout | Bug | Baixo |
| 🟢 P3 | ARCH-002: Handlers duplicados | Código | Baixo |
| 🟢 P3 | FEAT-006: Hot-reload de idioma | UX | Médio |
| 🟢 P3 | FEAT-008: NumberFilter integrado | UX | Médio |
| 🟢 P3 | PERF-001: UserAgent atualizado | Performance | Baixo |
| 🟢 P3 | QUAL-002: Logging estruturado | Qualidade | Médio |
| 🟢 P3 | QUAL-003: Eliminar goto | Código | Baixo |
