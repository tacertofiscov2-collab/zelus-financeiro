"""Com a prévia local na porta 4173, confere o cadastro e salva os prints pedidos."""
import os
import re
import secrets
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

expect.set_options(timeout=15000)
base = 'http://localhost:4173'
pasta = Path(os.getenv('ZELUS_PRINTS', 'entrega/prints/v4'))
pasta.mkdir(parents=True, exist_ok=True)
email = 'financeiro.marcenaria.compras.pagamentos.contas.da.empresa@zelus.test'
senha = secrets.token_hex(10)


def botao(page, nome):
    return page.get_by_role('button', name=nome, exact=True)


def cadastro(page, endereco=email):
    page.get_by_label('E-mail').fill(endereco)
    page.get_by_label('Senha', exact=True).fill(senha)
    botao(page, 'Criar conta').click()
    page.wait_for_url(base + '/')


with sync_playwright() as pw:
    nav = getattr(pw, os.getenv('ZELUS_MOTOR', 'chromium')).launch()
    for largura, altura in [(375, 630), (390, 844)]:
        ctx = nav.new_context(viewport={'width': largura, 'height': altura}, has_touch=True, is_mobile=True, locale='pt-BR')
        ctx.route('**/_vercel/insights/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
        page = ctx.new_page()
        falhas = []
        page.on('pageerror', lambda erro: falhas.append(str(erro)))
        page.goto(base + '/criar-conta')
        expect(page.locator('form input')).to_have_count(2)
        if largura == 390:
            page.screenshot(path=pasta / 'criar-conta.png')
        cadastro(page)
        folha = page.get_by_role('dialog', name='Coloque o Zelus na tela inicial')
        expect(folha).to_be_visible()
        botao(folha, 'Android').click()
        expect(folha.get_by_text(re.compile('três pontinhos'))).to_be_visible()
        if largura == 390:
            page.screenshot(path=pasta / 'instalacao-android.png', animations='disabled')
        botao(folha, 'iPhone').click()
        expect(folha.get_by_text('Toque em Adicionar.', exact=True)).to_be_visible()
        if largura == 390:
            page.screenshot(path=pasta / 'instalacao-iphone.png', animations='disabled')
        botao(folha, 'Agora não').click()
        expect(folha).to_have_count(0)
        page.get_by_role('link', name='Histórico').click()
        expect(page.get_by_text(re.compile('Você não lançou nada'))).to_be_visible()
        if largura == 390:
            page.screenshot(path=pasta / 'app-vazio-apos-cadastro.png')
        page.get_by_role('link', name='Ajustes').click()
        texto = page.get_by_text(email, exact=True)
        expect(texto).to_be_visible()
        assert texto.evaluate("el => el.scrollWidth > el.clientWidth && getComputedStyle(el).textOverflow === 'ellipsis'")
        assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
        page.screenshot(path=pasta / f'perfil-email-{largura}x{altura}.png')
        botao(page, 'Colocar na tela inicial').click()
        expect(folha).to_be_visible()
        botao(folha, 'Agora não').click()
        expect(folha).to_have_count(0)
        botao(page, 'Lembrete').click()
        expect(page.get_by_role('switch', name='Receber lembrete')).to_be_visible()
        expect(page.get_by_label('Horário do lembrete')).to_have_value('18:00')
        if largura == 390:
            page.screenshot(path=pasta / 'ajustes-lembrete.png', animations='disabled')
        page.get_by_label('Fechar', exact=True).click()
        expect(page.get_by_role('dialog')).to_have_count(0)
        botao(page, 'Convidar quem lança com você').click()
        codigo = page.locator('[data-codigo]').inner_text().strip()
        page.get_by_label('Fechar', exact=True).click()
        expect(page.get_by_role('dialog')).to_have_count(0)
        botao(page, 'Sair da conta').click()
        botao(page.get_by_role('dialog'), 'Sair').click()
        page.wait_for_url('**/entrar')
        page.goto(base + '/convite/' + codigo)
        botao(page, 'Criar minha conta').click()
        cadastro(page, 'lucas@zelus.test')
        expect(folha).to_have_count(0)
        dados = page.evaluate("Object.values(JSON.parse(localStorage['zelus:local:empresas']))")
        assert len(dados) == 1 and len(dados[0]['socios']) == 2
        assert dados[0]['lancamentos'] == [] and dados[0]['empresa']['meta'] is None
        page.get_by_role('link', name='Ajustes').click()
        expect(page.get_by_role('heading', name='Ajustes')).to_be_visible()
        expect(botao(page, 'Convidar quem lança com você')).to_have_count(0)
        botao(page, 'Sair da conta').click()
        botao(page.get_by_role('dialog'), 'Sair').click()
        page.wait_for_url('**/entrar')
        page.goto(base + '/convite/' + codigo)
        expect(page.get_by_role('heading', name='Esta empresa já tem os 2 sócios.')).to_be_visible()
        expect(botao(page, 'Criar minha conta')).to_have_count(0)
        if largura == 390:
            page.screenshot(path=pasta / 'convite-empresa-cheia-390x844.png')
        assert not falhas, falhas
        print(f'{largura}x{altura}: cadastro direto, convite, perfil, instalação e lembrete conferidos')
        ctx.close()
