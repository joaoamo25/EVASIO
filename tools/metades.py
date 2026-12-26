"""Faz a metade de cada textura de public/surface em public/surface/p: é com elas que o jogo abre.
Reduz canal por canal, com a média de 2x2 (a mesma conta do mipmap), porque vários atlas guardam dado no alfa.
Textura nova: ponha o .webp em public/surface e rode python3 tools/metades.py. Sem a metade o jogo usa a inteira."""
import os, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
D = Path(__file__).resolve().parents[1]/'public/surface'; P = D/'p'; P.mkdir(exist_ok=True)
O = Path(os.environ.get('EVASIO', './temp'))/'public/surface'
def meia(f):
    d = P/f.name
    if d.exists() and d.stat().st_mtime >= f.stat().st_mtime and '--tudo' not in sys.argv: return f.name, f.stat().st_size, d.stat().st_size
    src = next((q for q in (O/(f.stem+'.png'), O/f.name) if q.exists()), f)   # do original, pra não perder duas vezes
    a = Image.open(src); a.load(); w, h = a.size
    if Image.open(f).size != (w, h): a = Image.open(f); a.load(); w, h = a.size
    b = Image.merge(a.mode, [c.resize((w//2, h//2), Image.BOX) for c in a.split()])
    b.save(d, quality=82, method=6, exact=True, alpha_quality=82)
    return f.name, f.stat().st_size, d.stat().st_size
fs = sorted(D.glob('*.webp'))
with ThreadPoolExecutor(4) as p: r = list(p.map(meia, fs))
for d in P.glob('*.webp'):
    if not (D/d.name).exists(): d.unlink()
for n, a, b in r: print(f'{n:16s} {a/1e6:5.2f} {b/1e6:5.2f}')
print(f'total {sum(x[1] for x in r)/1e6:.2f} MB inteiras, {sum(x[2] for x in r)/1e6:.2f} MB metades')
