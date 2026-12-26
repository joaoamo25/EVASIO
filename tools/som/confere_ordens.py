# Lado a lado, em dB: cada meia ordem do motor na gravação (g) e na síntese (s), no mesmo giro. A maior vale zero.
import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from afina import *
R=refs(sys.argv[1].split(',') if len(sys.argv)>1 else IDS)
W=toca([(r['id'],r['t'],r['giro'],1 if r['modo']=='carga' else 0) for r in R])
for r,w in zip(R,W):
    n=r['n'];t=r['t']-r['t'][0]
    a=ordens(np.concatenate([r['x'],np.zeros(500)]),22050,t,r['f'],n,2);b=ordens(np.concatenate([w,np.zeros(2000)]),48000,t,r['f'],n,2)
    print(r['id'],r['arq'],r['modo'],'\n   g',' '.join(f'{v:4.0f}' for v in a),'\n   s',' '.join(f'{v:4.0f}' for v in b))
