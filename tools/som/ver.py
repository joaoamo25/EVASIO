import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from afina import *
so=sys.argv[1].split(',');R=refs(so)
W=toca([(r['id'],r['t'],r['giro'],1 if r['modo']=='carga' else 0) for r in R])
print('Hz      ',' '.join(f'{int(f):4d}' for f in F0[::2]))
for r,w in zip(R,W):
    print(r['id'],r['arq'],r['modo'],int(r['giro'].min()),int(r['giro'].max()))
    print('  grav  ',' '.join(f'{v:4.0f}' for v in faixas(r['x'],22050)[::2]));print('  sint  ',' '.join(f'{v:4.0f}' for v in faixas(w,48000)[::2]))
