import os
import re
import sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from medidas import MEDIR, conferir_listas, conferir_teclado

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
SB = '--sb' in sys.argv
BASE = ARGS[0] if ARGS else 'http://localhost:4173'
OUT = ARGS[1] if len(ARGS) > 1 else ('entrega/prints/v5-webkit' if '--webkit' in sys.argv else 'entrega/prints/v5')
EMAIL_A, EMAIL_B = ('teste1@zelus.test', 'teste2@zelus.test') if SB else ('paulo@zelus.com', 'lucas@zelus.com')
EMPRESA = 'Empresa Teste' if SB else 'Zelus Planejados'
ALTURAS = [(375, 677, 'iphone-677'), (375, 630, 'iphone-safari'), (375, 548, 'iphone-se'), (390, 844, 'iphone-app'), (1280, 800, 'computador')]
MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
HOJE = datetime.now(ZoneInfo('America/Sao_Paulo')).date()
PROX = (HOJE.replace(day=1) + timedelta(days=32)).replace(day=1)
os.makedirs(OUT, exist_ok=True)
erros, ok = [], []


def checar(cond, texto):
    (ok if cond else erros).append(texto)
    if not cond:
        print('Falha:', texto, flush=True)


def shot(page, nome, cheia=False):
    if int(nome[:2]) < 19 and page.viewport_size['height'] != 677:
        page.wait_for_timeout(320 if page.get_by_role('dialog').count() else 100)
        return
    page.evaluate('document.fonts.ready')
    if page.get_by_role('dialog').count():
        page.wait_for_function("() => [...document.querySelectorAll('[role=dialog]')].every(d => d.getBoundingClientRect().bottom <= innerHeight + 0.5)")
    page.wait_for_timeout(200)
    if not cheia:
        page.screenshot(path=f'{OUT}/{nome}.png')
        return
    tam = page.viewport_size
    extra = page.evaluate("() => { const m = document.querySelector('main'); return m ? m.scrollHeight - m.clientHeight : 0 }")
    page.set_viewport_size({'width': tam['width'], 'height': tam['height'] + max(0, extra)})
    page.wait_for_timeout(300)
    page.screenshot(path=f'{OUT}/{nome}.png')
    page.set_viewport_size(tam)
    page.wait_for_timeout(200)


def tecla(page, t):
    rot = {',': 'Vírgula', 'apagar': 'Apagar (segure para limpar)'}.get(t, t)
    page.get_by_role('group', name='Teclado').last.get_by_role('button', name=rot, exact=True).click()


def digitar(page, s):
    for c in s:
        tecla(page, c)


def aviso(page, texto, nome):
    try:
        page.get_by_text(texto).first.wait_for(timeout=6000)
        checar(True, nome)
    except Exception:
        checar(False, f'{nome} (não apareceu "{texto}")')


def sem_corte_lancar(page, nome):
    page.locator('[aria-label="Categoria"]').first.wait_for()
    page.wait_for_timeout(200)
    r = page.evaluate("""() => {
      const g = document.querySelector('[aria-label="Categoria"]').getBoundingClientRect();
      const chip = document.querySelector('[aria-label="Categoria"] button').getBoundingClientRect();
      const main = document.querySelector('main');
      const botao = [...document.querySelectorAll('button')].find(b => /^Lançar/.test(b.textContent || '')).getBoundingClientRect();
      const nav = document.querySelector('nav').getBoundingClientRect();
      return { grupo: g.height, chip: chip.height, rola: main.scrollHeight - main.clientHeight, botaoFim: botao.bottom, navTopo: nav.top };
    }""")
    checar(r['grupo'] >= r['chip'] - 0.5, f'{nome}: categorias inteiras')
    teclado_livre(page, nome)
    if page.viewport_size['height'] >= 548:
        checar(r['rola'] <= 1, f'{nome}: Lançar sem rolar ({r["rola"]}px)')
        checar(r['botaoFim'] <= r['navTopo'] + 0.5, f'{nome}: botão acima das abas')


def conferir_tela(page, nome, rotulo, abas=True):
    page.evaluate('document.fonts.ready')
    conferir_listas(page, rotulo, checar)
    m = page.evaluate(MEDIR)
    checar(not (0 < m['rola'] < 48), f'{rotulo}: não rola "só um pouquinho" ({m["rola"]}px)')
    checar(m['barra'] == 'none', f'{rotulo}: sem barra de rolagem')
    checar(m['lateral'] <= 0, f'{rotulo}: sem rolagem lateral ({m["lateral"]}px)')
    checar(not m['cortados'], f'{rotulo}: nenhum texto cortado {m["cortados"]}')
    checar(m['semSegunda'] == 0, f'{rotulo}: todas as {m["linhas"]} linhas com duas linhas de texto')
    if abas and m['rola'] > 0:
        checar(28 <= m['respiro'] <= 40, f'{rotulo}: respiro no fim de 32px ({m["respiro"]}px)')
    return m


def teclado_livre(page, rotulo):
    conferir_teclado(page, rotulo, checar)


def entrar(page, email, senha):
    page.goto(BASE + '/entrar')
    page.get_by_label('E-mail').fill(email)
    page.get_by_label('Senha', exact=True).fill(senha)
    page.get_by_role('button', name='Entrar', exact=True).click()
    page.wait_for_url(BASE + '/')


def sair(page):
    page.get_by_role('link', name='Ajustes').click()
    page.get_by_role('button', name=re.compile('^Sair')).click()
    page.get_by_role('dialog').get_by_role('button', name='Sair', exact=True).click()
    page.wait_for_url('**/entrar')


def ir(page, rota):
    page.goto(BASE + rota)
    page.wait_for_selector('main')
    page.wait_for_timeout(500 if SB else 100)


def nova_conta_fixa(page, valor, nome, categoria, dia, valor_muda=False, comeca=None, prefixo=''):
    ir(page, '/empresa/contas-fixas')
    page.get_by_role('button', name='Adicionar', exact=True).click()
    page.get_by_role('dialog', name='Nova conta fixa').wait_for()
    if prefixo:
        shot(page, f'{prefixo}-a-valor')
    digitar(page, valor)
    page.get_by_role('button', name='Continuar').click()
    page.get_by_label('Nome').fill(nome)
    page.get_by_role('group', name='Categoria').get_by_role('button', name=categoria).click()
    checar(page.get_by_role('group', name='Categoria').get_by_role('button', name='Funcionários').count() == 0, 'conta fixa sem a categoria Funcionários (tem a tela dela)')
    page.get_by_role('button', name=re.compile('^Dia do mês')).click()
    page.get_by_role('radiogroup', name='Dia do mês').get_by_role('radio', name=str(dia), exact=True).click()
    if comeca:
        page.get_by_role('radiogroup', name='Começa em').get_by_role('radio', name=comeca).click()
    if valor_muda:
        page.get_by_role('switch', name=re.compile('^Valor muda')).click()
    if prefixo:
        shot(page, f'{prefixo}-b-detalhes', cheia=False)
    page.get_by_role('dialog').get_by_role('button', name='Salvar').click()
    aviso(page, 'Conta fixa cadastrada', f'cadastrou {nome}')
    page.wait_for_timeout(600)


def escolher_cliente(page, nome, novo=False):
    page.get_by_role('button', name=re.compile('^(Escolher cliente|Cliente:)')).first.click()
    d = page.get_by_role('dialog', name='Cliente')
    d.wait_for()
    if novo:
        d.get_by_role('button', name='Novo cliente').click()
        page.get_by_label('Nome do cliente').fill(nome)
        page.get_by_role('dialog').get_by_role('button', name='Salvar').click()
    else:
        d.get_by_role('button', name=nome, exact=True).click()
    page.get_by_role('button', name=f'Cliente: {nome}').wait_for(timeout=6000)
