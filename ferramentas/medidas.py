"""Geometria das listas e do teclado, com ou sem uma folha aberta."""

LISTAS = """() => {
  const titulos = [...document.querySelectorAll('main button .line-clamp-2')];
  const falhas = [];
  for (const titulo of titulos) {
    const linha = titulo.closest('button');
    const valor = linha.querySelector('.numeros');
    const direita = linha.lastElementChild;
    const detalhe = titulo.nextElementSibling;
    const r = valor?.getBoundingClientRect();
    if (!r || direita.textContent.trim() !== valor.textContent.trim() ||
        Math.abs(r.top - titulo.getBoundingClientRect().top) > 1 ||
        direita.getBoundingClientRect().height > r.height + 1 ||
        r.height > parseFloat(getComputedStyle(valor).lineHeight) + 1 ||
        r.left < titulo.getBoundingClientRect().right) falhas.push(titulo.textContent);
    if (detalhe?.classList.contains('truncate') &&
        (detalhe.scrollHeight > parseFloat(getComputedStyle(detalhe).lineHeight) + 1 ||
         detalhe.getBoundingClientRect().top < r.bottom - 1 ||
         detalhe.textContent.split(' · ').includes(titulo.textContent))) falhas.push(detalhe.textContent);
  }
  return {total: titulos.length, falhas};
}"""

TECLADO = """() => {
  const d = [...document.querySelectorAll('[role=dialog]')].pop() || document.querySelector('main');
  const tec = d.querySelector('[aria-label=Teclado]');
  if (!tec) return null;
  const teclas = [...tec.querySelectorAll('button')].map(b => b.getBoundingClientRect());
  const t = tec.getBoundingClientRect();
  const botoes = [...d.querySelectorAll('button')].filter(b => !tec.contains(b));
  const sobre = botoes.filter(b => {
    const r = b.getBoundingClientRect();
    return teclas.some(k => r.top < k.bottom - 0.5 && r.bottom > k.top + 0.5);
  }).map(b => b.innerText);
  const rolagem = [d,...d.querySelectorAll('*')].filter(e => getComputedStyle(e).overflowY === 'auto' && e.contains(tec));
  const visor = window.visualViewport;
  const painel = d.getBoundingClientRect();
  return {
    sobre, rola: Math.max(0, ...rolagem.map(e => e.scrollHeight - e.clientHeight)),
    cabe: painel.height <= visor.height + 1 && painel.bottom <= visor.height + visor.offsetTop + 1,
    teclas: teclas.length === 13 && teclas.every(k => k.height >= 44 && k.width >= 44 &&
      k.bottom <= t.bottom + 0.5 && k.top >= t.top - 0.5),
    numero: d.querySelector('[aria-live=polite]').getBoundingClientRect().width <= d.clientWidth
  };
}"""


def conferir_listas(page, rotulo, checar):
    m = page.evaluate(LISTAS)
    if m['total']:
        checar(not m['falhas'], f'{rotulo}: valor sozinho à direita em {m["total"]} linhas {m["falhas"]}')
    for grupo in page.locator('section[aria-label=Agendados]').all():
        checar('A pagar' not in grupo.inner_text() and 'A receber' not in grupo.inner_text(),
               f'{rotulo}: Agendados sem situação redundante')


def conferir_teclado(page, rotulo, checar):
    m = page.evaluate(TECLADO)
    checar(m is not None, f'{rotulo}: teclado presente')
    if not m:
        return
    checar(m['teclas'], f'{rotulo}: 13 teclas inteiras de pelo menos 44px')
    checar(m['cabe'] and m['numero'], f'{rotulo}: painel e valor dentro da área visível')
    checar(not m['sobre'], f'{rotulo}: nenhum botão sobre as teclas {m["sobre"]}')
    checar(not (0 < m['rola'] < 48), f'{rotulo}: sem rolagem curta ({m["rola"]}px)')


def conferir_formulario(page, rotulo, checar):
    rola = page.get_by_role('dialog').evaluate("""d => Math.max(0, ...[...d.querySelectorAll('*')]
        .filter(e => getComputedStyle(e).overflowY === 'auto')
        .map(e => e.scrollHeight - e.clientHeight))""")
    checar(not (0 < rola < 48), f'{rotulo}: sem rolagem curta ({rola}px)')


def conferir_visor(page, checar):
    # Simula a barra sobre uma janela maior, sem alterar innerHeight. No limite, deve rolar.
    page.evaluate("""() => {
      const v = visualViewport;
      Object.defineProperty(v, 'height', {value: 390, configurable: true});
      Object.defineProperty(v, 'offsetTop', {value: 20, configurable: true});
      v.dispatchEvent(new Event('scroll'));
    }""")
    conferir_teclado(page, 'Saldo inicial com visor reduzido', checar)
    acao = page.get_by_role('dialog').get_by_role('button', name='Salvar', exact=True)
    acao.scroll_into_view_if_needed()
    r = acao.bounding_box()
    checar(r and 20 <= r['y'] <= 410 - r['height'] + 1, 'rolagem alcança Salvar no visor reduzido')
    page.evaluate("""() => {
      delete visualViewport.height;
      delete visualViewport.offsetTop;
      visualViewport.dispatchEvent(new Event('resize'));
    }""")


MEDIR = """() => {
  const main = document.querySelector('main');
  const rola = main.scrollHeight - main.clientHeight;
  const barra = getComputedStyle(main).scrollbarWidth;
  const lateral = document.documentElement.scrollWidth - window.innerWidth;
  // Texto cortado com reticências ou passando da caixa.
  const cortados = [...main.querySelectorAll('*')].filter(e => {
    const cs = getComputedStyle(e);
    if (!e.textContent.trim() || e.children.length > 0) return false;
    if (e.matches('button .line-clamp-2 + .truncate')) return false; // detalhe de lançamento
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
