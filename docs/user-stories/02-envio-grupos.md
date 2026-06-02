# User Story — Envio em Massa para Grupos
> WA Chat · 2026-06-02

## Épico
Envio de mensagens WhatsApp para listas de grupos.

---

## US-06: Importar grupos e iniciar campanha para grupos

**Como** operador
**Quero** carregar uma lista de grupos WA (com GroupId) e enviar mensagens para todos
**Para que** eu alcance membros de múltiplos grupos com uma única campanha

### Critérios de Aceitação

```gherkin
Dado lista de 10 grupos importada via Excel (GroupName + GroupId)
  E 1 mensagem de texto configurada
  E conta WA inicializada
Quando operador clica "Iniciar Campanha de Grupo"
Então sistema envia a mensagem para cada grupo em sequência
  E relatório exibe status por grupo: Success / Failed

Dado que um GroupId expirou ou é inválido
Quando sistema tenta enviar
Então status do grupo é "Failed"
  E loop continua para próximo grupo
```

---

## US-07: Usar ChooseGroup para selecionar grupos do WA

**Como** operador
**Quero** selecionar grupos diretamente da minha lista WA, sem precisar saber o GroupId
**Para que** eu evite erros de ID incorreto

### Critérios de Aceitação

```gherkin
Dado que conta WA está inicializada
Quando operador abre "Choose Group"
Então a lista de grupos disponíveis na conta é exibida
  E operador pode selecionar múltiplos grupos
  E os grupos selecionados preenchem o grid automaticamente
```

---

## US-08: Agendar campanha de grupo para o futuro

**Como** operador
**Quero** agendar uma campanha de grupo para ser enviada numa data/hora específica
**Para que** o envio ocorra no melhor horário de engajamento sem precisar estar presente

### Critérios de Aceitação

```gherkin
Dado campanha de grupo configurada com 5 grupos
Quando operador clica "Schedule" e escolhe data/hora futura
Então o agendamento é salvo no banco
  E ScheduleChecker.exe é iniciado em background
  E na data/hora configurada, WASender.exe é lançado automaticamente
  E a campanha de grupo é executada sem interação do operador
```
