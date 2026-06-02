# ADR-002 — Botões Interativos Removidos (v3.6 - Jan 2025)
> Retroativo — evidência: ChangeLog_3.6.0.txt, Strings.EnableButtons=false

## Status
IMPLEMENTADO — botões desativados desde Jan 2025

## Contexto
O WhatsApp Web parou de suportar o envio de botões interativos via API não-oficial (WAPI/WPP). Versões anteriores (2.5.0+) tinham suporte a Chat Buttons e CTA Buttons.

## Decisão
Desativar completamente os botões via `Strings.EnableButtons = false`. O código foi mantido mas comentado/inacessível.

## Motivação
- WhatsApp removeu o endpoint/mecanismo que permitia enviar mensagens com botões via automação web
- Continuar mostrando a opção causaria confusão ao usuário

## Alternativas consideradas
- **Remover código completamente**: rejeitado — possibilidade de reativar se WA restaurar suporte
- **Manter visível com aviso**: rejeitado — confunde usuário

## Consequências
- ✅ UI mais limpa — painel de botões ocultado
- ✅ Sem erros por feature quebrada
- ⚠️ ~200 linhas de código morto (buttonsModelList, CommonGenerateButtons, etc.)
- 🔴 LACUNA para WA Chat: verificar se WhatsApp Business API oficial suporta botões
