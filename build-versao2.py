#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gera a versao2/ do site a partir do index.html, sem a secao de preco.

O index.html e a unica fonte: edite o site no canvas como sempre e rode
este script depois para a versao2 acompanhar.

    python build-versao2.py

Cada etapa confere quantas substituicoes fez e aborta se o index.html
mudou de forma. Um erro aqui e melhor que uma versao2 publicada ainda
mostrando o preco.
"""
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
FONTE = RAIZ / "index.html"
SAIDA = RAIZ / "versao2"
URL = "https://danielcampetti.github.io/imob/versao2/"

# A pagina desce um nivel, entao todo caminho relativo ganha "../".
# Casa por aspa (e nao por src=/href=) porque o mockup do chat guarda
# caminhos em string de JS: image: './assets/imovel-cozinha.jpg'.
# Placeholders como "{{ m.image }}" e URLs https:// nao casam com nenhum.
CAMINHOS = [
    (r'(?<=["\'])\./', "../"),
    (r'(?<=["\'])_ds/', "../_ds/"),
    (r'(?<=["\'])assets/', "../assets/"),
]

# Depois da reescrita nao pode sobrar nenhum caminho local sem "../":
# na subpasta ele apontaria para versao2/... e daria 404.
ESCAPOU = r'''["'](?:\./)?(assets/[^"']*|_ds/[^"']*|[A-Za-z0-9_-]+\.js)["']'''

etapas = []


def le(caminho):
    # newline padrao: traduz CRLF para \n na leitura. O core.autocrlf=true
    # do git entrega o index.html em CRLF depois de cada checkout, e sem
    # normalizar os padroes abaixo (que casam \n) nao encontrariam nada.
    return caminho.read_text(encoding="utf-8")


def aplica(html, descricao, padrao, troca, esperado=1, flags=0):
    """Substitui e confere a contagem. Aborta se nao bater com o esperado."""
    novo, n = re.subn(padrao, troca, html, flags=flags)
    if esperado is not None and n != esperado:
        sys.exit(
            f"ERRO: '{descricao}' casou {n}x, esperava {esperado}x.\n"
            f"O index.html mudou de forma — ajuste o padrao em {Path(__file__).name}."
        )
    etapas.append(f"  {descricao} ({n}x)")
    return novo


def desce_um_nivel(html, rotulo):
    """Prefixa os caminhos relativos com ../ para valerem dentro de versao2/."""
    total = 0
    for padrao, troca in CAMINHOS:
        html, n = re.subn(padrao, troca, html)
        total += n
    if total == 0:
        sys.exit(f"ERRO: nenhum caminho relativo ajustado em {rotulo} — padrao quebrou?")
    escapou = sorted(set(re.findall(ESCAPOU, html)))
    if escapou:
        sys.exit(f"ERRO: caminho local sem ../ em {rotulo} (daria 404): {escapou}")
    etapas.append(f"  {rotulo}: caminhos relativos -> ../ ({total}x)")
    return html


def escreve(destino, html):
    # newline="\n" para gravar LF em qualquer plataforma: e assim que o
    # repositorio guarda os HTMLs, entao a versao2 nao aparece inteira
    # como alterada so por ter sido gerada no Windows.
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(html, encoding="utf-8", newline="\n")


def main():
    if not FONTE.exists():
        sys.exit(f"ERRO: nao achei {FONTE}")

    html = le(FONTE)
    antes = len(html)

    # 1. a secao inteira, do filete de abertura ao fechamento
    html = aplica(
        html, "remove <section id=\"preco\">",
        r'\n  <section id="preco".*?</section>\n', "",
        flags=re.DOTALL,
    )

    # 2. o link "Preco" do menu (os outros 4 continuam)
    html = aplica(
        html, "remove o link do menu",
        r'\n *<a href="#preco"[^>]*>[^<]*</a>', "",
    )

    # 3. o bloco de CSS .preco-*, do comentario da secao ate o proximo
    html = aplica(
        html, "remove o CSS .preco-*",
        r'\n  /\* ---- Secao de preco ----.*?(?=\n  /\* ---- )', "",
        flags=re.DOTALL,
    )

    # 4. metadados proprios da variante
    html = aplica(
        html, "og:url aponta para a versao2",
        r'(?<=<meta property="og:url" content=")[^"]*', URL,
    )
    html = aplica(
        html, "adiciona noindex",
        r'(?<=<meta name="viewport" content="width=device-width, initial-scale=1">)',
        '\n<meta name="robots" content="noindex, nofollow">',
    )

    # 5. os componentes <dc-import name="X"> viram fetch de ./X.dc.html
    #    relativo A PAGINA, entao cada um precisa de uma copia dentro de
    #    versao2/ — com os caminhos dele tambem descidos um nivel.
    importados = sorted(set(re.findall(r'<dc-import name="([^"]+)"', html)))
    if not importados:
        sys.exit("ERRO: nenhum <dc-import> encontrado — o index.html mudou de forma?")
    for nome in importados:
        origem = RAIZ / f"{nome}.dc.html"
        if not origem.exists():
            sys.exit(f"ERRO: <dc-import name=\"{nome}\"> nao tem arquivo {origem.name}")
        escreve(SAIDA / origem.name, desce_um_nivel(le(origem), origem.name))

    html = desce_um_nivel(html, "index.html")

    # rede de seguranca: nada de preco pode sobrar
    sobrou = re.findall(r'preco-|id="preco"|href="#preco"|R\$ ?3\.000', html)
    if sobrou:
        sys.exit(f"ERRO: sobrou referencia a preco no resultado: {sorted(set(sobrou))}")

    escreve(SAIDA / "index.html", html)

    print("\n".join(etapas))
    print(f"\nOK  versao2/index.html  ({antes:,} -> {len(html):,} bytes, -{antes - len(html):,})")
    for nome in importados:
        print(f"    versao2/{nome}.dc.html")
    print(f"    {URL}")


if __name__ == "__main__":
    main()
