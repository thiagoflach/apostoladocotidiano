#!/usr/bin/env python3
"""Gera as páginas de endereço limpo (ex.: /oculos) a partir do index.html.

O GitHub Pages serve /oculos a partir de oculos.html, sem # no endereço.
Cada página é uma cópia do index.html com título e descrição próprios
(para a prévia do link no WhatsApp); o script do site abre a iniciativa
certa pelo endereço. Rode sempre que mudar o index.html:

    python3 tools/gerar-paginas.py
"""
import html, re, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'index.html').read_text(encoding='utf-8')
SITE = 'https://apostoladocotidiano.com.br'

# descrição curta de cada iniciativa (mesmo texto do cartão, no array T)
hooks = dict(re.findall(r"\{id:'([a-z]+)',t:'[^']*',h:'([^']*)'", src))
hooks.setdefault('contato', 'Conhece outra iniciativa que precisa de ajuda? Indique aqui ou escreva para a equipe.')

def page(title, desc, url, base=False, img=None):
    out = src
    if img:
        out = re.sub(r'(<meta property="og:image" content=")[^"]*', lambda m: m.group(1) + f'{SITE}/img/{img}', out, count=1)
    t = html.escape(title, quote=True); d = html.escape(desc, quote=True)
    out = out.replace('<title>Apostolado Cotidiano</title>', f'<title>{t}</title>', 1)
    out = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + d, out, count=1)
    out = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + t, out, count=1)
    out = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m.group(1) + d, out, count=1)
    extra = f'<meta property="og:url" content="{url}">\n<link rel="canonical" href="{url}">\n'
    if base:
        extra = '<base href="/">\n' + extra
    return out.replace('<meta charset="utf-8">\n', '<meta charset="utf-8">\n' + extra, 1)

IMGS = {'oculos': 'oculos.jpg', 'cestas': 'casa-vovo.jpg', 'livros': 'pe-danton-livros.jpg'}
ids = re.findall(r'<section class="sheet" id="v-([a-z]+)"', src)
for i in ids:
    h1 = re.search(rf'<h1 id="t-{i}">([^<]*)</h1>', src).group(1)
    (root / f'{i}.html').write_text(page(f'{html.unescape(h1)} | Apostolado Cotidiano', hooks.get(i, ''), f'{SITE}/{i}', img=IMGS.get(i)), encoding='utf-8')
# endereço desconhecido (ex.: link de campanha que já saiu): mostra a página inicial
d = re.search(r'<meta name="description" content="([^"]*)"', src).group(1)
(root / '404.html').write_text(page('Apostolado Cotidiano', html.unescape(d), SITE + '/', base=True), encoding='utf-8')
print('geradas:', ', '.join(f'{i}.html' for i in ids), '+ 404.html')
