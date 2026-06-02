# Sistema de Agendamento
> SDD gerado pelo Reversa Writer · 2026-06-02
> Componentes: `ScheduleSingle.cs` + `AllSchedules.cs` + `ScheduleChecker.exe` + `PCUtils.checkSchedule()`

## Visão Geral
Sistema distribuído em dois processos que permite agendar campanhas (Single e Group) para execução futura. O processo principal (`WASender.exe`) gerencia CRUD de agendamentos; um processo separado (`ScheduleChecker.exe`) monitora o banco e spawna o WASender.exe no horário correto, mesmo com o app principal fechado.

## Responsabilidades

- Criar agendamento: serializar campanha completa como JSON no SQLite 🟢
- Editar/clonar agendamentos existentes 🟢
- Validar gap mínimo de 10 minutos entre agendamentos 🟢
- Validar data/hora no futuro 🟢
- Monitorar SQLite a cada 1 segundo (ScheduleChecker) 🟢
- Marcar agendamento MISSED após 3 minutos sem execução 🟢
- Spawnar WASender.exe com ScheduleId como argumento 🟢
- Registrar no Windows Registry para iniciar com o sistema 🟢
- Minimizar para tray quando o usuário fecha a janela 🟢
- Auto-encerrar quando não há mais agendamentos pendentes 🟢

## Interface

### Entrada — Criação via `ScheduleSingle`
| Campo | Tipo | Validação |
|---|---|---|
| `ScheduleName` | `string` | Obrigatório, não vazio |
| `datetime` | `DateTime` | > `DateTime.Now` |
| `jsonString` | `string` | JSON de `WASenderSingleTransModel` ou `WASenderGroupTransModel` |
| `Type` | `string` | `"SINGLE"` ou `"GROUP"` |

### `SchedulesModel`
| Campo | Tipo | Descrição |
|---|---|---|
| `Id` | `string` (GUID) | Chave primária |
| `ScheduleName` | `string` | Nome dado pelo usuário |
| `JsonString` | `string` | Campanha serializada |
| `Type` | `string` | `SINGLE` ou `GROUP` |
| `day`, `month`, `year` | `int` | Data de execução |
| `hour`, `minutes` | `int` | Hora de execução |
| `scheduleDatetime` | `DateTime` | Construído no load: `new DateTime(year,month,day,hour,minutes,0)` |
| `status` | `string` | `PENDING` \| `RUNNING` \| `COMPLETED` \| `MISSED` |
| `result` | `string` | HTML do relatório após conclusão |

### Parâmetros do ScheduleChecker (via args JSON)
`[colorScheme, título, "Running", msg_tentando, msg_já_rodando, msg_aguardando, "Exit", "Days", "Hours", "Minutes", "Next Schedule in", appPath]`

## Regras de Negócio

- **RN-006** Gap mínimo de 10 minutos entre agendamentos PENDING 🟢
- **RN-007** MISSED automático após 3 minutos do horário previsto sem execução 🟢
- **RN-014** ScheduleChecker registra-se no Registry `HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\Run` 🟢
- ScheduleChecker só spawna WASender se não houver instância rodando (verifica `Process.GetProcessesByName("WaSender")`) 🟢
- ScheduleChecker carrega schedules uma única vez na primeira tick — novos agendamentos criados depois não são detectados sem restart 🟢 (**bug — corrigir no WA Chat**)
- Auto-encerra se `Allpendings.Count == 0 AND AllpendingsOnly.Count == 0` 🟢
- **Recovery de RUNNING (WA Chat):** agendamentos em status RUNNING por mais de X minutos (ex: 30min) sem heartbeat devem ser resetados para FAILED ou PENDING. Crash silencioso não pode travar a fila. 🟢 [Confirmado pelo usuário]
- Ícone dinâmico: detecta tema claro/escuro via Registry para escolher ícone correto 🟢

## Fluxo Principal

### Criar agendamento (ScheduleSingle)
1. Usuário seleciona data/hora no `DateTimePicker` (formato `yyyy/MM/dd HH:mm`)
2. Valida: data no futuro + gap ≥ 10min + nome não vazio
3. Serializa campanha → `JsonConvert.SerializeObject(model)`
4. `INSERT` ou `UPDATE` no SQLite (baseado em `scheduleId == null`)
5. `waSenderForm.scheduleAdded(true)` → spawna ou reinicia ScheduleChecker.exe

### Monitor do ScheduleChecker (a cada 1s)
1. `PCUtils.checkSchedule()` → busca e marca MISSED (>3min)
2. Filtra `status==PENDING && scheduleDatetime <= Now` → `Allpendings`
3. Calcula e exibe countdown do próximo agendamento futuro
4. SE `Allpendings.Count >= 1`:
   - SE WASender não está rodando: `Process.Start(path + "\WASender.exe", scheduleId)`
   - SE está rodando: exibe aviso (só 1x via `WarningShowm`)
5. SE sem pendentes: `Application.Exit()`

## Fluxos Alternativos

- **Editar agendamento**: `AllSchedules` → click "Edit" na linha PENDING → reabre `ScheduleSingle` com `scheduleId` preenchido → `UpdateSchedule()`
- **Clonar**: cria novo agendamento com `scheduleId=null` (INSERT)
- **SendNow** (PENDING): força spawn imediato sem aguardar hora
- **Report** (COMPLETED): abre HTML do campo `result` no browser

## Dependências

- `SqLiteBaseRepository` — `InsertSchedule`, `UpdateSchedule`, `UpdateScheduleCompleted`, `getAllSchedules`, `getSchedulesById`, `updatescheduleStatus` 🟢
- `PCUtils.checkSchedule()` — carrega e classifica agendamentos 🟢
- `Process.Start("WASender.exe", scheduleId)` — comunicação entre processos via CLI 🟢
- `Registry.CurrentUser/LocalMachine` — auto-start Windows 🟢
- `WaSenderForm.scheduleAdded()` — gestão do processo ScheduleChecker 🟢

## Requisitos Não Funcionais

| Tipo | Requisito | Evidência | Confiança |
|---|---|---|---|
| Confiabilidade | Agendamentos executados mesmo com app fechado | ScheduleChecker.exe + Registry auto-start | 🟢 |
| Performance | Poll de 1 segundo no ScheduleChecker | `schedulerTimer.Interval = 1000` | 🟢 |
| Janela de execução | MISSED após 3 minutos (pode ser curta em PCs lentos) | `PCUtils.cs:80` | 🟢 |
| Isolamento | Só executa 1 campanha por vez (verifica `WaSender` rodando) | `ScheduleChecker.cs:248` | 🟢 |

## Critérios de Aceitação

```gherkin
Dado que o usuário criou uma campanha
  E escolheu data/hora 30 minutos no futuro
  E deu o nome "Campanha Manhã"
Quando o usuário clica em "Schedule Now"
Então o agendamento é salvo no SQLite com status PENDING
  E o ScheduleChecker.exe é iniciado (ou reiniciado)

Dado que há um agendamento PENDING para 10:00
  E são 10:01 e WASender.exe NÃO está rodando
Quando o ScheduleChecker faz seu tick
Então WASender.exe é lançado com o scheduleId como argumento
  E o status é atualizado para RUNNING

Dado que o usuário tenta criar agendamento para 10:05
  E já existe agendamento PENDING para 10:10
Quando o usuário clica em "Schedule Now"
Então o sistema exibe alerta de gap insuficiente (< 10 minutos)
  E o agendamento NÃO é salvo

Dado que PC estava desligado no horário do agendamento (10:00)
  E PC é ligado às 10:10
Quando PCUtils.checkSchedule() executa
Então o agendamento é marcado como MISSED (passou > 3 minutos)
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|---|---|---|
| Criação e persistência do agendamento | Must | Core do módulo |
| ScheduleChecker executa no horário | Must | Sem isso, scheduler não funciona |
| Validação de gap 10 minutos | Must | Previne conflitos de execução |
| Auto-start Windows (Registry) | Must | Agendamentos devem sobreviver reboot |
| Minimizar para tray | Must | UX — usuário não perde a janela |
| Editar/clonar agendamento | Should | Importante mas CRUD manual funciona |
| Countdown visual | Should | UX agradável |
| Relatório pós-execução | Should | Consulta histórica |
| Auto-encerrar sem pendentes | Could | Otimização de recursos |

## Rastreabilidade de Código

| Arquivo | Classe / Função | Cobertura |
|---|---|---|
| `CodeHere/WASender/ScheduleSingle.cs` | `ScheduleSingle.materialButton1_Click()` | 🟢 |
| `CodeHere/WASender/AllSchedules.cs` | `AllSchedules.loadData()` | 🟢 |
| `CodeHere/ScheduleChecker/ScheduleChecker.cs` | `ScheduleChecker.schedulerTimer_Tick()` | 🟢 |
| `CodeHere/ProjectCommon/PCUtils.cs` | `PCUtils.checkSchedule()` | 🟢 |
| `CodeHere/WASender/WaSenderForm.cs` | `scheduleAdded()`, `runScheduleChecker()` | 🟢 |
