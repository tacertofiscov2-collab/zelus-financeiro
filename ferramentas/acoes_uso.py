from acoes_fixas import fixa
import re
import secrets
from datetime import timedelta
from conferir_saldos import dados

BASE = 'http://localhost:4173'


class Uso:
    def __init__(self, p, rng, hoje, verificar):
        self.p, self.r, self.hoje, self.verificar = p, rng, hoje, verificar
        self.senha = secrets.token_hex(8)
        self.pessoa = 'Lucas'

    def ir(self, rota):
        self.p.goto(BASE + rota)
        self.p.wait_for_url(BASE + rota)
        self.p.locator('main').wait_for()
        self.p.wait_for_timeout(350)
        self.verificar()

    def botao(self, nome):
        self.p.get_by_role('button', name=re.compile('^' + nome)).first.click()

    def valor(self, n):
        teclado = self.p.get_by_role('group', name='Teclado').last
        teclado.wait_for()
        self.verificar()
        for t in str(n):
            teclado.get_by_role('button', name=t, exact=True).click()

    def login(self, nome, novo=False):
        p = self.p
        p.get_by_label('E-mail').fill(nome.lower() + '@zelus.test')
        p.get_by_label('Senha', exact=True).fill(self.senha)
        self.botao('Criar conta' if novo else 'Entrar$')

    def sair(self):
        self.p.get_by_role('link', name='Ajustes').click()
        self.p.wait_for_url(BASE + '/ajustes')
        self.botao('Sair')
        self.p.wait_for_timeout(600)
        self.p.get_by_role('dialog').get_by_role('button', name='Sair', exact=True).click()
        self.p.wait_for_url('**/entrar')

    def preparar(self):
        p = self.p
        p.goto(BASE + '/criar-conta')
        self.login('Paulo', True)
        p.wait_for_url(BASE + '/')
        self.botao('Agora não')
        p.get_by_role('dialog').wait_for(state='hidden')
        p.get_by_role('link', name='Empresa').click()
        p.wait_for_url(BASE + '/empresa')
        self.botao('Convidar quem lança com você')
        codigo = p.locator('[data-codigo]').inner_text().strip()
        p.get_by_label('Fechar', exact=True).click()
        p.get_by_role('dialog').wait_for(state='hidden')
        self.sair()
        p.goto(BASE + '/convite/' + codigo)
        self.botao('Criar minha conta')
        self.login('Lucas', True)
        p.get_by_label('Lançando como Lucas').wait_for()

    def agir(self, acao, i):
        p, b, ir = self.p, self.botao, self.ir
        d = dados(p)
        ativos = [c['nome'] for c in d.get('clientes', []) if not c['concluidoEm']]
        nome = f'Ana {i}'
        n = self.r.randint(10, 999)
        while any(l['valor'] == n * 100 for l in d['lancamentos']):
            n = self.r.randint(10, 999)
        if acao == 'trocar':
            self.sair()
            self.pessoa = 'Paulo' if self.pessoa == 'Lucas' else 'Lucas'
            self.login(self.pessoa)
            p.get_by_label('Lançando como ' + self.pessoa).wait_for()
        elif acao == 'voltar':
            ir('/empresa')
            b('Caixa hoje')
            p.wait_for_url('**/empresa/caixa')
            p.go_back()
            p.wait_for_url('**/empresa')
        elif acao == 'recarregar':
            ir('/')
            self.valor(n)
            p.reload()
            p.get_by_label('Lançando como ' + self.pessoa).wait_for()
            assert dados(p)['lancamentos'] == d['lancamentos']
        elif acao == 'mes':
            ir('/historico')
            b('Mês anterior')
            b('Próximo mês')
        elif acao == 'extrato':
            ir('/importar')
            dd = self.hoje.strftime('%d/%m/%Y')
            p.get_by_label('Extrato').fill(f'{dd} PIX RECEBIDO JOAO {n},00\n{dd} FARMACIA PESSOAL 80,00 D')
            b('Ler extrato')
            p.get_by_role('radiogroup', name=re.compile('Farmacia', re.I)).get_by_role('radio', name='Pessoal').click()
            b('Importar 1 lançamento')
            p.wait_for_timeout(500)
            importados = [l for l in dados(p)['lancamentos'] if l['id'] not in {x['id'] for x in d['lancamentos']}]
            assert len(importados) == 1 and importados[0]['valor'] == n * 100 and importados[0]['tipo'] == 'entrada'
        elif acao in ('meta', 'tirar'):
            ir('/empresa/meta')
            meta = d['empresa']['meta']
            b('Definir uma meta' if not meta else 'Criar outra meta' if meta['fim'] < str(self.hoje) else 'Trocar')
            if meta and acao == 'tirar':
                b('Tirar a meta')
            else:
                self.valor(n)
                b('Salvar')
            p.get_by_role('dialog').wait_for(state='hidden')
            assert dados(p)['empresa']['meta'] != meta
        elif acao in ('renomear', 'concluir') and ativos:
            ir('/empresa/clientes')
            p.get_by_text(self.r.choice(ativos), exact=True).click()
            if acao == 'renomear':
                b('Renomear')
                p.get_by_label('Nome do cliente').fill(nome)
                b('Salvar')
                p.get_by_text(nome, exact=True).first.wait_for()
            else:
                b('Marcar como concluído')
                p.wait_for_timeout(400)
                assert dados(p)['clientes'] != d['clientes']
        elif acao in ('fixa', 'salario', 'pagar', 'pular', 'desligar', 'alterar'):
            fixa(self, acao, i, n)
        else:
            ir('/')
            self.valor(n)
            entrada = self.r.choice([True, False])
            if entrada:
                p.get_by_role('radio', name='Entrada').click()
            if acao in ('cliente', 'renomear', 'concluir') or (ativos and self.r.random() < .4):
                b('Escolher cliente')
                if acao == 'cliente' or not ativos:
                    b('Novo cliente')
                    p.get_by_label('Nome do cliente').fill(nome)
                    b('Salvar')
                else:
                    nome = self.r.choice(ativos)
                    p.get_by_role('dialog').get_by_role('button', name=nome, exact=True).click()
                p.get_by_role('button', name='Cliente: ' + nome, exact=True).wait_for()
            if acao in ('ontem', 'futuro'):
                b('Data:')
                if acao == 'ontem':
                    b('Ontem')
                else:
                    b('Próximo mês')
                    b('1 de ')
            categoria = 'Sinal de cliente' if entrada else 'Material'
            p.get_by_role('group', name='Categoria').get_by_role('button', name=categoria).click()
            b('Lançar ')
            p.wait_for_timeout(400)
            novos = dados(p)['lancamentos']
            assert len(novos) == len(d['lancamentos']) + 1
            item = next(l for l in novos if l['id'] not in {x['id'] for x in d['lancamentos']})
            data = self.hoje
            if acao == 'ontem':
                data -= timedelta(days=1)
            if acao == 'futuro':
                data = (data.replace(day=1) + timedelta(days=32)).replace(day=1)
            assert item['data'] == str(data) and item['tipo'] == ('entrada' if entrada else 'saida')
            assert item['valor'] == n * 100 and item['previsto'] == (acao == 'futuro')
            if acao in ('editar', 'excluir', 'desfazer'):
                ir('/historico')
                # Com relógio fixo o horário de criação empata. Identifique pelo valor.
                p.get_by_role('button', name=re.compile('^' + categoria)).filter(
                    has_text=re.compile(r'R\$\s*' + str(n) + ',00')).click()
                self.verificar()
                if acao == 'editar':
                    self.valor(1)
                    b('Salvar')
                else:
                    b('Excluir')
                    p.get_by_text('Lançamento excluído', exact=True).wait_for()
                    if acao == 'desfazer':
                        b('Desfazer')
                p.wait_for_timeout(400)
                atual = next((l for l in dados(p)['lancamentos'] if l['id'] == item['id']), None)
                assert (atual['valor'] != item['valor'] if acao == 'editar' else atual == (item if acao == 'desfazer' else None))
