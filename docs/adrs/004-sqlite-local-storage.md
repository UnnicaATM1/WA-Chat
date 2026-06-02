# ADR-004 — SQLite como Banco de Dados Local
> Retroativo — evidência: WASender.csproj (System.Data.SQLite), db.db

## Status
ATIVO

## Contexto
O sistema precisa persistir agendamentos, sessões de contas, regras de auto-reply e block list entre sessões do app.

## Decisão
Usar SQLite com Entity Framework 6 para persistência local. Banco em arquivo único (`db.db`) na pasta do executável.

## Motivação
- App desktop sem servidor — banco local elimina dependência de rede
- SQLite é zero-config e portátil
- EF6 reduz boilerplate de SQL

## Alternativas consideradas
- **JSON files**: usado para configurações simples (GeneralSettings), mas inadequado para queries relacionais
- **SQL Server LocalDB**: mais pesado, requer instalação
- **Arquivo XML**: sem suporte a queries

## Consequências
- ✅ Instalação zero-config
- ✅ Portabilidade (app portátil funciona do pendrive)
- ⚠️ Dois processos (WASender + ScheduleChecker) compartilham o mesmo arquivo — potencial lock de arquivo
- ⚠️ Sem migrations DDL — schema gerenciado implicitamente pelo EF Code First
- ⚠️ db.db não é criptografado — dados de sessão/regras acessíveis em plain text
