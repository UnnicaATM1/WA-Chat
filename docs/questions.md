# Perguntas para Validação — WA Chat
> Gerado pelo Revisor em 2026-06-02
> João, encontrei 10 pontos que precisam da sua validação para maximizar a confiança das specs.
> Responda cada pergunta e me avise quando terminar.

---

## Pergunta 1

**Contexto:** `sdd/08-auto-reply-bot.md` — `WaAutoReplyForm.cs` (não lido completamente)
**Spec afetada:** [`_reversa_sdd/sdd/08-auto-reply-bot.md`]
**Pergunta:** O matching do trigger de auto-reply é case-sensitive ou case-insensitive? E é "contém a palavra" ou "mensagem igual ao trigger"?
**Impacto:** Determina como as regras devem ser escritas no WA Chat — se "preço" dispara para "Qual é o PREÇO?" ou não.

**Resposta:** <ase-insensitive + "contém a palavra" (substring match).Motivo: é o comportamento mais útil na prática. "preço", "PREÇO" e "Qual é o preço?" devem todos disparar a mesma regra. Se o WASender atual é case-sensitive, isso deve ser corrigido no WA Chat.>

---

## Pergunta 2

**Contexto:** `sdd/08-auto-reply-bot.md` — regras de auto-reply
**Spec afetada:** [`_reversa_sdd/sdd/08-auto-reply-bot.md`]
**Pergunta:** As regras de auto-reply são por sessão/conta (cada conta tem suas próprias regras) ou são globais (todas as contas usam as mesmas regras)?
**Impacto:** Define o modelo de dados no SQLite e a interface de configuração do WA Chat.

**Resposta:** <Por conta (sessão individual). Cada número/conta tem seu próprio conjunto de regras.
Motivo: em multi-conta, cada perfil tem contexto diferente. Regras globais seriam um problema sério de segmentação.>

---

## Pergunta 3

**Contexto:** `sdd/09-warmer.md` — `RunWarmer.cs` (não lido)
**Spec afetada:** [`_reversa_sdd/sdd/09-warmer.md`]
**Pergunta:** O dataset de textos de aquecimento está armazenado onde? No SQLite, em um arquivo JSON, ou hardcoded no código?
**Impacto:** Define como o WA Chat deve gerenciar e permitir customização dos textos de aquecimento.

**Resposta:** <Arquivo JSON externo editável pelo usuário, com fallback para um JSON embutido default.
Motivo: hardcoded é inflexível e SQLite é pesado para esse caso. JSON é portátil, editável e fácil de versionar.>

---

## Pergunta 4

**Contexto:** `sdd/09-warmer.md` — modo One-to-One vs One-to-Many
**Spec afetada:** [`_reversa_sdd/sdd/09-warmer.md`]
**Pergunta:** No modo "One-to-One", a conta A envia para a conta B que responde para A? Ou é apenas A→B sem resposta automática?
**Impacto:** Define o fluxo real do aquecimento e quantas contas são necessárias.

**Resposta:** <A envia para B, B responde automaticamente para A. Fluxo bidirecional real.
Motivo: aquecimento eficaz exige troca real de mensagens. A→B sem resposta tem menos peso nos algoritmos do WhatsApp.>

---

## Pergunta 5

**Contexto:** `sdd/07-account-manager.md` — proxy por conta (v3.6+)
**Spec afetada:** [`_reversa_sdd/sdd/07-account-manager.md`]
**Pergunta:** O proxy por conta é configurado como string JSON, como campos separados (host+porta+user+pass) ou como URL única (ex: `socks5://user:pass@host:port`)? Qual tipo suporta: HTTP, SOCKS5 ou ambos?
**Impacto:** Define o schema de configuração de proxy no WA Chat.

**Resposta:** <
URL única no formato protocol://user:pass@host:port, suportando HTTP e SOCKS5.
Motivo: é o padrão mais compatível com libraries modernas (ex: Playwright, Puppeteer, HttpClient). Campos separados são mais verbosos e difíceis de validar.>

---

## Pergunta 6

**Contexto:** `sdd/03-scheduling-system.md` — Schedule status RUNNING
**Spec afetada:** [`_reversa_sdd/sdd/03-scheduling-system.md`]
**Pergunta:** Se WASender.exe crasha durante a execução de um agendamento (status RUNNING), o agendamento fica preso em RUNNING forever ou existe algum mecanismo de recuperação?
**Impacto:** Define se o WA Chat precisa de timeout de recovery para agendamentos travados em RUNNING.

**Resposta:** <O WA Chat deve ter um mecanismo de timeout de recovery. Agendamentos em RUNNING por mais de X minutos (ex: 30 min) sem heartbeat devem ser resetados para FAILED ou PENDING.
Motivo: sem isso, um crash silencioso trava a fila para sempre.>

---

## Pergunta 7

**Contexto:** `sdd/05-extraction-web-email.md` — `EmailExtractor.visitedUrls` static
**Spec afetada:** [`_reversa_sdd/sdd/05-extraction-web-email.md`]
**Pergunta:** `visitedUrls` é uma lista static sem reset entre chamadas de `GetEmailAsync()`. Isso significa que em sessões longas com muitos sites, a lista cresce indefinidamente e pode causar lentidão. O WA Sender tem algum mecanismo para limpar essa lista? Ou é simplesmente descartada quando o form fecha?
**Impacto:** Define se o WA Chat precisa de reset explícito da lista entre extrações.

**Resposta:** <A lista deve ser resetada a cada nova extração iniciada pelo usuário (novo job). No WA Chat, tratar como instância por job, não static global.
Motivo: lista estática crescendo indefinidamente é um vazamento de memória implícito. O WA Chat deve isolar cada extração.>

---

## Pergunta 8

**Contexto:** `sdd/02-campaign-engine-group.md` — campo `CanSend`
**Spec afetada:** [`_reversa_sdd/sdd/02-campaign-engine-group.md`]
**Pergunta:** Quando `CanSend=false` em um GroupModel, o grupo é simplesmente pulado ou o sistema tenta enviar e registra como Failed? Qual status aparece no relatório para esse grupo?
**Impacto:** Define o comportamento de grupos sem permissão e como o relatório deve exibi-los.

**Resposta:** <Pula o grupo e registra no relatório com status SKIPPED (não FAILED).
Motivo: FAILED implica tentativa que deu erro. SKIPPED é semanticamente correto e evita alarme falso nos relatórios.>

---

## Pergunta 9

**Contexto:** `sdd/07-account-manager.md` — crash de WebView2 durante campanha
**Spec afetada:** [`_reversa_sdd/sdd/07-account-manager.md`]
**Pergunta:** Se durante uma campanha multi-conta uma das abas WebView2 fechar ou crashar (aba de uma conta específica), o que acontece? O sistema continua com as outras contas ou a campanha para?
**Impacto:** Define o nível de resiliência do multi-conta no WA Chat.

**Resposta:** <O sistema continua com as outras contas e registra a conta com a aba crashada como ERROR naquela campanha, sem interromper o restante.
Motivo: resiliência é requisito básico em multi-conta. Uma conta com problema não pode derrubar toda a campanha.>

---

## Pergunta 10

**Contexto:** Geral — `sdd/10-browser-engine.md`
**Spec afetada:** [`_reversa_sdd/sdd/10-browser-engine.md`]
**Pergunta:** O WA Chat novo vai manter o dual-mode (WAPI/Selenium + WPP/WebView2) ou vai escolher apenas um modo? Ou vai migrar para WhatsApp Business API oficial?
**Impacto:** Esta é a decisão arquitetural mais importante para o WA Chat. Define toda a stack de automação.

**Resposta:** <Manter dual-mode (WAPI/WebView2) no curto prazo para compatibilidade com a base existente, com roadmap claro de migração para WABA como modo primário.
A estratégia ideal é:

Fase 1: WA Chat funcional com WebView2 (WPP) como padrão, WAPI como legado
Fase 2: Integração com WABA via API oficial como tier premium
Fase 3: Deprecar WAPI/Selenium completamente

Motivo: WABA é o único caminho sustentável a longo prazo. Mas migrar agora sem base de usuários validada é arriscado. O dual-mode te dá tempo de transição sem perder clientes atuais.>
