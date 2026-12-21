import re
from conferir_saldos import dados


def fixa(self, acao, i, n):
    p, b = self.p, self.botao
    funcionario = acao in ('salario', 'desligar') or (acao == 'alterar' and self.r.choice([True, False]))
    rota = '/empresa/' + ('funcionarios' if funcionario else 'contas-fixas')
    self.ir(rota)
    nome = ('João ' if funcionario else 'Luz ') + str(i)
    b('Adicionar$')
    self.valor(n)
    b('Continuar')
    p.get_by_label('Nome', exact=True).fill(nome)
    if not funcionario:
        p.get_by_role('group', name='Categoria').get_by_role('button', name='Galpão e contas').click()
        p.get_by_role('switch', name=re.compile('^Valor muda')).click()
    b('Salvar')
    p.get_by_role('dialog').wait_for(state='hidden')
    conta = next(c for c in dados(p)['contasFixas'] if c['nome'].endswith(nome))
    if acao in ('pagar', 'pular'):
        self.ir('/empresa/proximos')
        p.get_by_role('button', name=re.compile(nome + r'\b')).first.click()
        self.verificar()
        if acao == 'pagar':
            b('Marcar como pago')
        else:
            b('Não paguei este mês')
            b('Não paguei ')
        p.get_by_role('dialog').wait_for(state='hidden')
        assert any(r['fixaId'] == conta['id'] and r['situacao'] == ('pulada' if acao == 'pular' else 'lancada')
                   for r in dados(p)['registros'])
    elif acao in ('desligar', 'alterar'):
        b(nome + r'\b')
        if acao == 'desligar':
            b('Desligar')
            p.get_by_role('dialog').get_by_role('button', name='Desligar', exact=True).click()
        else:
            b('(Salário|Valor) por mês')
            self.valor(2)
            b('Pronto')
            b('Salvar')
        p.get_by_role('dialog').wait_for(state='hidden')
        assert conta not in dados(p)['contasFixas']
