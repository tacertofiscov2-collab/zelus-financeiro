#!/usr/bin/env python3
"""Gera MAPA_CODIGO.md: um índice compacto do projeto (arquivos, tamanho e símbolos
com número de linha), para achar código lendo o mapa em vez dos arquivos.

Uso:
  python gerar_mapa.py [raiz] [--out MAPA_CODIGO.md] [--so pasta1,pasta2] [--max-linhas 300]
  python gerar_mapa.py . --stdout          # imprime em vez de salvar

Só usa a biblioteca padrão (funciona no Windows, Mac e Linux).
"""
import argparse
import os
import re
import sys
from datetime import datetime

IGNORAR_PASTAS = {
    ".git", "node_modules", "dist", "build", ".next", ".nuxt", ".svelte-kit", "out",
    "coverage", ".turbo", ".vercel", ".cache", "__pycache__", ".venv", "venv", "env",
    ".idea", ".vscode", "vendor", "target", "android", "ios", ".expo", "refs", "referencias", "entrega", "dev-dist",
}
IGNORAR_ARQUIVOS = {
    "package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lockb", "MAPA_CODIGO.md",
}
EXTENSOES = {
    ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".vue", ".svelte", ".astro",
    ".py", ".sql", ".css", ".scss", ".html", ".go", ".rs", ".php", ".rb", ".java", ".kt",
    ".swift", ".dart", ".sh", ".ps1",
}

JS = [
    r"^export\s+default\s+(?:async\s+)?function\s*\*?\s*(\w+)?",
    r"^export\s+(?:async\s+)?function\s*\*?\s*(\w+)",
    r"^export\s+(?:const|let|var)\s+(\w+)",
    r"^export\s+(?:abstract\s+)?class\s+(\w+)",
    r"^export\s+(?:interface|type|enum)\s+(\w+)",
    r"^(?:async\s+)?function\s*\*?\s*(\w+)",
    r"^(?:const|let)\s+(\w+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|\w+)\s*=>",
    r"^class\s+(\w+)",
    r"^(?:interface|type)\s+(\w+)",
    r"^export\s+default\s+(\w+)",
]
PADROES = {
    "js": [re.compile(p) for p in JS],
    "py": [re.compile(r"^(?:async\s+)?def\s+(\w+)"), re.compile(r"^class\s+(\w+)")],
    "sql": [re.compile(r"(?i)^\s*create\s+(?:or\s+replace\s+)?(?:table|view|function|policy|trigger|index|type)\s+(?:if\s+not\s+exists\s+)?([\w.\"]+)")],
    "go": [re.compile(r"^func\s+(?:\([^)]*\)\s*)?(\w+)"), re.compile(r"^type\s+(\w+)")],
    "rs": [re.compile(r"^(?:pub\s+)?(?:async\s+)?fn\s+(\w+)"), re.compile(r"^(?:pub\s+)?(?:struct|enum|trait)\s+(\w+)")],
    "css": [re.compile(r"^(:root|@layer\s+\w+|@media[^{]+|@keyframes\s+[\w-]+)")],
}
TIPO = {
    ".ts": "js", ".tsx": "js", ".js": "js", ".jsx": "js", ".mjs": "js", ".cjs": "js",
    ".vue": "js", ".svelte": "js", ".astro": "js",
    ".py": "py", ".sql": "sql", ".go": "go", ".rs": "rs", ".css": "css", ".scss": "css",
}
MAX_SIMBOLOS = 25


def simbolos(caminho, ext):
    tipo = TIPO.get(ext)
    linhas = 0
    achados = []
    try:
        with open(caminho, encoding="utf-8", errors="ignore") as f:
            for n, linha in enumerate(f, 1):
                linhas = n
                if not tipo or len(achados) >= MAX_SIMBOLOS:
                    continue
                for p in PADROES[tipo]:
                    m = p.match(linha)
                    if m:
                        nome = (m.group(1) if m.groups() and m.group(1) else "default").strip()
                        achados.append(f"{nome}:{n}")
                        break
    except OSError:
        return 0, []
    return linhas, achados


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("raiz", nargs="?", default=".")
    ap.add_argument("--out", default="MAPA_CODIGO.md")
    ap.add_argument("--so", default="", help="só estas pastas (separadas por vírgula)")
    ap.add_argument("--max-linhas", type=int, default=300, help="avisa arquivos maiores que isso")
    ap.add_argument("--stdout", action="store_true")
    a = ap.parse_args()

    raiz = os.path.abspath(a.raiz)
    alvos = [os.path.join(raiz, p.strip()) for p in a.so.split(",") if p.strip()] or [raiz]

    por_pasta = {}
    grandes = []
    total_arq = total_lin = 0
    for alvo in alvos:
        for dirpath, dirnames, filenames in os.walk(alvo):
            dirnames[:] = sorted(d for d in dirnames if d not in IGNORAR_PASTAS and not d.startswith("."))
            for nome in sorted(filenames):
                ext = os.path.splitext(nome)[1].lower()
                if ext not in EXTENSOES or nome in IGNORAR_ARQUIVOS or ".min." in nome:
                    continue
                caminho = os.path.join(dirpath, nome)
                n, simb = simbolos(caminho, ext)
                rel = os.path.relpath(caminho, raiz).replace(os.sep, "/")
                pasta = os.path.dirname(rel) or "."
                por_pasta.setdefault(pasta, []).append((nome, n, simb))
                total_arq += 1
                total_lin += n
                if n > a.max_linhas:
                    grandes.append((rel, n))

    out = [
        f"# MAPA_CODIGO (gerado {datetime.now():%Y-%m-%d %H:%M})",
        f"{total_arq} arquivos, {total_lin} linhas. Formato: arquivo (linhas) — símbolo:linha",
        "Gerado por gerar_mapa.py. Não editar à mão; regenerar após mudanças de estrutura.",
        "",
    ]
    if grandes:
        out.append(f"## ⚠ Arquivos acima de {a.max_linhas} linhas (candidatos a dividir)")
        out += [f"- {r} ({n})" for r, n in sorted(grandes, key=lambda x: -x[1])]
        out.append("")
    for pasta in sorted(por_pasta):
        out.append(f"## {pasta}/")
        for nome, n, simb in por_pasta[pasta]:
            s = " — " + ", ".join(simb) if simb else ""
            out.append(f"- {nome} ({n}){s}")
        out.append("")

    texto = "\n".join(out)
    if a.stdout:
        sys.stdout.write(texto)
    else:
        destino = os.path.join(raiz, a.out)
        with open(destino, "w", encoding="utf-8") as f:
            f.write(texto)
        print(f"MAPA salvo em {destino}: {total_arq} arquivos, {total_lin} linhas, {len(grandes)} grandes")


if __name__ == "__main__":
    main()
