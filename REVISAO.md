# Checklist de revisão (antes do merge)

Revisar a mudança contra o BRIEF.md (ou a tarefa). Quem revisa não é quem escreveu.

## Relatar só o que afeta o funcionamento
- [ ] Cada item pedido foi feito? O que faltou?
- [ ] O "pronto quando" foi verificado, com evidência (comando + saída, ou print em entrega/prints/)?
- [ ] Estados vazio, carregando e erro existem onde a tela busca ou grava dados?
- [ ] Dados do usuário: só ele lê e altera o que é dele? Validação no servidor?
- [ ] Alguma chave, segredo ou dado pessoal exposto no código ou no log?
- [ ] Mudou algo fora do escopo (arquivos não citados, renomeações, dependências novas)?
- [ ] Regra de negócio nova tem teste?
- [ ] Quebra no celular (390px) ou no fluxo principal?
- [ ] Algo marcado como MOCK que deveria ser real (ou o contrário)?

## Ignorar
Estilo, preferência de nome, formatação, "poderia ser mais elegante".

## Formato
Lista curta: problema → arquivo/linha → por que afeta o funcionamento → correção sugerida. Sem problemas: "Revisão: ok".
