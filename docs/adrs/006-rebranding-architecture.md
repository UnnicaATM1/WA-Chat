# ADR-006 — Arquitetura de Rebranding (White-Label)
> Retroativo — evidência: Strings.cs, Config.AppName, ChangeLog_3.0.0.txt

## Status
ATIVO

## Contexto
O WA Sender é distribuído como produto white-label no CodeCanyon. Compradores (rebranders) recebem o código-fonte e redistribuem com sua própria marca.

## Decisão
Centralizar todo o nome do app em `Config.AppName`. Cada ferramenta do dashboard é controlada por um flag booleano em `Strings.cs`. O logo é o recurso `LogoWA.ico`. O idioma default é configurável.

## Motivação
- Rebranders precisam customizar sem modificar código espalhado em toda a UI
- Um ponto único de mudança reduz erros

## Consequências
- ✅ Customização simples para rebranders
- ✅ Feature flags permitem versões "Lite" sem certas ferramentas
- ⚠️ Strings são `readonly static` — carregadas na inicialização, não recarregam dinamicamente
- ⚠️ Obfuscação Eazfuscator no Release complica debugging para rebranders
- 🔴 LACUNA para WA Chat: definir se WA Chat será produto único ou também white-label
