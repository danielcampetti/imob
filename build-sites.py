#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gera as duas versoes publicadas do site a partir do ImobiAtende.dc.html.

    python build-sites.py

    versaofinal/   o site completo, com a secao de preco
    versao2/       o mesmo site sem a secao de preco

A raiz nao publica nada de proposito: sem index.html o GitHub Pages
devolve 404 em /imob/, entao so entra quem recebeu o link de uma das
pastas. As duas saem com noindex — a raiz caindo em 404 tira do indice
o endereco antigo, e o noindex impede os novos de entrarem no lugar.

O ImobiAtende.dc.html e a unica fonte: edite o site no canvas como
sempre e rode este script depois para as duas versoes acompanharem.

Cada etapa confere quantas substituicoes fez e aborta se o arquivo do
canvas mudou de forma. Um erro aqui e melhor que uma versao2 publicada
ainda mostrando o preco.
"""
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
FONTE = RAIZ / "ImobiAtende.dc.html"
BASE = "https://danielcampetti.github.io/imob"

# (pasta, tira a secao de preco?)
VARIANTES = [
    ("versaofinal", False),
    ("versao2", True),
]

# Cada versao mora um nivel abaixo da raiz, entao todo caminho relativo
# ganha "../". Casa por aspa (e nao por src=/href=) porque o mockup do
# chat guarda caminho em string de JS: image: './assets/imovel-cozinha.jpg'.
# Placeholders como "{{ m.image }}" e URLs https:// nao casam com nenhum.
CAMINHOS = [
    (r'(?<=["\'])\./', "../"),
    (r'(?<=["\'])_ds/', "../_ds/"),
    (r'(?<=["\'])assets/', "../assets/"),
]

# Depois da reescrita nao pode sobrar nenhum caminho local sem "../":
# na subpasta ele apontaria para <pasta>/... e daria 404.
ESCAPOU = r'''["'](?:\./)?(assets/[^"']*|_ds/[^"']*|[A-Za-z0-9_-]+\.js)["']'''


def le(caminho):
    # newline padrao: traduz CRLF para \n na leitura. O core.autocrlf=true
    # do git entrega os arquivos em CRLF depois de cada checkout, e sem
    # normalizar os padroes abaixo (que casam \n) nao encontrariam nada.
    return caminho.read_text(encoding="utf-8")


def escreve(destino, html):
    # newline="\n" para gravar LF em qualquer plataforma: e assim que o
    # repositorio guarda os HTMLs, entao as versoes nao aparecem inteiras
    # como alteradas so por terem sido geradas no Windows.
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(html, encoding="utf-8", newline="\n")


def aplica(html, etapas, descricao, padrao, troca, esperado=1, flags=0):
    """Substitui e confere a contagem. Aborta se nao bater com o esperado."""
    novo, n = re.subn(padrao, troca, html, flags=flags)
    if n != esperado:
        sys.exit(
            f"ERRO: '{descricao}' casou {n}x, esperava {esperado}x.\n"
            f"O {FONTE.name} mudou de forma — ajuste o padrao em {Path(__file__).name}."
        )
    etapas.append(f"    {descricao} ({n}x)")
    return novo


def desce_um_nivel(html, etapas, rotulo):
    """Prefixa os caminhos relativos com ../ para valerem dentro da pasta."""
    total = 0
    for padrao, troca in CAMINHOS:
        html, n = re.subn(padrao, troca, html)
        total += n
    if total == 0:
        sys.exit(f"ERRO: nenhum caminho relativo ajustado em {rotulo} — padrao quebrou?")
    escapou = sorted(set(re.findall(ESCAPOU, html)))
    if escapou:
        sys.exit(f"ERRO: caminho local sem ../ em {rotulo} (daria 404): {escapou}")
    etapas.append(f"    {rotulo}: caminhos relativos -> ../ ({total}x)")
    return html


def tira_o_preco(html, etapas):
    """Remove a secao, o link do menu e o CSS que so ela usa."""
    html = aplica(
        html, etapas, 'remove <section id="preco">',
        r'\n  <section id="preco".*?</section>\n', "",
        flags=re.DOTALL,
    )
    html = aplica(
        html, etapas, "remove o link do menu",
        r'\n *<a href="#preco"[^>]*>[^<]*</a>', "",
    )
    html = aplica(
        html, etapas, "remove o CSS .preco-*",
        r'\n  /\* ---- Secao de preco ----.*?(?=\n  /\* ---- )', "",
        flags=re.DOTALL,
    )
    sobrou = re.findall(r'preco-|id="preco"|href="#preco"|R\$ ?3\.000', html)
    if sobrou:
        sys.exit(f"ERRO: sobrou referencia a preco no resultado: {sorted(set(sobrou))}")
    return html


def guarda_a_raiz():
    """A raiz precisa continuar sem index.html para /imob/ dar 404.

    Se o canvas recriar o arquivo, o site volta ao ar em /imob sem
    ninguem perceber. Copia identica a fonte e so sobra do canvas e sai;
    se o conteudo divergir pode ser edicao de verdade, e ai o script
    para em vez de apagar trabalho.
    """
    orfao = RAIZ / "index.html"
    if not orfao.exists():
        return None
    if le(orfao) != le(FONTE):
        sys.exit(
            f"ERRO: {orfao.name} reapareceu na raiz E difere do {FONTE.name}.\n"
            "Publicado assim, o site volta a atender em /imob/. Reconcilie os\n"
            "dois arquivos a mao antes de rodar de novo."
        )
    orfao.unlink()
    return f"  removido {orfao.name} da raiz (voltaria a servir o site em /imob/)"


def main():
    if not FONTE.exists():
        sys.exit(f"ERRO: nao achei {FONTE}")

    aviso = guarda_a_raiz()
    fonte = le(FONTE)

    for pasta, sem_preco in VARIANTES:
        etapas = []
        html = fonte

        if sem_preco:
            html = tira_o_preco(html, etapas)

        html = aplica(
            html, etapas, "og:url aponta para a pasta",
            r'(?<=<meta property="og:url" content=")[^"]*', f"{BASE}/{pasta}/",
        )
        html = aplica(
            html, etapas, "adiciona noindex",
            r'(?<=<meta name="viewport" content="width=device-width, initial-scale=1">)',
            '\n<meta name="robots" content="noindex, nofollow">',
        )

        # Os componentes <dc-import name="X"> viram fetch de ./X.dc.html
        # relativo A PAGINA, entao cada um precisa de uma copia dentro da
        # pasta — com os caminhos dele tambem descidos um nivel.
        importados = sorted(set(re.findall(r'<dc-import name="([^"]+)"', html)))
        if not importados:
            sys.exit(f"ERRO: nenhum <dc-import> encontrado — o {FONTE.name} mudou de forma?")
        for nome in importados:
            origem = RAIZ / f"{nome}.dc.html"
            if not origem.exists():
                sys.exit(f'ERRO: <dc-import name="{nome}"> nao tem arquivo {origem.name}')
            escreve(RAIZ / pasta / origem.name,
                    desce_um_nivel(le(origem), etapas, origem.name))

        html = desce_um_nivel(html, etapas, "pagina")
        escreve(RAIZ / pasta / "index.html", html)

        print(f"  {pasta}/  ({len(html):,} bytes)  {BASE}/{pasta}/")
        print("\n".join(etapas))

    if aviso:
        print(aviso)
    print(f"\n  raiz sem index.html: {BASE}/ devolve 404")


if __name__ == "__main__":
    main()
