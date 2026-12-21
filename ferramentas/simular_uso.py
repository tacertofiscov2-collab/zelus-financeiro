"""Com npm run preview local, execute python ferramentas/simular_uso.py --semente 1."""
import argparse
import random
import time
import traceback
from datetime import date, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright
from acoes_uso import Uso
from conferir_saldos import conferir

parser = argparse.ArgumentParser()
parser.add_argument('--semente', type=int, default=1)
parser.add_argument('--motor', choices=['chromium', 'webkit'], default='chromium')
parser.add_argument('--minutos', type=float, default=10)
parser.add_argument('--altura', type=int, default=677)
parser.add_argument('--data', type=date.fromisoformat, default=date.today())
a = parser.parse_args()
pasta = Path('entrega/simulacao')
pasta.mkdir(parents=True, exist_ok=True)
nome = pasta / f'{a.motor}-{a.semente}-{int(time.time())}'
rng = random.Random(a.semente)
erros = []
acoes = ('cliente meta salario fixa hoje ontem futuro editar excluir desfazer extrato pagar pular '
         'alterar desligar renomear concluir trocar mes recarregar voltar meta tirar hoje cliente').split()

with sync_playwright() as pw, nome.with_suffix('.log').open('w', buffering=1) as log:
    print(a, file=log)
    largura = {800: 1280, 844: 390}.get(a.altura, 375)
    nav = getattr(pw, a.motor).launch()
    p = nav.new_page(viewport=dict(width=largura, height=a.altura), service_workers='block', has_touch=True, is_mobile=largura < 600,
                     locale='pt-BR', timezone_id='America/Sao_Paulo')
    # MOCK: telemetria externa indisponível no ambiente local.
    p.route("**/_vercel/insights/**", lambda rota: rota.fulfill(status=200, content_type="application/javascript", body=""))
    p.set_default_timeout(40000)
    # Motion sincroniza a animação com a linha do tempo nativa da página.
    # Preservar o relógio de animação a cada navegação. Só a data civil é simulada.
    p.context.add_init_script('window.tempos = {performance, requestAnimationFrame, cancelAnimationFrame}')
    p.clock.set_fixed_time(f'{a.data}T12:00:00-03:00')
    p.add_init_script('''for (const [k,v] of Object.entries(window.tempos))
        Object.defineProperty(window,k,{value:v, configurable:true, writable:true})''')
    p.on('pageerror', lambda e: erros.append(str(e)))
    p.on('console', lambda m: erros.append(m.text) if m.type == 'error' else None)

    def verificar():
        p.wait_for_function("""() => [...document.querySelectorAll('[role=dialog]')].every(d => d.getBoundingClientRect().bottom <= innerHeight+1)""")
        p.wait_for_timeout(250)
        falhas = p.evaluate("""() => {
          const raiz = [...document.querySelectorAll('[role=dialog]')].at(-1) || document.body
          const tec = raiz.querySelector('[aria-label=Teclado]')
          const t = tec?.getBoundingClientRect(), erros = []
          if(document.documentElement.scrollWidth > innerWidth) erros.push('rolagem lateral')
          for(const b of raiz.querySelectorAll('button, h1, .numeros, span:only-child')){
            const r = b.getBoundingClientRect()
            if(!r.width || b.closest('.overflow-x-auto')) continue
            if(r.left < -1 || r.right > innerWidth+1 || (b.clientWidth && getComputedStyle(b).overflowX !== 'visible' && b.scrollWidth>b.clientWidth+2))
              erros.push('corte '+b.innerText)
            if(t && b.matches('button') && !tec.contains(b) && r.top<t.bottom-1 && r.bottom>t.top+1
              && r.left<t.right && r.right>t.left) erros.push('teclado '+b.innerText)
          }
          return erros
        }""")
        assert not erros and not falhas, (erros, falhas, p.url)

    uso = Uso(p, rng, a.data, verificar)
    inicio = time.monotonic()
    i = 0
    try:
        uso.preparar()
        while time.monotonic() - inicio < a.minutos * 60 or i % 10:
            lote = acoes.copy()
            rng.shuffle(lote)
            for acao in lote:
                i += 1
                print(i, round(time.monotonic()-inicio, 1), uso.hoje, uso.pessoa, acao, file=log)
                uso.agir(acao, i)
                verificar()
                if i % 10 == 0:
                    print('saldos', conferir(p, uso.hoje, uso.ir), file=log)
                    uso.hoje += timedelta(days=1)
                    p.clock.set_fixed_time(f'{uso.hoje}T12:00:00-03:00')
                    p.reload()
                    p.locator('main').wait_for()
                    verificar()
                    if time.monotonic() - inicio >= a.minutos * 60:
                        break
        print('OK', i, time.monotonic() - inicio, file=log)
    except Exception:
        traceback.print_exc(file=log)
        p.screenshot(path=str(nome)+'.png')
        raise
    finally:
        nav.close()
