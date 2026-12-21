import re
from medidas import conferir_formulario, conferir_listas, conferir_visor
from apoio_conferencia import (
    BASE, HOJE, MESES, checar, conferir_tela, digitar, ir, sem_corte_lancar, shot, teclado_livre,
)


TELAS = [('/', 'lancar'), ('/historico', 'historico'), ('/empresa', 'empresa'), ('/empresa/caixa', 'caixa'), ('/empresa/meta', 'meta'),
         ('/empresa/mes', 'resumo-mes'), ('/empresa/proximos', 'proximos'), ('/empresa/clientes', 'clientes'),
         ('/empresa/clientes/exemplo-cliente-sergio', 'cliente'), ('/empresa/funcionarios', 'funcionarios'),
         ('/empresa/contas-fixas', 'contas-fixas'), ('/empresa/lancamentos', 'lancamentos-empresa'), ('/ajustes', 'ajustes'),
         ('/importar', 'importar'), ('/privacidade', 'privacidade')]


def conferir_exemplo(pg, w, h, nome):
    print(f'Exemplo {w}x{h}', flush=True)
    for (rota, tela) in [('/entrar', 'entrar'), ('/criar-conta', 'criar-conta'), ('/convite/NAOEXISTE', 'convite-invalido')]:
        pg.goto(BASE + rota)
        pg.wait_for_selector('main')
        pg.wait_for_timeout(200)
        conferir_tela(pg, tela, f'{tela} {w}x{h}', abas=False)
        shot(pg, f'19-{nome}-{tela}')
    pg.goto(BASE + '/exemplo')
    pg.wait_for_url(BASE + '/')
    pg.wait_for_timeout(600)
    respiros = {}
    for (rota, tela) in TELAS:
        pg.goto(BASE + rota)
        pg.wait_for_selector('main')
        pg.wait_for_timeout(150)
        if rota == '/':
            sem_corte_lancar(pg, f'{w}x{h}')
        m = conferir_tela(pg, tela, f'{tela} {w}x{h}', abas=rota not in ('/importar', '/privacidade'))
        if m['rola'] > 0 and rota not in ('/importar', '/privacidade'):
            respiros[tela] = m['respiro']
        if tela in ('historico', 'lancamentos-empresa', 'cliente', 'proximos', 'clientes', 'funcionarios', 'contas-fixas'):
            checar(m['linhas'] > 0, f'{tela} {w}x{h}: lista preenchida')
        if tela == 'proximos':
            detalhes = pg.locator('main li button .line-clamp-2 + span').all_inner_texts()
            checar(any(d.startswith('Atrasado · ') for d in detalhes), f'{nome}: Atrasado abre a segunda linha')
            checar(all(not re.search('A pagar|A receber', d) for d in detalhes), f'{nome}: sem etiqueta nos próximos dias')
        if tela == 'ajustes':
            checar(not re.search('Caixa|Saldo inicial', pg.locator('main').inner_text()), f'{nome}: Ajustes sem Caixa')
        if tela == 'privacidade':
            checar('Supabase' in pg.locator('main').inner_text(), f'{nome}: privacidade informa o Supabase')
        shot(pg, f'20-{nome}-{tela}')
    checar(len(set(respiros.values())) <= 1, f'{w}x{h}: mesmo respiro no fim em todas as telas {respiros}')
    # Folhas: nova conta fixa, pagar e meta (cabem sem cortar o botão)
    if nome == 'iphone-safari':
        # Exemplo guardado por uma versão antiga do app (com outro nome) é gerado de novo ao abrir.
        pg.evaluate("""() => { const k = 'zelus:exemplo:empresas'; const d = JSON.parse(localStorage.getItem(k));
          const e = Object.values(d)[0]; e.socios[0].nome = 'Rafael'; localStorage.setItem(k, JSON.stringify(d));
          localStorage.setItem('zelus:exemplo:versao', 'antiga') }""")
        ir(pg, '/')
        checar(pg.get_by_label('Lançando como Paulo').count() == 1 and pg.get_by_text('Rafael').count() == 0, 'exemplo de versão antiga é gerado de novo (sem o Rafael)')
        # O mês escolhido volta para o atual ao abrir o app.
        ir(pg, '/historico')
        pg.get_by_role('button', name='Mês anterior').click()
        pg.reload()
        pg.wait_for_selector('main')
        pg.wait_for_timeout(200)
        checar(pg.get_by_text(f'{MESES[HOJE.month - 1].capitalize()} de {HOJE.year}').count() == 1, 'ao abrir, o Histórico volta para o mês atual')
    ir(pg, '/empresa/contas-fixas')
    pg.get_by_role('button', name='Adicionar', exact=True).click()
    pg.get_by_role('dialog', name='Nova conta fixa').wait_for()
    shot(pg, f'21-{nome}-nova-conta-valor')
    b = pg.get_by_role('button', name='Continuar').bounding_box()
    checar(b and b['y'] + b['height'] <= h, f'{w}x{h}: botão da conta fixa visível')
    teclado_livre(pg, f'{w}x{h} nova conta fixa')
    digitar(pg, '100')
    pg.get_by_role('button', name='Continuar').click()
    shot(pg, f'21-{nome}-nova-conta-detalhes')
    conferir_formulario(pg, f'{nome} cadastro de conta fixa', checar)
    b = pg.get_by_role('dialog').get_by_role('button', name='Salvar').bounding_box()
    checar(b and b['y'] + b['height'] <= h, f'{w}x{h}: botão salvar da conta fixa sempre visível')
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)
    ir(pg, '/empresa/funcionarios')
    pg.get_by_role('button', name='Adicionar', exact=True).click()
    pg.get_by_role('dialog', name='Novo funcionário').wait_for()
    shot(pg, f'21-{nome}-novo-funcionario')
    b = pg.get_by_role('button', name='Continuar').bounding_box()
    checar(b and b['y'] + b['height'] <= h, f'{w}x{h}: botão do funcionário visível')
    teclado_livre(pg, f'{w}x{h} novo funcionário')
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)
    ir(pg, '/')
    pg.get_by_role('button', name=re.compile('^Data:')).click()
    calendario = pg.get_by_role('dialog', name='Data')
    calendario.wait_for()
    calendario.get_by_role('button', name='Ontem').click()
    calendario.wait_for(state='hidden')
    checar(pg.get_by_label('Data: Ontem').count() == 1, f'{nome}: calendário seleciona ontem')
    pg.get_by_role('button', name='Escolher cliente').click()
    pg.get_by_role('dialog', name='Cliente').wait_for()
    shot(pg, f'21-{nome}-escolher-cliente')
    checar(pg.get_by_role('dialog').get_by_role('button').all_inner_texts()[1:4] == ['Novo cliente', 'Sem cliente', 'Sérgio'], f'{w}x{h}: folha de cliente com novo, sem cliente e o mais recente primeiro')
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)
    ir(pg, '/historico')
    pg.get_by_role('button', name=re.compile('^Diárias do montador')).first.click()
    pg.get_by_role('dialog', name='Editar lançamento').wait_for()
    shot(pg, f'21-{nome}-editar')
    bx = pg.get_by_role('dialog').get_by_role('button', name='Salvar').bounding_box()
    checar(bx and bx['y'] + bx['height'] <= h, f'{w}x{h}: botão salvar do editar visível')
    teclado_livre(pg, f'{w}x{h} editar lançamento')
    pg.get_by_role('dialog').get_by_label('Fechar').click()
    pg.wait_for_timeout(400)
    ir(pg, '/empresa/proximos')
    atrasada = pg.get_by_role('button', name=re.compile('Luz.*Fixa'))
    if HOJE.day > 15:
        checar(pg.locator('.line-clamp-2 + span').filter(has_text=re.compile('^Atrasada · ')).count() >= 1,
               f'{nome}: Atrasada na segunda linha')
    checar(atrasada.count() >= 1, f'{nome}: Luz na projeção')
    if atrasada.count():
        atrasada.first.click()
        pg.get_by_role('dialog', name='Luz').wait_for()
        shot(pg, f'22-{nome}-pagar-luz')
        b = pg.get_by_role('button', name='Marcar como pago').bounding_box()
        checar(b and b['y'] + b['height'] <= h, f'{w}x{h}: botão de marcar como pago visível')
        teclado_livre(pg, f'{w}x{h} pagar conta fixa')
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(400)
    ir(pg, '/empresa/meta')
    pg.get_by_role('button', name='Trocar', exact=True).click()
    pg.get_by_role('dialog', name='Trocar a meta').wait_for()
    shot(pg, f'23-{nome}-meta')
    b = pg.get_by_role('dialog').get_by_role('button', name='Salvar').bounding_box()
    checar(b and b['y'] + b['height'] <= h, f'{w}x{h}: botão da meta visível')
    teclado_livre(pg, f'{w}x{h} meta')
    rola = pg.evaluate("() => { const d = [...document.querySelectorAll('[role=dialog] *')].find(e => getComputedStyle(e).overflowY === 'auto'); return d ? d.scrollHeight - d.clientHeight : 0 }")
    checar(rola <= 0 or rola >= 48, f'{w}x{h}: folha da meta não rola só um pouquinho ({rola}px)')
    if nome == 'iphone-safari':
        pg.get_by_role('button', name='Tirar a meta').click()
        pg.wait_for_timeout(400)
        ir(pg, '/empresa')
        pg.get_by_role('button', name=re.compile('Definir uma meta')).click()
        pg.get_by_role('dialog', name='Definir uma meta').wait_for()
        checar(pg.get_by_text('Já vem com o valor para pagar as contas do mês.').count() == 1, 'sem meta, a folha já vem com a sugestão')
        checar(pg.get_by_label(re.compile('^Valor|R\\$')).count() >= 0 and pg.get_by_text('11.000').count() == 1, 'sugestão de R$ 11.000 preenchida')
        checar(pg.get_by_role('button', name=re.compile('^Prazo:.*')).inner_text().endswith('(este mês)'), 'sugestão para o prazo deste mês')
        shot(pg, '24-definir-meta-sugestao')
    pg.keyboard.press('Escape')
    ir(pg, '/ajustes?saldo=1')
    checar(pg.get_by_role('dialog').count() == 0, f'{nome}: ?saldo não abre folha em Ajustes')
    for botao, titulo in [('^Nome', 'Nome da empresa'), ('^Seu nome', 'Seu nome'), ('^Instalar', 'Instalar na tela inicial')]:
        pg.get_by_role('button', name=re.compile(botao)).first.click()
        folha = pg.get_by_role('dialog', name=titulo)
        folha.wait_for()
        checar(folha.evaluate('d => d.scrollWidth <= d.clientWidth && d.offsetHeight <= visualViewport.height'),
               f'{nome}: {titulo} cabe no visor')
        folha.get_by_label('Fechar').click()
        folha.wait_for(state='hidden')
    pg.get_by_role('link', name='Empresa').click()
    pg.get_by_role('button', name=re.compile('^Caixa hoje')).click()
    pg.get_by_role('heading', name='Caixa', exact=True).wait_for()
    pg.get_by_role('button', name=re.compile('Saldo inicial')).first.click()
    pg.get_by_role('dialog', name='Saldo inicial').wait_for()
    shot(pg, f'25-{nome}-saldo-inicial')
    teclado_livre(pg, f'{w}x{h} saldo inicial')
    conferir_visor(pg, checar)
    conferir_vencimentos(pg, nome)


def conferir_vencimentos(pg, nome):
    # Outra cópia do exemplo, com datas controladas só para as asserções de vencimento.
    pg.clock.set_fixed_time('2026-12-21T12:00:00-03:00')
    pg.goto(BASE + '/exemplo')
    pg.wait_for_url(BASE + '/')
    ir(pg, '/historico')
    agendados = pg.locator('section[aria-label=Agendados] li')
    checar(agendados.count() == 2, f'{nome}: duas despesas em Agendados')
    conferir_listas(pg, nome, checar)
    ir(pg, '/empresa/caixa')
    checar(pg.get_by_text('R$\u00a014.830,00', exact=True).count() == 1, f'{nome}: caixa do exemplo em 21/12')
    ir(pg, '/empresa/proximos')
    for total in ('15.700,00', '10.220,00', '20.310,00'):
        checar(pg.get_by_text('R$\u00a0' + total, exact=True).count() == 1, f'{nome}: projeção de 21/12 inclui R$ {total}')
    for dia, situacao in [(22, 'A pagar'), (25, 'A receber')]:
        pg.clock.set_fixed_time(f'2026-12-{dia}T12:00:00-03:00')
        ir(pg, '/empresa/lancamentos')
        hoje = pg.locator('section[aria-label=Hoje] .line-clamp-2 + span')
        checar(any(t.startswith(situacao + ' · ') for t in hoje.all_text_contents()),
               f'{nome}: {situacao} inicia a segunda linha em Hoje')
