# Domínio — WA Cha (WA Sender)
> Gerado pelo Reversa Detective · 2026-06-02

---

## Glossário de Domínio

| Termo | Definição |
|---|---|
| **Campaign** (Campanha) | Conjunto de mensagens enviadas para uma lista de contatos ou grupos. Tem nome, mensagens, anexos e configurações de delay. Pode ser Single (individual) ou Group. |
| **Contact Sender** | Modalidade de envio para lista de números individuais. Identificado por número + nome + parâmetros extras. |
| **Group Sender** | Modalidade de envio para lista de grupos WA identificados por GroupId + Name. |
| **Message Slot** | Um dos 5 slots de mensagem disponíveis por campanha. Cada slot pode ter texto, anexos, polls e botões. Null = não usado. |
| **Key Marker** | Marcador de personalização no formato `{{NomeColuna}}` — substituído pelo valor da coluna correspondente do Excel no momento do envio. Ex: `{{nome}}` → "João". |
| **Friendly Number** | Número intercalado na lista real de envio para simular atividade humana e evitar banimento por spam. Aparece como "FriendlyNumber" no relatório. |
| **Safe Mode** | Modo conservador: o sistema só envia para números que já estão em chat existente no WA do remetente. Evita enviar para números desconhecidos. |
| **Unsafe Mode** | Envia para todos os números válidos no WA, mesmo que não haja histórico de conversa. |
| **Number Filter** | Processo de verificar quais números da lista são WhatsApp válidos antes do envio. Pode ser feito antes (QuickFilter) ou pulado. |
| **Schedule** | Agendamento de uma campanha para execução futura. Serializa toda a configuração da campanha em JSON armazenado no SQLite. |
| **ScheduleChecker** | Processo separado que monitora o banco e lança WASender.exe quando chega a hora de um agendamento. |
| **Session** | Instância de conta WhatsApp logada no browser (WebView2 mode). Cada sessão tem ID único e nome. |
| **Warmer** | Ferramenta de aquecimento de conta: envia mensagens entre contas "amigas" para construir reputação antes de campanhas maiores. |
| **Auto-Reply Bot** | Bot que monitora mensagens recebidas e responde automaticamente com base em regras de trigger → resposta. |
| **Block List** | Lista de números que devem ser ignorados em todas as campanhas. Verificação automática antes de cada envio. |
| **Rebranding** | O sistema suporta ser vendido/rebranded como produto white-label — o nome `Config.AppName` é configurável. |
| **Internal Update** | Mecanismo de atualização silenciosa de arquivos (JS injection, configurações) baixados de servidor remoto. |
| **Poll** | Enquete enviada via WhatsApp. Cada mensagem pode ter múltiplas polls. |
| **Button** | Botão interativo WA (DEPRECATED em v3.6 — WhatsApp removeu suporte via API web). |
| **browserType** | Configuração que define o motor de automação: 1=WAPI (Selenium+ChromeDriver), 2=WPP (WebView2+WPPHelper). |
| **WAPI / WAPIHelper** | Camada de automação baseada em Selenium que injeta `wapi.js` no Chrome/Edge via ChromeDriver. |
| **WPP / WPPHelper** | Camada de automação baseada em WebView2 que injeta script WPP. Suporta multi-conta. |
| **Report** | Relatório HTML gerado ao final de cada campanha com status de cada contato/grupo (Success/Failed/etc). |

---

## Regras de Negócio

### RN-001 — Máximo de 5 mensagens por campanha 🟢 CONFIRMADO
Cada campanha (Single ou Group) suporta exatamente 5 slots de mensagem. Slots não preenchidos são null e ignorados no envio.

### RN-002 — Normalização de número obrigatória 🟢 CONFIRMADO
Todo número processado passa por normalização antes do envio:
- Remove `+`, espaços (normal e não-quebrável), hífens, `/`, `\`, `(`, `)`, `，`
- Números com sufixo `@uid` são tratados como UIDs internos — pulam validação WA

### RN-003 — Países com normalização especial 🟢 CONFIRMADO
Números com prefixo `55` (Brasil), `225` (Costa do Marfim) e `54` (Argentina) passam por `queryExists()` que consulta o WA para obter o formato correto do número antes do envio. Isso resolve conflito entre formatos com/sem dígito 9.

### RN-004 — Block List tem prioridade sobre todos os outros filtros 🟢 CONFIRMADO
Um número bloqueado é ignorado independente de Safe Mode, validação WA ou qualquer outra configuração.

### RN-005 — Safe Mode verifica existência de chat antes do envio 🟢 CONFIRMADO
Se `isSafeMode=true`, o sistema chama `getChat(number)` antes de cada envio. Se o retorno for false, o contato recebe status `SafeMode_Ignored` e a mensagem não é enviada.

### RN-006 — Agendamentos exigem gap mínimo de 10 minutos 🟢 CONFIRMADO
Ao criar ou editar um agendamento, o sistema verifica se há outro PENDING no intervalo de 10 minutos. Validação é bidirecional (compara diff de datas).

### RN-007 — Agendamento MISSED após 3 minutos 🟢 CONFIRMADO
Se um agendamento PENDING passou há mais de 3 minutos sem ser executado (PC desligado ou ScheduleChecker não rodava), seu status é automaticamente atualizado para MISSED.

### RN-008 — FriendlyNumbers são intercalados por N contatos reais 🟢 CONFIRMADO
A lista de contatos é dividida em chunks de `sendTofriendlyNumbersAfterMessages` contatos. Após cada chunk, os números amigáveis são inseridos. O objetivo declarado é anti-spam/anti-ban.

### RN-009 — Balanceamento de contas por mínimo de uso 🟢 CONFIRMADO
Em modo multi-conta, o sistema distribui contatos entre as contas disponíveis usando o algoritmo: escolhe sempre a conta com menor `usedCount`. A cada `swipeAccountAfterMessages` envios, incrementa o counter da conta e recalcula.

### RN-010 — Botões interativos estão desativados (DEPRECATED) 🟢 CONFIRMADO
`Strings.EnableButtons = false` — WhatsApp removeu suporte a botões via API web em v3.6 (Jan 2025). O código ainda existe mas está comentado/desabilitado.

### RN-011 — Ativação é por hardware fingerprint 🟢 CONFIRMADO
A licença é vinculada ao hardware (CPU, placa-mãe, disco, MAC). Chave gerada pelo WaSenderKeyGen usando o fingerprint + código de compra do CodeCanyon. Não é transferível.

### RN-012 — Relatório é gerado em HTML e aberto no browser padrão 🟢 CONFIRMADO
Ao final de cada campanha, um arquivo HTML temporário é gerado com Bootstrap CSS embutido, mostrando status de cada contato/grupo. O arquivo é aberto via `Process.Start(tmpfile)`.

### RN-013 — Modo de mensagens: Send All vs Rotate 🟢 CONFIRMADO
`IsRotateMessages=false` → envia todas as mensagens preenchidas para cada contato.
`IsRotateMessages=true` → escolhe aleatoriamente UMA das mensagens para cada contato.

### RN-014 — ScheduleChecker inicia com o Windows 🟡 INFERIDO
O ScheduleChecker registra-se no Registry para iniciar automaticamente com o Windows, garantindo que agendamentos sejam executados mesmo sem o app principal aberto.

### RN-015 — Link Preview é configurável por campanha 🟡 INFERIDO
Se a mensagem contém URL e `disableLinkPreview=false`, o sistema usa `sendTextMessageWithPreview()` em vez de `SendMessage()`. Configurável em GeneralSettings.

### RN-016 — Rebranding: nome do app é configurável 🟡 INFERIDO
`Config.AppName` define o nome exibido. Toda a UI usa essa constante — permite white-label sem recompilar (via arquivo de configuração).

### RN-017 — Ferramentas individuais podem ser desativadas por rebrander 🟢 CONFIRMADO
Cada ferramenta do menu Tools tem um flag booleano em `Strings.cs` (`Get_Group_Member`, `WhatsApp_Number_Filter`, etc.). Setar para `false` remove a ferramenta do dashboard. Permite customização por rebrander.

---

## Evolução Histórica (via ChangeLogs)

| Versão | Data | Decisão relevante |
|---|---|---|
| 1.4.0 | 2021 | Origem — bulk sender básico |
| 1.7.0 | Mar 2022 | Parameterized messages ({{campo}}) |
| 2.0.0 | Abr 2022 | Suporte multilingual (15 idiomas) |
| 2.5.0 | Jul 2022 | Chat Buttons adicionados |
| 2.7.0 | Fev 2023 | Key markers em captions; auto-remove + e espaços |
| 3.0.0 | Ago 2023 | Multi-conta; ativação vinculada ao CodeCanyon |
| 3.3.0 | Mai 2024 | **Major**: Scheduler, FriendlyList, envio para UIDs de comunidades |
| 3.5.0 | Set 2024 | Call-to-action buttons |
| 3.6.0 | Jan 2025 | **Buttons DEPRECATED** (WA removeu); Group Warmer; Proxy por conta |

---

## Lacunas de Conhecimento 🔴

| # | Lacuna | Impacto |
|---|---|---|
| L001 | Algoritmo exato do WAPIHelper e WPPHelper (DLLs fechadas) | Alto — lógica real de envio é opaca |
| L002 | Schema real do SQLite (sem DDL ou migration) | Médio — inferido por uso |
| L003 | Detalhes do wapi.js e scriptnew.js (JS injetado) | Alto — protocolo WA Web não documentado |
| L004 | Critério exato de `isAuthenticated` do WPPHelper | Médio — pode ser sessão WA expirada |
| L005 | Lógica interna do KeySecurity.dll para validação de licença | Alto — sistema de licença opaco |
| L006 | Envio para UIDs de comunidades (marcado como "não funcionando" em v3.6) | Baixo — feature pendente |
