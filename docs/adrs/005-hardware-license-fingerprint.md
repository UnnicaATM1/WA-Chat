# ADR-005 — Licenciamento por Hardware Fingerprint
> Retroativo — evidência: ChangeLog_3.0.0.txt, Security/FingerPrint.cs, KeySecurity.dll

## Status
ATIVO — implementado desde v3.0 (Ago 2023)

## Contexto
O sistema é vendido como produto white-label/rebranding no CodeCanyon. Antes da v3.0, o sistema de ativação era mais simples. Com o crescimento, a necessidade de controlar pirataria aumentou.

## Decisão
Vincular a licença ao hardware do computador via fingerprint (CPU ID + placa-mãe + disco + MAC). O WaSenderKeyGen gera a chave combinando fingerprint + purchase code do CodeCanyon. A validação é feita via `WAPIHelper.CheckExecutingAssembly()` / `WPPHelper.CheckExecutingAssembly()`.

## Motivação
- Prevenir que uma única licença seja usada em múltiplos PCs
- Proteger a renda dos rebranders (distribuidores pagam por licença por instância)

## Alternativas consideradas
- **Licença por usuário (online)**: requer servidor de validação — custo e dependência de rede
- **Obfuscação apenas**: mais fácil de contornar
- **Chave serial simples**: transferível — não previne pirataria

## Consequências
- ✅ Dificulta cópia não autorizada
- ✅ Obfuscação Eazfuscator adiciona camada extra de proteção
- ⚠️ Usuário perde licença se trocar hardware (requer nova ativação)
- ⚠️ Validação em WAPIHelper/WPPHelper (DLLs fechadas) — lógica de revogação opaca
- 🔴 LACUNA para WA Chat: definir modelo de licença (por hardware, por conta SaaS, por assinatura)
