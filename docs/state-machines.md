# Máquinas de Estado — WA Cha
> Gerado pelo Reversa Detective · 2026-06-02

---

## 1. CampaignStatusEnum — Status da Campanha em Execução

```mermaid
stateDiagram-v2
    [*] --> NotStarted : initBackgroundWorker()
    NotStarted --> Running : btnStartClick()
    Running --> Paused : materialButton1_Click (Pause)
    Paused --> Running : btnStartClick() quando Paused
    Running --> Finish : campaign_completed()
    Running --> Stopped : materialButton2_Click (Stop)
    Running --> Error : exceção não tratada
    NotStarted --> Starting : (transição interna)
    Starting --> Running : worker iniciado
    Running --> GettingEmailIds : NewUI.startcheckingEMailIds()
    GettingEmailIds --> Finish : todos e-mails coletados
    Running --> NoPollFound : GetPollResults sem polls
    Paused --> Stopped : materialButton2_Click
    Finish --> [*]
    Stopped --> [*]
```

**Estados possíveis:**
| Estado | Cor | Descrição |
|---|---|---|
| `NotStarted` | Laranja | Campanha configurada, aguardando início |
| `Starting` | Cinza | Iniciando (transitório) |
| `Running` | Verde | Enviando mensagens ativamente |
| `Paused` | Azul | Pausada — loop `while(IsPaused)` aguardando |
| `Stopped` | Vermelho | Interrompida pelo usuário — `IsStopped=true` |
| `Finish` | Cinza escuro | Concluída — relatório gerado |
| `Error` | Vermelho escuro | Erro não recuperável |
| `GettingEmailIds` | Verde | Sub-estado NewUI: coletando e-mails dos websites |
| `NoPollFound` | Vermelho | GetPollResults: nenhuma poll encontrada |

---

## 2. InitStatusEnum — Status de Inicialização do Browser WA

```mermaid
stateDiagram-v2
    [*] --> NotInitialised : form aberto
    NotInitialised --> Initialising : btnInitWA_Click()
    Initialising --> Initialised : timerInitChecker detecta WA carregado
    Initialising --> Unable : ChromeDriver/erro de sessão
    Initialised --> Stopped : _testClass_OnUpdateStatus (sessão expirada)
    Unable --> Initialising : usuário tenta novamente
    Initialised --> [*] : formulário fechado
    Stopped --> [*] : formulário fechado
    Initialising --> Error_Click_on_Start : erro parcial
    Error_Click_on_Start --> Initialising : usuário clica em Start novamente
```

**Estados possíveis:**
| Estado | Cor | Descrição |
|---|---|---|
| `NotInitialised` | Laranja | Browser não aberto |
| `Initialising` | Cinza | Aguardando QR scan / carregamento WA |
| `Initialised` | Verde | WhatsApp Web carregado e pronto para uso |
| `Unable` | Vermelho escuro | Falha ao inicializar (driver desatualizado, etc.) |
| `Stopped` | Vermelho | Sessão expirou ou foi encerrada externamente |
| `Error_Click_on_Start` | Vermelho | Erro parcial — pede ao usuário clicar Start novamente |

---

## 3. ScheduleStatus — Status do Agendamento

```mermaid
stateDiagram-v2
    [*] --> PENDING : InsertSchedule() ou UpdateSchedule()
    PENDING --> RUNNING : ScheduleChecker spawna WASender.exe
    RUNNING --> COMPLETED : campaign_completed() → UpdateScheduleCompleted()
    PENDING --> MISSED : PCUtils.checkSchedule() → passou 3min sem executar
    MISSED --> [*]
    COMPLETED --> [*]
    RUNNING --> PENDING : (teórico — se WASender crasha antes de completar)
```

**Transições e responsáveis:**
| Transição | Responsável | Condição |
|---|---|---|
| → PENDING | `ScheduleSingle` | Ao salvar agendamento |
| PENDING → RUNNING | `ScheduleChecker.cs` | `scheduleDatetime <= DateTime.Now` |
| RUNNING → COMPLETED | `RunSingle/RunGroup` | `campaign_completed()` |
| PENDING → MISSED | `PCUtils.checkSchedule()` | Passou > 3 minutos sem executar |

---

## 4. SendStatusEnum — Status de Envio por Contato

```mermaid
stateDiagram-v2
    [*] --> (checking) : início do loop
    (checking) --> BlockListed_Ignored : número na block list
    (checking) --> ContactNotFound : filterNumbersBeforeSending e não validado
    (checking) --> SafeMode_Ignored : safeMode=true e não está em chat
    (checking) --> LoggedOut : conta deslogada durante envio
    (checking) --> Available : número válido e pronto
    Available --> Success : SendMessageSync() sem exceção
    Available --> Failed : SendMessageSync() com exceção
    BlockListed_Ignored --> [*]
    ContactNotFound --> [*]
    SafeMode_Ignored --> [*]
    LoggedOut --> [*]
    Success --> [*]
    Failed --> [*]
```

**Aparência no relatório:**
| Status | Ícone | Descrição |
|---|---|---|
| `Success` | ✅ verde | Mensagem enviada com sucesso |
| `Failed` | ❌ vermelho | Erro durante envio |
| `BlockListed_Ignored` | ❌ | Número na block list |
| `SafeMode_Ignored` | ❌ | Safe mode: não há chat existente |
| `ContactNotFound` | ❌ | Número não tem WA ou não foi validado |
| `LoggedOut` | ❌ | Conta deslogou durante a campanha |
| `Available` | — | Estado intermediário após validação do NumberFilter |
