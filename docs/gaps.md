# Lacunas Permanentes — WA Chat
> Gerado pelo Revisor em 2026-06-02
> Lacunas que não podem ser resolvidas por análise de código — requerem acesso a DLLs fechadas, runtime ou stakeholder

---

## Críticas (bloqueiam reimplementação fiel)

### GAP-001 — WAPIHelper.dll (opaco)
**Spec:** `sdd/10-browser-engine.md`, `sdd/01-campaign-engine-single.md`
**Descrição:** Toda a lógica de envio WAPI, injeção de wapi.js, verificação de autenticação e normalização de número por país está encapsulada em `WAPIHelper.dll` — DLL fechada sem código-fonte disponível.
**Impacto:** Se o WA Chat usar modo WAPI, precisará reimplementar ou adquirir novo WAPIHelper.
**Recomendação:** Avaliar migração para WPP (WebView2) ou WhatsApp Business API Oficial — ambos evitam esta lacuna.

### GAP-002 — WPPHelper.dll (opaco)
**Spec:** `sdd/10-browser-engine.md`, `sdd/01-campaign-engine-single.md`
**Descrição:** Análogo ao WAPIHelper, mas para WebView2. Métodos de envio, injeção WPP, verificação de autenticação e multi-conta são todos nesta DLL.
**Impacto:** Se o WA Chat usar modo WPP, precisará reimplementar ou adquirir novo WPPHelper.

### GAP-003 — wapi.js / scriptnew.js (injetados)
**Spec:** `sdd/10-browser-engine.md`
**Descrição:** Scripts JS injetados no WhatsApp Web. Implementam as ações reais (send, findChat, getChat, etc.). O protocolo exato com o WA Web não está documentado.
**Impacto:** Para reimplementar, seria necessário reverter o wapi.js também.

### GAP-004 — KeySecurity.dll (licença)
**Spec:** Security/licensing (sem SDD específica)
**Descrição:** Lógica de validação de licença está encapsulada em KeySecurity.dll. Não é possível saber como `CheckExecutingAssembly()` valida o hardware fingerprint.
**Impacto:** WA Chat precisará de novo sistema de licenciamento — oportunidade de migrar para modelo online/SaaS.

---

## Moderadas (impactam features específicas)

### GAP-005 — Schema real do SQLite
**Spec:** `sdd/03-scheduling-system.md`, `sdd/07-account-manager.md`, `sdd/08-auto-reply-bot.md`
**Descrição:** Sem DDL ou migration explícita. Schema inferido pelo código EF Code First.
**Impacto:** Para o WA Chat, o schema precisa ser projetado explicitamente — use o schema inferido como ponto de partida mas valide com engenharia reversa do db.db.
**Ação sugerida:** Executar o app e inspecionar db.db com SQLite Browser para confirmar colunas.

### GAP-006 — Auto-reply: lógica de matching
**Spec:** `sdd/08-auto-reply-bot.md`
**Descrição:** WaAutoReplyForm.cs não foi lido completamente. Algoritmo de matching (case sensitivity, "contém" vs "exato") é 🔴.
**Impacto:** Regras de auto-reply podem ter comportamento diferente do esperado.

### GAP-007 — Warmer: dataset e fluxo real
**Spec:** `sdd/09-warmer.md`
**Descrição:** RunWarmer.cs não foi lido. Fluxo de aquecimento, origem do dataset e número de mensagens por sessão são inferências.
**Impacto:** Feature de warmer pode ser reimplementada de forma diferente.

---

## Cosméticas (não bloqueiam reimplementação principal)

### GAP-008 — Ferramentas de grupo (8 formulários)
**Spec:** Não têm SDDs individuais
**Descrição:** GroupFinder, GroupGenerator, GroupsJoiner, GroupLinkVerify, GroupMemberAdder, GrabGroupActiveMembers, GrabGroupLinks, GetGroupMember foram analisados superficialmente.
**Impacto:** Para reimplementar essas ferramentas no WA Chat, análise adicional é necessária.

### GAP-009 — GmExtractorForm OldClassic (modo Selenium)
**Spec:** `sdd/04-extraction-gmap.md`
**Descrição:** O modo OldClassic do GMap extractor (via Selenium) não foi lido completamente. Suporta social media mas está sendo substituído pelo NewUI.
**Impacto:** Baixo — OldClassic pode ser descontinuado no WA Chat (NewUI é superior).

### GAP-010 — Community UIDs (@uid)
**Spec:** `sdd/01-campaign-engine-single.md`
**Descrição:** Números com sufixo @uid passam pela validação mas o changelog v3.6 indica que envio para UIDs de comunidades parou de funcionar.
**Impacto:** Feature marcada como "Pending" no legado — avaliar se WA Chat deve incluir.
