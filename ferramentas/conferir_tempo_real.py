import sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1]
SENHAS = {'teste1@zelus.test': 'zelus123', 'teste2@zelus.test': 'zelus456'}
with sync_playwright() as p:
    nav = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def entrar(email):
        c = nav.new_context(viewport={'width': 390, 'height': 750}, locale='pt-BR', timezone_id='America/Sao_Paulo', is_mobile=True, has_touch=True)
        pg = c.new_page()
        pg.goto(BASE + '/entrar')
        pg.get_by_label('E-mail').fill(email)
        pg.get_by_label('Senha', exact=True).fill(SENHAS[email])
        pg.get_by_role('button', name='Entrar', exact=True).click()
        pg.wait_for_url(BASE + '/')
        return c, pg
    ca, a = entrar('teste1@zelus.test')
    cb, b = entrar('teste2@zelus.test')
    a.goto(BASE + '/empresa/lancamentos'); a.wait_for_timeout(1500)
    for t in '123':
        b.get_by_role('group', name='Teclado').get_by_role('button', name=t, exact=True).click()
    b.get_by_role('button', name='Lançar saída').click()
    try:
        a.wait_for_function("() => document.body.innerText.includes('123,00')", timeout=10000)
        print('ok  o lançamento do Lucas apareceu sozinho para o Rafael')
    except Exception as e:
        print('ERRO tempo real:', e)
    # reabrir o app: continua logado e cai no teclado
    novo = ca.new_page(); novo.goto(BASE + '/'); novo.wait_for_timeout(2500)
    print('ok  reabrir cai no teclado' if novo.url.rstrip('/') == BASE.rstrip('/') and novo.get_by_role('group', name='Teclado').count() else f'ERRO reabrir: {novo.url}')
    nav.close()
