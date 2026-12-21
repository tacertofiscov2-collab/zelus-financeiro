# Bugs reproduzidos no modo local

## 1. Meta inválida substituía a anterior — alta, corrigido

Depois de salvar uma meta válida, chamar `salvarMeta` com 30/02/2028 como início, mês 13 no fim, centavos fracionários, NaN ou valor acima de 99.999.999.999 centavos. O armazenamento aceitava a troca e convertia NaN em nulo. Agora recusa a operação e mantém a meta anterior. Cobertura em `src/dados/limites.test.ts`, cinco casos de “recusa meta inválida”. O limite já existe em `empresas_meta_completa`.

## 2. Repetição do desfazer duplicava a saída — alta, corrigido

No repositório local, excluir um lançamento, restaurá-lo com `adicionar` e repetir a restauração do mesmo ID. O saldo era afetado duas vezes. Agora o repositório rejeita IDs repetidos antes de salvar qualquer item do lote. Cobertura em `src/dados/limites.test.ts`, “desfazer restaura a mesma saída”. A reprodução foi direta na camada de dados. Não foi demonstrado toque duplo na interface.

As duas correções são locais. Não houve alteração no banco nem publicação.
