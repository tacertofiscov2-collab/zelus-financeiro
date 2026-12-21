"""Conferência do app de ponta a ponta.

Fluxo: Paulo cria a conta e a empresa, cadastra contas fixas, um funcionário e a meta com prazo; Lucas entra pelo
convite, lança com um cliente novo, vê as contas do Paulo só para consultar, cadastra a luz (valor muda), marca como
paga e pula o mês que vem; Paulo lança o material do mesmo cliente, confere o lucro dele, conclui o cliente, importa
um extrato (da empresa e pessoal), desliga o funcionário e encerra uma conta. Depois, o exemplo nas alturas obrigatórias (375x677, 375x630, 375x548, 390x844 e 1280x800): nada cortado,
sem rolar "só um pouquinho", sem barra de rolagem, mesmo respiro no fim e toda linha com duas linhas de texto.

Uso: python ferramentas/conferir3.py [BASE] [PASTA_DOS_PRINTS] [--webkit] [--sb]
  --sb: contra o banco de verdade (contas teste1/teste2@zelus.test, empresa "Empresa Teste").
"""
import atexit
import os
import sys
from playwright.sync_api import sync_playwright
from apoio_conferencia import ALTURAS, SB, erros, ok
from conferir_paulo import conferir_paulo
from conferir_dupla import conferir_dupla
from conferir_exemplo import conferir_exemplo

terminou = False

# O relatório sai mesmo se o script parar no meio (o que já foi conferido não se perde).
def _relatorio():
    print('\n'.join('ok  ' + o for o in ok))
    print(f'{len(ok) + len(erros)} verificações')
    print('\n'.join('ERRO ' + e for e in erros) or ('sem erros' if terminou else 'conferência interrompida'))


atexit.register(_relatorio)


with sync_playwright() as p:
    chrome = '/usr/bin/google-chrome'
    nav = p.webkit.launch() if '--webkit' in sys.argv else p.chromium.launch(
        executable_path=chrome if os.path.isfile(chrome) else None)

    def contexto(w=375, h=630):
        c = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo', has_touch=True, is_mobile=w < 600)
        pg = c.new_page()
        pg.set_default_timeout(12000 if not SB else 30000)
        pg.on('console', lambda m: erros.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
        pg.on('pageerror', lambda e: erros.append(f'pageerror: {e}'))
        return c, pg

    for w, h, nome in (ALTURAS[:1] if SB else ALTURAS):
        print(f'Conta nova {w}x{h}', flush=True)
        ctx, page = contexto(w, h)
        link = conferir_paulo(page, w, h)
        conferir_dupla(page, w, h, link)
        ctx.close()

    for w, h, nome in ALTURAS:
        ctx, page = contexto(w, h)
        conferir_exemplo(page, w, h, nome)
        ctx.close()
    nav.close()

terminou = True
if erros:
    sys.exit(1)
