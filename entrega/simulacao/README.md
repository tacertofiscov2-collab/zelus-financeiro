# Simulação local

As seis últimas execuções passaram. Foram 280 ações e 28 conferências dos valores, em 66min16s somados entre processos simultâneos. O cronômetro monotônico mede o tempo real desde o início do cadastro até a última verificação, sem incluir o avanço do calendário virtual.

| Semente | Motor | Tela | Data inicial | Ações | Segundos | Log |
|---|---|---|---|---:|---:|---|
| 1 | Chromium | 375×548 | 31/12/2027 | 40 | 621,6 | [1](chromium-1-1797846145.log) |
| 2 | WebKit | 375×677 | 28/02/2028 | 30 | 688,5 | [2](webkit-2-1797846247.log) |
| 3 | Chromium | 390×844 | 29/02/2028 | 40 | 603,9 | [3](chromium-3-1797846068.log) |
| 4 | WebKit | 1280×800 | 31/03/2028 | 30 | 717,5 | [4](webkit-4-1797846146.log) |
| 5 | Chromium | 1280×800 | 31/01/2028 | 80 | 601,5 | [5](chromium-5-1797847164.log) |
| 6 | WebKit | 375×548 | 31/12/2027 | 60 | 742,9 | [6](webkit-6-1797846786.log) |

Cada linha informa a ordem, os segundos decorridos, o dia, a pessoa antes da ação e a operação sorteada. Quando falta um cliente ativo ou uma meta, o simulador cria o registro. Cada linha `saldos` registra, em centavos, caixa, lucro, a receber, a pagar, entradas da meta e total fixo, seguidos da quantidade de clientes conferidos individualmente. A ausência de meta vale zero no log.

## Como repetir

Use o modo local sem variáveis do Supabase. Rode `npm run build` e depois `npm run preview`. Com Python e os motores do Playwright instalados, em outro terminal, execute por exemplo

```sh
python ferramentas/simular_uso.py --semente 3 --motor chromium --altura 844 --data 2028-02-29 --minutos 10
python ferramentas/rodar_conferencia.py webkit http://localhost:4173 /tmp/zelus-webkit
```

A semente repete a ordem e os valores. A velocidade da máquina determina a quantidade de ações. Cada execução termina no primeiro bloco completo de dez após o prazo. A semente 6 usou 11 minutos, as outras 10. Não refaça o build durante os testes, pois a prévia lê os arquivos de dist.

## Tentativas anteriores

Os demais 15 logs têm um PNG com o mesmo nome e não entram nos totais. Houve bloqueio da telemetria, conflito do relógio virtual com animações, retorno por uma aba que substitui a URL, seletor incorreto de edição, empate de horário no histórico, alertas de corte por setas com margem negativa e arquivos temporariamente ausentes durante o build. Os ajustes foram no simulador e no ambiente de teste. Os defeitos reproduzidos no produto estão em [BUGS.md](../../BUGS.md).
