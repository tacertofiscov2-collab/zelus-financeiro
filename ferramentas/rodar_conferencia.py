"""Executa conferir3.py sem alterar o original, usando o motor local do Playwright."""
import runpy
import sys
from pathlib import Path
from playwright.sync_api import BrowserType, Browser, Playwright

motor = sys.argv.pop(1)
if motor not in ('chromium', 'webkit'):
    raise SystemExit('Use chromium ou webkit, URL local e pasta de prints')
if '--sb' in sys.argv:
    raise SystemExit('Apenas para conferência local')
iniciar = BrowserType.launch
contexto = Browser.new_context


def abrir(self, **opcoes):
    # O original aponta para um Chrome de sistema, ausente no ambiente de testes.
    return iniciar(self, slow_mo=150)


def local(self, **opcoes):
    c = contexto(self, service_workers='block', **opcoes)
    # MOCK: só o script de telemetria, ausente na prévia local.
    c.route('**/_vercel/insights/**', lambda rota: rota.fulfill(status=200, content_type='application/javascript', body=''))
    return c


BrowserType.launch = abrir
Browser.new_context = local
if motor == 'webkit':
    Playwright.chromium = Playwright.webkit
runpy.run_path(str(Path(__file__).with_name('conferir3.py')))
