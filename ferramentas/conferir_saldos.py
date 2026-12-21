"""Auditoria independente em centavos, com calendário civil do Python."""
import calendar
import re
from datetime import date, timedelta


def dados(p):
    return p.evaluate("Object.values(JSON.parse(localStorage['zelus:local:empresas']))[0]")


def conferir(p, hoje, ir):
    ir('/empresa')
    d = dados(p)
    dia, mes = str(hoje), str(hoje)[:7]
    ate = str(hoje + timedelta(days=30))
    saldo = d['empresa']['saldoInicial']
    caixa = saldo['valor'] if saldo else 0
    lucro = receber = pagar = entrou = fixos = 0
    meta = d['empresa'].get('meta')
    clientes = {c['id']: 0 for c in d.get('clientes', [])}
    for l in d['lancamentos']:
        entrada = l['tipo'] == 'entrada'
        v = l['valor'] if entrada else -l['valor']
        if l['previsto'] or l['data'] > dia:
            if l['data'] <= ate:
                if entrada:
                    receber += v
                else:
                    pagar -= v
            continue
        if saldo is None or l['data'] >= saldo['data']:
            caixa += v
        if l['categoria'] in ('aporte', 'retirada'):
            continue
        if l['data'].startswith(mes):
            lucro += v
        if l.get('clienteId'):
            clientes[l['clienteId']] += v
        if meta and entrada and meta['inicio'] <= l['data'] <= meta['fim']:
            entrou += v
    feitos = [(r['fixaId'], r['mes']) for r in d.get('registros', [])]
    assert len(feitos) == len(set(feitos)), feitos
    for c in d.get('contasFixas', []):
        fim = c.get('fim') or ate[:7]
        if c['inicio'] <= mes <= fim:
            fixos += c['valor']
        data = date.fromisoformat(c['inicio'] + '-01')
        while str(data)[:7] <= min(fim, ate[:7]):
            ultimo = calendar.monthrange(data.year, data.month)[1]
            if (c['id'], str(data)[:7]) not in feitos and str(data.replace(day=min(ultimo, c['dia']))) <= ate:
                pagar += c['valor']
            data += timedelta(days=ultimo)

    def comparar(elemento, *valores):
        texto = elemento.inner_text()
        encontrados = [int(x.replace('.', '').replace(',', '')) * (-1 if s in ('−', '-') else 1)
                       for s, x in re.findall(r'([−+-]?)\s*R\$\s*([\d.]+,\d\d)', texto)]
        assert encontrados[:len(valores)] == list(valores), (texto, valores)

    def cartao(nome):
        return p.get_by_role('button', name=re.compile('^' + nome)).first
    comparar(cartao('Caixa hoje'), caixa)
    comparar(cartao('Lucro de'), lucro)
    comparar(cartao('Próximos 30 dias'), receber, pagar)
    if meta:
        comparar(cartao('Meta até'), entrou)
    ir('/empresa/contas-fixas')
    if fixos or p.get_by_text('Por mês', exact=True).count():
        comparar(p.get_by_text('Por mês', exact=True).locator('..'), fixos)
    ir('/empresa/clientes')
    if any(c['concluidoEm'] for c in d.get('clientes', [])):
        cartao('Concluídos').click()
    for c in d.get('clientes', []):
        comparar(p.get_by_text(c['nome'], exact=True).locator('xpath=ancestor::button'), clientes[c['id']])
    return caixa, lucro, receber, pagar, entrou, fixos, len(clientes)
