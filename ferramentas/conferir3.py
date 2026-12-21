"""Conferência do app de ponta a ponta.

Fluxo: Paulo cria a conta e a empresa, cadastra contas fixas, um funcionário e a meta com prazo; Lucas entra pelo
convite, lança com um cliente novo, vê as contas do Paulo só para consultar, cadastra a luz (valor muda), marca como
paga e pula o mês que vem; Paulo lança o material do mesmo cliente, confere o lucro dele, conclui o cliente, importa
um extrato (da empresa e pessoal), desliga o funcionário e encerra uma conta. Depois, o exemplo nas alturas obrigatórias (375x630, 375x548, 390x844 e 1280x800): nada cortado,
sem rolar "só um pouquinho", sem barra de rolagem, mesmo respiro no fim e toda linha com duas linhas de texto.

Uso: python ferramentas/conferir3.py [BASE] [PASTA_DOS_PRINTS] [--sb]
  --sb: contra o banco de verdade (contas teste1/teste2@zelus.test, empresa "Empresa Teste").
"""
import atexit
import os
import re
import sys
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
SB = '--sb' in sys.argv
BASE = ARGS[0] if ARGS else 'http://localhost:4173'
OUT = ARGS[1] if len(ARGS) > 1 else 'entrega/prints/v3'
EMAIL_A, EMAIL_B = ('teste1@zelus.test', 'teste2@zelus.test') if SB else ('paulo@zelus.com', 'lucas@zelus.com')
EMPRESA = 'Empresa Teste' if SB else 'Zelus Planejados'
ALTURAS = [(375, 630, 'iphone-safari'), (375, 548, 'iphone-se'), (390, 844, 'iphone-app'), (1280, 800, 'computador')]
MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
HOJE = date.today()
PROX = (HOJE.replace(day=1) + timedelta(days=32)).replace(day=1)
os.makedirs(OUT, exist_ok=True)
erros, ok = [], []


def checar(cond, texto):
    (ok if cond else erros).append(texto)


# O relatório sai mesmo se o script parar no meio (o que já foi conferido não se perde).
def _relatorio():
    print('\n'.join('ok  ' + o for o in ok))
    print('\n'.join('ERRO ' + e for e in erros) or 'sem erros')


atexit.register(_relatorio)


def shot(page, nome, cheia=False):
    page.wait_for_timeout(350)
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
    if page.viewport_size['height'] >= 600:
        checar(r['rola'] <= 1, f'{nome}: Lançar sem rolar ({r["rola"]}px)')
        checar(r['botaoFim'] <= r['navTopo'] + 0.5, f'{nome}: botão acima das abas')


MEDIR = """() => {
  const main = document.querySelector('main');
  const rola = main.scrollHeight - main.clientHeight;
  const barra = getComputedStyle(main).scrollbarWidth;
  const lateral = document.documentElement.scrollWidth - window.innerWidth;
  // Texto cortado com reticências ou passando da caixa.
  const cortados = [...main.querySelectorAll('*')].filter(e => {
    const cs = getComputedStyle(e);
    if (!e.textContent.trim() || e.children.length > 0) return false;
    if (cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) return true;
    // Passou da caixa do pai (fora de linhas que rolam de lado de propósito, como os chips de categoria).
    for (let a = e.parentElement; a && a !== main; a = a.parentElement) {
      const ox = getComputedStyle(a).overflowX;
      if (ox === 'auto' || ox === 'scroll') return false;
    }
    return cs.whiteSpace === 'nowrap' && e.parentElement && e.getBoundingClientRect().right > e.parentElement.getBoundingClientRect().right + 1;
  }).map(e => e.textContent.trim().slice(0, 40));
  // Linhas de lista com uma linha só de texto.
  const linhas = [...main.querySelectorAll('button .line-clamp-2')].map(t => t.nextElementSibling);
  const semSegunda = linhas.filter(s => !s || !s.textContent.trim()).length;
  // Respiro no fim: do último conteúdo até o fim da rolagem.
  main.scrollTop = main.scrollHeight;
  const fundo = main.getBoundingClientRect().bottom;
  let ultimo = 0;
  // Só o que se vê (folhas da árvore): caixas com padding no fim não contam como conteúdo.
  for (const e of main.querySelectorAll('*')) {
    if (e.children.length > 0 && !(e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))) {
      const cs = getComputedStyle(e);
      const temFundo = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(cs.borderBottomWidth) > 0;
      if (!temFundo) continue;
    }
    const r = e.getBoundingClientRect();
    if (r.height > 0 && r.width > 0 && getComputedStyle(e).visibility !== 'hidden') ultimo = Math.max(ultimo, r.bottom);
  }
  const respiro = Math.round(fundo - ultimo);
  main.scrollTop = 0;
  return { rola, barra, lateral, cortados, semSegunda, respiro, linhas: linhas.length };
}"""


def conferir_tela(page, nome, rotulo, abas=True):
    m = page.evaluate(MEDIR)
    checar(not (0 < m['rola'] < 48), f'{rotulo}: não rola "só um pouquinho" ({m["rola"]}px)')
    checar(m['barra'] == 'none', f'{rotulo}: sem barra de rolagem')
    checar(m['lateral'] <= 0, f'{rotulo}: sem rolagem lateral ({m["lateral"]}px)')
    checar(not m['cortados'], f'{rotulo}: nenhum texto cortado {m["cortados"]}')
    checar(m['semSegunda'] == 0, f'{rotulo}: todas as {m["linhas"]} linhas com duas linhas de texto')
    if abas and m['rola'] > 0:
        checar(28 <= m['respiro'] <= 40, f'{rotulo}: respiro no fim de 32px ({m["respiro"]}px)')
    return m


SOBRE_TECLADO = """() => {
  const d = [...document.querySelectorAll('[role=dialog]')].pop();
  const tec = d && d.querySelector('[aria-label=Teclado]');
  if (!tec) return { sobre: [], rola: 0 };
  const t = tec.getBoundingClientRect();
  const sobre = [...d.querySelectorAll('button')].filter(b => !tec.contains(b) && b.innerText.trim())
    .filter(b => { const r = b.getBoundingClientRect(); return r.top < t.bottom - 1 && r.bottom > t.top + 1; }).map(b => b.innerText.trim());
  const sc = [...d.querySelectorAll('*')].find(e => getComputedStyle(e).overflowY === 'auto');
  return { sobre, rola: sc ? sc.scrollHeight - sc.clientHeight : 0 };
}"""


def teclado_livre(page, rotulo):
    m = page.evaluate(SOBRE_TECLADO)
    checar(not m['sobre'], f'{rotulo}: nenhum botão por cima do teclado {m["sobre"]}')
    checar(not (0 < m['rola'] < 48), f'{rotulo}: folha não rola só um pouquinho ({m["rola"]}px)')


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
    page.wait_for_timeout(500)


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


with sync_playwright() as p:
    nav = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

    def contexto(w=375, h=630):
        c = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo', has_touch=True, is_mobile=w < 600)
        pg = c.new_page()
        pg.on('console', lambda m: erros.append(f'console {m.type}: {m.text}') if m.type == 'error' and 'vercel' not in m.text.lower() and '404' not in m.text and 'status of 400' not in m.text else None)
        pg.on('pageerror', lambda e: erros.append(f'pageerror: {e}'))
        return c, pg

    ctx, page = contexto()
    # 1. Login
    page.goto(BASE + '/')
    page.wait_for_url('**/entrar')
    shot(page, '01-entrar')
    conferir_tela(page, '01', 'login', abas=False)
    page.get_by_role('button', name='Entrar', exact=True).click()
    checar(page.get_by_text('Escreva o e-mail.').is_visible(), 'login vazio avisa')

    # 2. Paulo cria a conta e a empresa
    page.get_by_role('button', name='Criar conta').click()
    page.wait_for_url('**/criar-conta')
    page.get_by_label('Seu nome').fill('Paulo')
    page.get_by_label('E-mail').fill(EMAIL_A)
    page.get_by_label('Senha', exact=True).fill('zelus123')
    page.get_by_role('button', name='Criar conta').click()
    page.wait_for_url('**/comecar')
    shot(page, '02-empresa')
    checar(page.get_by_label('O que você faz na empresa').count() == 0, 'começar sem a função de cada pessoa')
    page.get_by_label('Nome da empresa').fill(EMPRESA)
    page.get_by_role('button', name='Criar empresa').click()
    page.get_by_role('heading', name='Chame quem lança com você').wait_for()
    shot(page, '03-convidar')
    codigo = page.locator('[data-codigo]').inner_text().strip()
    link = BASE + '/convite/' + codigo
    page.get_by_role('button', name='Fazer isso depois').click()
    page.get_by_role('heading', name=f'Quanto a {EMPRESA} tem em caixa hoje?').wait_for()
    checar(page.get_by_text('Some banco').count() == 0, 'começar não manda somar')
    teclado_livre(page, 'caixa do começar')
    digitar(page, '5000')
    page.get_by_role('button', name='Concluir').click()
    page.get_by_role('heading', name='Trazer o extrato do banco?').wait_for()
    shot(page, '03b-extrato-opcional')
    page.get_by_role('button', name='Pular').click()
    page.wait_for_url(BASE + '/')
    sem_corte_lancar(page, 'Paulo 375x630')
    tec = page.get_by_role('group', name='Teclado')
    checar(all(tec.get_by_role('button', name=t, exact=True).count() == 0 for t in ['+', '−', '=']), 'teclado sem + − =')
    checar(tec.get_by_role('button').count() == 13, 'teclado com 1 a 9, 0, 000, vírgula e apagar')
    radios = page.get_by_role('radiogroup', name='Tipo do lançamento').get_by_role('radio')
    checar(radios.all_inner_texts() == ['Entrada', 'Saída'], 'Entrada antes de Saída no Lançar')
    checar(page.get_by_role('radio', name='Saída').get_attribute('aria-checked') == 'true', 'Lançar abre em Saída')
    page.keyboard.type('12+3')
    checar(page.get_by_label('Valor: R$ 123').count() == 1, 'teclado do computador ignora o + (sem conta)')
    tecla(page, 'apagar'); tecla(page, 'apagar'); tecla(page, 'apagar')
    digitar(page, '350')
    page.get_by_role('group', name='Categoria').get_by_role('button', name='Material').click()
    page.get_by_role('button', name='Lançar saída').click()
    aviso(page, 'Saída de R$ 350,00 lançada', 'Paulo lançou')

    # 3. Empresa do Paulo: sem contas fixas, sem meta
    page.get_by_role('link', name='Empresa').click()
    page.wait_for_url('**/empresa')
    shot(page, '04-empresa-vazia', cheia=True)
    conferir_tela(page, '04', 'empresa sem contas fixas')
    checar(page.get_by_text('Convidar quem lança com você').is_visible(), 'empresa com uma pessoa mostra o convite')
    page.get_by_role('button', name='Convidar quem lança com você').click()
    checar(page.get_by_role('dialog').get_by_text('Código do convite').is_visible(), 'convite abre na Empresa')
    page.keyboard.press('Escape')
    page.wait_for_timeout(300)
    checar(page.get_by_text('Dá para').count() == 0, 'sem contas fixas, o fôlego some')
    checar(page.get_by_role('button', name=re.compile('Definir uma meta')).count() == 1, 'sem meta, o cartão diz Definir uma meta')
    for rota, titulo in [('/empresa/caixa', 'Caixa'), ('/empresa/mes', 'Resumo do mês'), ('/empresa/proximos', 'Próximos 30 dias'), ('/empresa/clientes', 'Clientes'), ('/empresa/funcionarios', 'Funcionários'), ('/empresa/contas-fixas', 'Contas fixas')]:
        ir(page, '/empresa')
        nome_link = {'/empresa/caixa': re.compile('^Caixa hoje'), '/empresa/mes': re.compile('^Lucro de'), '/empresa/proximos': re.compile('^Próximos 30 dias')}.get(rota, titulo)
        page.get_by_role('button', name=nome_link).first.click()
        page.wait_for_url('**' + rota)
        checar(page.get_by_role('heading', name=titulo, exact=True).is_visible(), f'cartão abre {titulo}')
        shot(page, f'04-vazio{rota.replace("/", "-")}', cheia=True)
        conferir_tela(page, rota, f'{titulo} vazio')
        page.get_by_label('Voltar').click()
        page.wait_for_url('**/empresa')
    ir(page, '/empresa/mes')
    checar(page.get_by_text('Cadastre as contas fixas para saber quanto precisa entrar por mês.').is_visible(), 'ponto de equilíbrio pede as contas fixas')

    # Aluguel no dia 10 (começa no mês que vem se o dia 10 já passou) e a internet hoje (lança sozinha)
    nova_conta_fixa(page, '2500', 'Aluguel do galpão', 'Galpão e contas', 10, prefixo='05-conta-fixa')
    checar(page.get_by_text('Aluguel do galpão').first.is_visible(), 'aluguel na lista de contas fixas')
    nova_conta_fixa(page, '120', 'Internet', 'Galpão e contas', HOJE.day, comeca=MESES[HOJE.month - 1].capitalize())

    # Funcionário: salário no dia de hoje, começando este mês (lança hoje como "Salário Túlio")
    ir(page, '/empresa/funcionarios')
    page.get_by_role('button', name='Adicionar', exact=True).click()
    page.get_by_role('dialog', name='Novo funcionário').wait_for()
    shot(page, '05c-funcionario-valor')
    teclado_livre(page, 'novo funcionário')
    digitar(page, '1800')
    page.get_by_role('button', name='Continuar').click()
    page.get_by_label('Nome').fill('Túlio')
    checar(page.get_by_role('group', name='Categoria').count() == 0 and page.get_by_role('switch').count() == 0, 'funcionário pede só nome, salário, dia e quando começa')
    page.get_by_role('button', name=re.compile('^Dia do pagamento')).click()
    page.get_by_role('radiogroup', name='Dia do mês').get_by_role('radio', name=str(HOJE.day), exact=True).click()
    page.get_by_role('radiogroup', name='Começa em').get_by_role('radio', name=MESES[HOJE.month - 1].capitalize()).click()
    shot(page, '05d-funcionario-detalhes')
    page.get_by_role('dialog').get_by_role('button', name='Salvar').click()
    aviso(page, 'Funcionário cadastrado', 'cadastrou o funcionário')
    page.wait_for_timeout(600)
    checar(page.get_by_role('button', name=re.compile('^Túlio')).count() == 1, 'funcionário na lista pelo nome')
    shot(page, '05e-funcionarios', cheia=True)
    conferir_tela(page, '05e', 'funcionários do Paulo')
    ir(page, '/empresa/contas-fixas')
    checar(page.get_by_role('button', name=re.compile('Salário Túlio')).count() == 0, 'contas fixas sem o salário (fica em Funcionários)')
    checar(page.get_by_role('button', name=re.compile('^Funcionários')).count() == 1, 'contas fixas mostram a linha Funcionários')
    total_fixas = 120 + 1800 + (2500 if HOJE.day <= 10 else 0)
    checar(page.get_by_text(f'R$\u00a0{total_fixas:,}'.replace(',', '.') + ',00').count() == 1, f'total das contas fixas soma o salário ({total_fixas})')
    shot(page, '05f-contas-fixas', cheia=True)
    conferir_tela(page, '05f', 'contas fixas do Paulo')

    page.get_by_role('link', name='Histórico').click()
    page.wait_for_url('**/historico')
    page.wait_for_timeout(800)
    checar(page.get_by_role('heading', name='Histórico de lançamentos').is_visible(), 'aba Histórico com o título novo')
    checar(page.get_by_role('button', name=re.compile('Internet.*Fixa')).count() == 1, 'internet lançada sozinha hoje, uma vez, com a marca Fixa')
    checar(page.get_by_role('button', name=re.compile('^Salário Túlio.*Funcionários · Fixa')).count() == 1, 'salário aparece como Salário Túlio')
    checar(page.get_by_role('radio', name=re.compile('^Tudo')).count() == 0, 'Histórico sem os cartões Tudo/Entradas/Saídas')
    checar(page.locator('main [aria-hidden].rounded-full.font-titulo').count() == 0, 'Histórico sem a bolinha de quem lançou')
    checar(page.get_by_role('button', name='Próximo mês').is_disabled(), 'seletor não avança para mês vazio no futuro')
    shot(page, '06-historico-paulo', cheia=True)
    conferir_tela(page, '06', 'histórico do Paulo')

    # Meta com prazo: até o mês que vem
    page.get_by_role('link', name='Empresa').click()
    page.get_by_role('button', name=re.compile('Definir uma meta')).click()
    page.get_by_role('dialog', name='Definir uma meta').wait_for()
    shot(page, '07-meta')
    teclado_livre(page, 'definir meta')
    page.get_by_role('button', name=re.compile('^Prazo:')).click()
    page.get_by_role('radiogroup', name='Até quando').get_by_role('radio', name=re.compile('^' + MESES[PROX.month - 1].capitalize())).click()
    digitar(page, '20000')
    page.get_by_role('dialog').get_by_role('button', name='Salvar').click()
    aviso(page, 'Meta salva', 'meta salva')
    checar(page.get_by_role('button', name=re.compile(f'^Meta até {MESES[PROX.month - 1]}')).count() == 1, 'cartão diz até quando é a meta')
    checar(page.get_by_text('Faltam').first.is_visible(), 'meta mostra quanto falta')
    # Com o salário e o aluguel, o caixa do Paulo fica negativo em 60 dias: a linha do caixa vira o aviso.
    checar(page.get_by_text('o caixa fica em').count() + page.get_by_text('Dá para').count() == 1, 'uma linha só embaixo do caixa (aviso ou fôlego)')
    shot(page, '08-empresa-paulo', cheia=True)
    conferir_tela(page, '08', 'empresa do Paulo')
    page.get_by_role('button', name=re.compile('^Meta até')).click()
    page.wait_for_url('**/empresa/meta')
    checar(page.get_by_text(f'Por mês até {MESES[PROX.month - 1]}').is_visible(), 'meta diz quanto precisa entrar por mês até o prazo')
    checar(page.get_by_text('R$\u00a010.000,00').count() >= 1, 'por mês = 20.000 ÷ 2 meses')
    shot(page, '08b-meta-paulo', cheia=True)
    conferir_tela(page, '08b', 'meta do Paulo')
    ir(page, '/empresa/caixa')
    checar(page.get_by_text('Fôlego').count() == 1, 'caixa mostra o fôlego com contas fixas')
    page.get_by_role('link', name='Ajustes').click()
    shot(page, '09-ajustes-paulo', cheia=True)
    conferir_tela(page, '09', 'ajustes do Paulo')
    checar(page.get_by_text('Termos').count() == 0, 'sem termos de uso')
    checar(page.get_by_text('Quem lança').count() == 0 and page.get_by_text('Produção').count() == 0, 'Ajustes só com a pessoa logada, sem a função')
    page.get_by_role('button', name=re.compile('^Seu nome')).click()
    checar(page.get_by_role('dialog', name='Seu nome').get_by_label('Nome').input_value() == 'Paulo', 'Seu nome edita o próprio nome')
    page.keyboard.press('Escape')
    page.wait_for_timeout(300)
    sair(page)

    # 4. Lucas entra pelo convite
    page.goto(link)
    page.get_by_role('heading', name=f'Paulo chamou você para a {EMPRESA}').wait_for()
    shot(page, '10-convite')
    page.get_by_role('button', name='Criar minha conta').click()
    page.wait_for_url('**/criar-conta')
    page.get_by_text(f'Para entrar na {EMPRESA}, a convite de Paulo.').wait_for(timeout=3000)
    page.get_by_label('Seu nome').fill('Lucas')
    page.get_by_label('E-mail').fill(EMAIL_B)
    page.get_by_label('Senha', exact=True).fill('zelus456')
    page.get_by_role('button', name='Criar conta').click()
    page.get_by_role('heading', name=f'Entrar na {EMPRESA}').wait_for()
    checar(page.get_by_label('O que você faz na empresa').count() == 0, 'convite sem a função')
    page.get_by_role('button', name='Entrar na empresa').click()
    page.wait_for_url(BASE + '/')
    page.get_by_label('Lançando como Lucas').wait_for(timeout=6000)
    checar(page.get_by_text('Paulo').count() == 0, 'Lançar sem nada da outra pessoa')
    # Lucas lança o sinal com um cliente novo
    escolher_cliente(page, 'Ana', novo=True)
    shot(page, '10b-lancar-com-cliente')
    digitar(page, '5000')
    page.get_by_role('radio', name='Entrada').click()
    page.get_by_role('group', name='Categoria').get_by_role('button', name='Sinal de cliente').click()
    page.get_by_role('button', name='Lançar entrada').click()
    aviso(page, 'Entrada de R$ 5.000,00 lançada', 'Lucas lançou o sinal com cliente')
    checar(page.get_by_role('button', name='Escolher cliente').count() == 1, 'depois de lançar, o cliente volta para vazio')
    digitar(page, '2000')
    page.get_by_role('radio', name='Entrada').click()
    page.get_by_role('button', name='Lançar entrada').click()
    aviso(page, 'Entrada de R$ 2.000,00 lançada', 'Lucas lançou sem cliente')
    page.get_by_role('link', name='Histórico').click()
    page.wait_for_timeout(400)
    checar(page.get_by_text('Material').count() == 0, 'Histórico do Lucas não mostra o do Paulo')
    checar(page.get_by_role('button', name=re.compile('^Sinal de cliente Ana')).count() == 1, 'linha sem descrição: categoria e o cliente embaixo')
    checar(page.get_by_role('button', name=re.compile('^Entrada Sem categoria')).count() == 1, 'linha sem nada não repete o tipo embaixo')
    checar(page.get_by_text('Paulo').count() == 0, 'Histórico sem nada da outra pessoa')
    shot(page, '10c-historico-lucas', cheia=True)
    # Editar: o cliente vem preenchido e dá para tirar
    page.get_by_role('button', name=re.compile('^Sinal de cliente Ana')).click()
    page.get_by_role('dialog', name='Editar lançamento').wait_for()
    checar(page.get_by_role('dialog').get_by_role('button', name='Cliente: Ana').count() == 1, 'editar mostra o cliente')
    radios = page.get_by_role('dialog').get_by_role('radiogroup', name='Tipo do lançamento').get_by_role('radio')
    checar(radios.all_inner_texts() == ['Entrada', 'Saída'], 'Entrada antes de Saída no Editar')
    shot(page, '10d-editar-com-cliente')
    page.get_by_role('dialog').get_by_label('Fechar').click()
    page.wait_for_timeout(400)

    # Conta do Paulo: só para ver
    ir(page, '/empresa/contas-fixas')
    page.get_by_role('button', name=re.compile('Aluguel do galpão')).last.click()
    d = page.get_by_role('dialog')
    checar(d.get_by_text('Só Paulo pode alterar ou encerrar esta conta.').is_visible(), 'conta fixa do outro: só ver')
    shot(page, '11-conta-do-outro')
    d.get_by_label('Fechar').click()
    page.wait_for_timeout(300)

    # Lucas cadastra a luz (valor muda), que venceu ontem: fica atrasada, ele paga com outro valor
    if HOJE.day > 1:
        ontem = HOJE.day - 1
        nova_conta_fixa(page, '650', 'Luz', 'Galpão e contas', ontem, valor_muda=True, comeca=MESES[HOJE.month - 1].capitalize())
        ir(page, '/empresa/proximos')
        linha = page.get_by_role('button', name=re.compile('Luz.*Atrasada'))
        checar(linha.count() == 1, 'luz atrasada em Próximos 30 dias')
        linha.first.click()
        page.get_by_role('dialog', name='Luz').wait_for()
        shot(page, '12-pagar-luz')
        digitar(page, '710')
        page.get_by_role('dialog').get_by_role('button', name='Marcar como pago').click()
        aviso(page, 'marcada como paga', 'luz marcada como paga')
        page.wait_for_timeout(600)
        checar(page.get_by_role('button', name=re.compile('Luz.*Atrasada')).count() == 0, 'luz paga sai dos próximos dias')
        page.wait_for_timeout(2500)  # depois de a outra busca (tempo real) chegar, não pode voltar
        checar(page.get_by_role('button', name=re.compile('Luz.*Atrasada')).count() == 0, 'luz paga não volta depois da atualização')
        proxima = page.get_by_role('button', name=re.compile('Luz.*A pagar'))
        if proxima.count():
            proxima.first.click()
            page.get_by_role('dialog').get_by_role('button', name='Não paguei este mês').click()
            page.get_by_role('dialog').get_by_role('button', name=re.compile('^Não paguei ')).click()
            aviso(page, 'fica de fora', 'pulou a luz do mês que vem')
            page.wait_for_timeout(500)
            checar(page.get_by_role('button', name=re.compile('Luz.*A pagar')).count() == 0, 'mês pulado sai dos próximos dias')
            page.wait_for_timeout(2500)
            checar(page.get_by_role('button', name=re.compile('Luz.*A pagar')).count() == 0, 'mês pulado não volta depois da atualização')
        page.get_by_role('link', name='Histórico').click()
        page.wait_for_timeout(500)
        checar(page.get_by_role('button', name=re.compile('Luz.*Fixa')).count() == 1, 'luz paga aparece no Histórico do Lucas com a marca Fixa')
        checar(page.get_by_text('−R$\u00a0710,00').count() >= 1, 'luz com o valor trocado (−R$ 710,00)')
    page.get_by_role('link', name='Empresa').click()
    page.wait_for_url('**/empresa')
    shot(page, '13-empresa-lucas', cheia=True)
    conferir_tela(page, '13', 'empresa do Lucas')
    page.get_by_role('button', name='Lançamentos do mês').click()
    page.wait_for_url('**/empresa/lancamentos')
    shot(page, '14-lancamentos-empresa')
    page.get_by_role('button', name=re.compile('^P Material|Material')).first.click()
    d = page.get_by_role('dialog')
    d.wait_for()
    checar(d.get_by_text('Só Paulo pode alterar ou excluir este lançamento.').is_visible(), 'lançamento do outro: só ver')
    d.get_by_label('Fechar').click()
    page.wait_for_timeout(300)
    checar(page.get_by_role('radio', name=re.compile('^Tudo')).count() == 1, 'lançamentos da Empresa continuam com os cartões')
    sair(page)

    # 5. Paulo lança o material da Ana, confere o lucro dela e conclui
    entrar(page, EMAIL_A, 'zelus123')
    escolher_cliente(page, 'Ana')
    digitar(page, '1200')
    page.get_by_role('group', name='Categoria').get_by_role('button', name='Material').click()
    page.get_by_role('button', name='Lançar saída').click()
    aviso(page, 'Saída de R$ 1.200,00 lançada', 'Paulo lançou o material da Ana')
    ir(page, '/empresa/clientes')
    checar(page.get_by_role('button', name=re.compile(r'^Ana.*76% de margem.*\+R\$\s3\.800,00')).count() == 1, 'lista de clientes com o lucro (5.000 − 1.200)')
    shot(page, '15a-clientes', cheia=True)
    conferir_tela(page, '15a', 'clientes')
    page.get_by_role('button', name=re.compile('^Ana')).click()
    page.wait_for_url('**/empresa/clientes/*')
    checar(page.get_by_text('+R$\u00a03.800,00').count() == 1 and page.get_by_text('R$\u00a05.000,00').count() >= 1 and page.get_by_text('R$\u00a01.200,00').count() >= 1, 'detalhe do cliente: entrou, gastou e lucro')
    checar(page.get_by_text('76% de margem').count() == 1, 'detalhe do cliente: margem')
    checar(page.get_by_role('button', name=re.compile('^Sinal de cliente.*Lucas')).locator('.font-titulo').count() == 1, 'lançamentos do cliente com a inicial de quem lançou')
    shot(page, '15b-cliente-ana', cheia=True)
    conferir_tela(page, '15b', 'cliente Ana')
    page.get_by_role('button', name='Renomear').click()
    page.get_by_role('dialog', name='Renomear').get_by_label('Nome do cliente').fill('Ana Souza')
    page.get_by_role('dialog').get_by_role('button', name='Salvar').click()
    page.get_by_role('heading', name='Ana Souza').wait_for(timeout=6000)
    checar(True, 'renomeou o cliente do outro')
    page.get_by_role('button', name='Marcar como concluído').click()
    aviso(page, 'Ana Souza concluído', 'concluiu o cliente')
    page.get_by_label('Voltar').click()
    page.wait_for_url('**/empresa/clientes')
    checar(page.get_by_text('Todos os clientes estão concluídos.').is_visible(), 'concluído sai da lista principal')
    page.get_by_role('button', name=re.compile('^Concluídos')).click()
    checar(page.get_by_role('button', name=re.compile('^Ana Souza')).count() == 1, 'concluído continua em Concluídos')
    ir(page, '/')
    page.get_by_role('button', name='Escolher cliente').click()
    checar(page.get_by_role('dialog', name='Cliente').get_by_role('button', name='Ana Souza').count() == 0, 'cliente concluído não aparece para escolher')
    page.keyboard.press('Escape')
    page.wait_for_timeout(300)

    # Importar: uma linha pessoal não entra
    ontem = HOJE - timedelta(days=1)
    dd = ontem.strftime('%d/%m/%Y')
    ir(page, '/importar')
    page.get_by_label('Extrato').fill(f'{dd} PIX RECEBIDO JOAO SILVA 900,00\n{dd} POSTO SHELL 150,00 D\n{dd} FARMACIA PESSOAL 80,00 D')
    page.get_by_role('button', name='Ler extrato').click()
    page.get_by_role('heading', name='Revisar extrato').wait_for()
    linhas = page.get_by_role('radiogroup').filter(has=page.get_by_role('radio', name='Pessoal'))
    checar(linhas.count() >= 5, 'cada linha pergunta Da empresa ou Pessoal (todos, grupos e linhas)')
    checar(page.get_by_role('radio', name='Da empresa', checked=True).count() >= 3, 'o padrão é Da empresa')
    page.get_by_role('radiogroup', name=re.compile('Farmacia', re.I)).get_by_role('radio', name='Pessoal').click()
    shot(page, '16-importar-revisar', cheia=True)
    conferir_tela(page, '16', 'revisar extrato', abas=False)
    page.get_by_role('button', name='Importar 2 lançamentos').click()
    page.wait_for_url('**/historico')
    aviso(page, '2 lançamentos importados', 'importou só os da empresa')
    checar(page.get_by_text(re.compile('Farmacia', re.I)).count() == 0, 'o pessoal não foi lançado')

    # Paulo desliga o funcionário e encerra a internet
    ir(page, '/empresa/funcionarios')
    page.get_by_role('button', name=re.compile('^Túlio')).click()
    page.get_by_role('dialog', name='Editar funcionário').wait_for()
    page.get_by_role('button', name='Desligar').click()
    page.get_by_role('dialog').get_by_role('button', name='Desligar', exact=True).click()
    aviso(page, 'Funcionário desligado', 'desligou o funcionário')
    checar(page.get_by_text(f'Último em {MESES[HOJE.month - 1]}').count() == 1, 'desligado fica até o fim do mês')
    ir(page, '/empresa/contas-fixas')
    page.get_by_role('button', name=re.compile('Internet')).last.click()
    page.get_by_role('dialog', name='Editar conta fixa').wait_for()
    shot(page, '15-editar-conta')
    page.get_by_role('button', name='Encerrar conta fixa').click()
    page.get_by_role('dialog').get_by_role('button', name='Encerrar', exact=True).click()
    aviso(page, 'Conta fixa encerrada', 'Paulo encerrou a internet')
    checar(page.get_by_text(f'Última em {MESES[HOJE.month - 1]}').count() == 1, 'internet encerrada fica até o fim do mês')
    ctx.close()

    # 6. Alturas obrigatórias no exemplo
    TELAS = [('/', 'lancar'), ('/historico', 'historico'), ('/empresa', 'empresa'), ('/empresa/caixa', 'caixa'), ('/empresa/meta', 'meta'),
             ('/empresa/mes', 'resumo-mes'), ('/empresa/proximos', 'proximos'), ('/empresa/clientes', 'clientes'),
             ('/empresa/clientes/exemplo-cliente-sergio', 'cliente'), ('/empresa/funcionarios', 'funcionarios'),
             ('/empresa/contas-fixas', 'contas-fixas'), ('/empresa/lancamentos', 'lancamentos-empresa'), ('/ajustes', 'ajustes'),
             ('/importar', 'importar'), ('/privacidade', 'privacidade')]
    for (w, h, nome) in ALTURAS:
        c, pg = contexto(w, h)
        for (rota, tela) in [('/entrar', 'entrar'), ('/criar-conta', 'criar-conta'), ('/convite/NAOEXISTE', 'convite-invalido')]:
            pg.goto(BASE + rota)
            pg.wait_for_selector('main')
            pg.wait_for_timeout(500)
            conferir_tela(pg, tela, f'{tela} {w}x{h}', abas=False)
            shot(pg, f'19-{nome}-{tela}')
        pg.goto(BASE + '/exemplo')
        pg.wait_for_url(BASE + '/')
        pg.wait_for_timeout(600)
        respiros = {}
        for (rota, tela) in TELAS:
            pg.goto(BASE + rota)
            pg.wait_for_selector('main')
            pg.wait_for_timeout(600)
            if rota == '/':
                sem_corte_lancar(pg, f'{w}x{h}')
            m = conferir_tela(pg, tela, f'{tela} {w}x{h}', abas=rota not in ('/importar', '/privacidade'))
            if m['rola'] > 0 and rota not in ('/importar', '/privacidade'):
                respiros[tela] = m['respiro']
            shot(pg, f'20-{nome}-{tela}', cheia=True)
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
            pg.wait_for_timeout(500)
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
        atrasada = pg.get_by_role('button', name=re.compile('Luz.*Atrasada'))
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
        pg.goto(BASE + '/ajustes')
        pg.wait_for_selector('main')
        pg.wait_for_timeout(500)
        pg.get_by_role('button', name=re.compile('Saldo inicial')).first.click()
        pg.get_by_role('dialog', name='Saldo inicial').wait_for()
        shot(pg, f'25-{nome}-saldo-inicial')
        teclado_livre(pg, f'{w}x{h} saldo inicial')
        c.close()
    nav.close()

