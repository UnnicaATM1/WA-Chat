# ADR-003 — ScheduleChecker como Processo Separado
> Retroativo — evidência: ChangeLog_3.3.0.txt (Mai 2024), ScheduleChecker.cs

## Status
IMPLEMENTADO

## Contexto
O sistema de agendamento precisa executar campanhas no horário correto, mesmo que o app principal (WASender.exe) esteja fechado.

## Decisão
Criar um executável separado (`ScheduleChecker.exe`) que:
- Roda em background como ícone na bandeja do sistema
- Registra-se no Registry para iniciar com o Windows
- Monitora o SQLite a cada 1 segundo
- Spawna WASender.exe com o ID do agendamento quando chega a hora

## Motivação
- WASender.exe é uma app WinForms pesada (WebView2, Selenium) — manter rodando constantemente desperdiça recursos
- O scheduler precisa ser leve e rodar continuamente em background

## Alternativas consideradas
- **Windows Task Scheduler**: mais robusto mas exige configuração manual pelo usuário
- **Thread background no WASender.exe**: app precisaria ficar aberto
- **Serviço Windows**: mais complexo para instalar/desinstalar

## Consequências
- ✅ App principal pode ser fechado — agendamentos continuam funcionando
- ✅ Leve (processo simples com timer)
- ⚠️ Comunicação via SQLite compartilhado — possível race condition se dois processos acessam simultaneamente
- ⚠️ `schedules` carregado uma única vez — novos agendamentos criados depois não são detectados sem reiniciar o ScheduleChecker
- ⚠️ Path hardcoded: `C:\Program Files (x86)\TrendingApps\WaSenderSetUp` como fallback
