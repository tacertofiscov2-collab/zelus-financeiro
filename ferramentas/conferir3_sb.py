"""Mesma conferência do conferir3.py, contra o app publicado e o banco de verdade.
Cria teste1@zelus.test (Paulo) e teste2@zelus.test (Lucas). Apague as duas contas no fim (ver ESTADO.md).
Uso: python ferramentas/conferir3_sb.py [BASE] [PASTA_DOS_PRINTS]"""
import os
import runpy
import sys

args = sys.argv[1:] or ['https://zelus-financeiro-pi.vercel.app']
if len(args) < 2:
    args.append('entrega/prints/v3-banco')
sys.argv = [sys.argv[0], *args, '--sb']
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'conferir3.py'), run_name='__main__')
