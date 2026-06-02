# User Story — Agendamento de Campanhas
> WA Chat · 2026-06-02

## Épico
Configurar e gerenciar campanhas para execução automática em data/hora futura.

---

## US-09: Criar agendamento com nome e data

**Como** operador
**Quero** agendar uma campanha para uma data e hora específica com um nome identificável
**Para que** eu execute campanhas fora do horário de trabalho

### Critérios de Aceitação

```gherkin
Dado campanha de contatos configurada
Quando operador clica "Schedule", informa nome "Promo Sexta" e data "2026-06-05 18:00"
Então o agendamento é salvo com status PENDING
  E ScheduleChecker.exe é iniciado

Dado que já existe agendamento PENDING para 18:05
Quando operador tenta criar agendamento para 18:10
Então sistema exibe alerta: gap menor que 10 minutos
  E o agendamento NÃO é salvo

Dado agendamento para data no passado
Quando operador tenta salvar
Então sistema exibe erro: "Data e hora inválida"
```

---

## US-10: Visualizar e gerenciar agendamentos

**Como** operador
**Quero** ver todos os agendamentos em uma tela e poder editar, clonar ou excluir
**Para que** eu mantenha controle sobre campanhas futuras

### Critérios de Aceitação

```gherkin
Dado múltiplos agendamentos com diferentes status
Quando operador abre "All Schedules"
Então a lista exibe Nome, Tipo (Single/Group), Data, Status
  E agendamentos PENDING têm botão "Edit" habilitado
  E agendamentos COMPLETED têm botão "Report" habilitado
  E todos têm botão "Clone" e "Delete"

Dado agendamento PENDING
Quando operador clica "Edit"
Então a tela de Schedule abre com dados preenchidos
  E ao salvar, o agendamento é ATUALIZADO (não duplicado)

Dado agendamento COMPLETED
Quando operador clica "Report"
Então o relatório HTML da campanha é aberto no browser
```

---

## US-11: Executar agendamento mesmo com app fechado

**Como** operador
**Quero** que campanhas agendadas executem automaticamente no horário, mesmo sem o app aberto
**Para que** eu não precise ficar monitorando o computador

### Critérios de Aceitação

```gherkin
Dado agendamento PENDING para 08:00
  E WASender.exe está fechado
  E ScheduleChecker.exe está rodando na bandeja
Quando o relógio marca 08:00
Então ScheduleChecker.exe lança WASender.exe com o scheduleId
  E a campanha executa automaticamente
  E ao concluir, status muda para COMPLETED

Dado que PC reiniciou antes do horário do agendamento
Quando PC inicializa
Então ScheduleChecker.exe inicia automaticamente (via Registry)
  E retoma o monitoramento
```
