# Gerenciador de Contas (Multi-Conta)
> SDD gerado pelo Reversa Writer · 2026-06-02
> Componentes: `ManageAccounts.cs` + `WaSenderBrowser.cs` + `AddAccount.cs` + `AccountSettings.cs` + `SqLiteBaseRepository.cs` (sessões)

## Visão Geral
Módulo de gerenciamento de sessões WhatsApp para o modo multi-conta (browserType=2, WebView2). Cada "conta" é uma sessão de browser com perfil separado. O WaSenderBrowser abre uma aba WebView2 por sessão, permitindo que múltiplas contas estejam logadas simultaneamente e sejam alternadas durante o envio.

## Responsabilidades

- Listar sessões WA salvas no SQLite 🟢
- Adicionar nova sessão com nome personalizado 🟢
- Configurar proxy por conta (v3.6+) 🟢
- Abrir janela de browser com uma aba por sessão selecionada 🟢
- Identificar a sessão correta pelo `senderId` durante o envio 🟢
- Gerenciar estado de injeção WPP por aba (`_isWPPIJected`) 🟢
- Verificar sessões disponíveis na inicialização 🟢
- Criar sessão default ("Profile1") se banco vazio 🟢

## Interface

### `Session` (entidade SQLite)
| Campo | Tipo | Descrição |
|---|---|---|
| `ID` | `integer` PK | Auto-increment |
| `sesionID` | `string` (GUID) | Identificador único de sessão |
| `sessionName` | `string` | Nome de exibição |
| `isDefault` | `boolean` | Conta principal |
| `proxySettings` | `string` | Configurações de proxy (v3.6+) |

### `ConnectedAccountModel` (runtime)
| Campo | Tipo | Descrição |
|---|---|---|
| `ID` | `string` | ID da sessão no SQLite |
| `sesionID` | `string` | GUID da sessão |
| `sessionName` | `string` | Nome de exibição |
| `usedCount` | `int` | Counter para load balance (inicializa 0) |

### `WaSenderBrowser`
- Abre com `List<ConnectedAccountModel>` (multi-conta) ou sem parâmetros (single)
- Expõe `tabControl1` com uma aba `TabPage` por sessão
- Cada aba contém `WebView2 webView21` + `MainUC` (controles)

## Regras de Negócio

- Se banco de sessões vazio na inicialização: cria automaticamente sessão "Profile1" com `isDefault=true` 🟢
- Conta default aparece primeiro na lista (ordenação `isDefault desc`) 🟢
- Conta default exibida com sufixo "(Primary)" no nome 🟢
- `SingleLauncher`: se `browserType=1`, grid de contas oculto (WAPI não suporta multi-conta) 🟢
- Se nenhuma conta selecionada no Launcher: diálogo de erro → não avança 🟢
- Multi-conta desativa SafeMode automaticamente (só 1 conta pode fazer SafeMode check eficientemente) 🟢
- Load balance: conta com menor `usedCount` recebe próximo contato 🟢
- `Utils.GetWebViewById(browser, senderId)` — obtém WebView2 da aba pela ID de conta 🟢
- **Proxy formato:** URL única `protocol://user:pass@host:port` — suporta HTTP e SOCKS5 🟢 [Confirmado pelo usuário]
- **Crash de WebView2:** campanha continua com outras contas; conta crashada registrada como ERROR sem interromper o restante 🟢 [Confirmado pelo usuário]

## Fluxo Principal

### Adicionar conta (ManageAccounts/AddAccount)
1. `SqLiteBaseRepository().ReadData()` → lista sessões
2. Usuário preenche nome da sessão
3. `SqLiteBaseRepository().AddSession(name, null, isDefault)`

### Usar em campanha (WaSenderBrowser)
1. `SingleLauncher` seleciona contas marcadas no grid
2. `new WaSenderBrowser(selectedAccounts)` → abre janela
3. Para cada `ConnectedAccountModel`: abre aba WebView2 com `sessionName`
4. `CheckForSessions()` → navega para `web.whatsapp.com` em cada aba
5. Usuário escaneia QR em cada aba
6. `timerInitChecker` verifica `WPPHelper.isWaInited(wv)` para todas as abas
7. Ao todas inicializadas: `WPPHelper.InjectWapiSync()` em cada aba

### Durante envio (RunSingle)
1. `Utils.GetWebViewById(browser, item.senderId)` → obtém WebView2 correto
2. `Utils.GetTabPageById(browser, item.senderId)` → foca aba correta
3. `WPPHelper.isWPPinjected(wv)` → re-injeta se necessário

## Dependências

- `SqLiteBaseRepository` — CRUD de sessões 🟢
- `WPPHelper` — verificação e injeção de WPP por conta 🟢
- `Utils.GetWebViewById/GetTabPageById/GetMainUCId` — navegação entre contas 🟢

## Critérios de Aceitação

```gherkin
Dado que o usuário adicionou 3 sessões com nomes "Conta1", "Conta2", "Conta3"
Quando abre ManageAccounts
Então as 3 sessões são listadas com "Primary" na conta default

Dado que o modo é browserType=2 (WebView2)
  E o usuário selecionou 2 contas no SingleLauncher
Quando clica "Start Now"
Então WaSenderBrowser abre com 2 abas WebView2
  E espera QR scan nas 2 contas

Dado que a lista de contatos tem 100 números
  E swipeAccountAfterMessages=10
  E 2 contas selecionadas
Quando a campanha executa
Então os primeiros 10 contatos vão para Conta1
  E os próximos 10 para Conta2
  E continua alternando a cada 10
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|---|---|---|
| CRUD de sessões (SQLite) | Must | Persistência de contas |
| WaSenderBrowser multi-aba | Must | Core do multi-conta |
| Load balance por usedCount | Must | Distribuição justa |
| Re-injeção WPP durante campanha | Must | Confiabilidade do envio |
| Conta default automática | Should | UX para novo usuário |
| Proxy por conta | Should | Feature v3.6+ |
| Desativar SafeMode multi-conta | Should | Comportamento correto |

## Rastreabilidade de Código

| Arquivo | Classe / Função | Cobertura |
|---|---|---|
| `CodeHere/WASender/WaSenderBrowser.cs` | `WaSenderBrowser`, `CheckForSessions()` | 🟢 |
| `CodeHere/WASender/ManageAccounts.cs` | `ManageAccounts` | 🟡 |
| `CodeHere/WASender/DB/SqLiteBaseRepository.cs` | `AddSession`, `ReadData` | 🟢 |
| `CodeHere/WASender/RunSingle.cs` | conta assignment loop | 🟢 |
| `CodeHere/WASender/SingleLauncher.cs` | `init()`, `prepareCampaign()` | 🟢 |
| `CodeHere/WASender/Utils.cs` | `GetWebViewById`, `GetTabPageById` | 🟢 |
