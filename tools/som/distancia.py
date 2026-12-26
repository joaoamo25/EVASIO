# Dá para distinguir? Cada gravação de referência contra os oito motores tocados no mesmo giro, e os motores entre si.
#   timbre: diferença média (dB) em 34 faixas de 80 Hz a 3,6 kHz.  ordens: idem em 48 quartos de ordem do virabrequim.
#   python3 tools/som/distancia.py        só a síntese (a gravação não entra).   --trechos: com a camada gravada
import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from afina import *
CARROS=IDS[:8];ex=dict(trechos=True) if '--trechos' in sys.argv else None
FORA=[('central','754776','fora',1,[(1.2,70),(2.6,88),(3.7,108)],6),('sedan_rali','273334','fora',1,[(10.15,125),(10.6,85),(11.2,52)],4)] # não usadas na afinação
def tim(x,sr):
    d=faixas(x,sr);k=(F0>78)&(F0<3700);v=np.convolve(np.pad(d,1,mode='edge'),[.25,.5,.25],'valid')[k];v=np.maximum(v,v.max()-42);return v-v.mean()
def ord4(x,sr,t,giro):
    y,_=dobra(np.concatenate([x,np.zeros(sr//4)]),sr,t-t[0],giro/60);m=max(12,min(64,len(y)//512))
    o,P=espectro_ordem(y,512,ciclos=m);v=np.array([10*np.log10((10**(P[abs(o-k/4)<=.13]/10)).sum()) for k in range(2,49)])
    v=np.maximum(v,v.max()-32);return v-v.mean()
def dist(a,b):return np.sqrt(((a[0]-b[0])**2).mean()),np.sqrt(((a[1]-b[1])**2).mean())
def mede(R,carga,titulo):
    print('\n'+titulo);print(' '*24+' '.join(f'{c[:9]:>10s}' for c in CARROS));bom=0
    for r in R:
        W=toca([(c,r['t'],r['giro'],carga) for c in CARROS],ex);g=(tim(r['x'],22050),ord4(r['x'],22050,r['t'],r['giro']))
        D=np.array([sum(dist(g,(tim(w,48000),ord4(w,48000,r['t'],r['giro']))))/2 for w in W]);k=D.argmin();ok=CARROS[k]==r['id'];bom+=ok
        print(f"{r['id']:11s}{r['arq']} {'ok ' if ok else 'NAO'}  "+' '.join(f'{d:9.1f}'+('*' if i==k else ' ') for i,d in enumerate(D)),flush=True)
    print(f'{bom} de {len(R)} gravações mais perto do próprio motor')
if '--entre' not in sys.argv:
    R=refs(CARROS)
    mede([r for r in R if r['modo']=='carga'],1,'Pé embaixo: linha = gravação, coluna = motor do jogo no mesmo giro (menor = mais parecido)')
    mede([r for r in R if r['modo']=='solta'],0,'Pé fora')
    import afina
    afina.REFS=FORA
    F=refs(CARROS)
    mede([r for r in F if r['id']=='central'],.7,'Gravação que não entrou na afinação, pé embaixo');mede([r for r in F if r['id']!='central'],0,'Gravação que não entrou na afinação, pé fora')
for rpm in [int(v) for v in os.environ.get("GIROS","3000 5000 6300").split()]:
    t=np.linspace(0,2.5,250);g=np.linspace(rpm*.96,rpm*1.04,250);W=toca([(c,t,g,1) for c in CARROS]+[(c,t,g[::-1],1) for c in CARROS],ex)
    V=[(tim(w,48000),ord4(w,48000,t,g if i<8 else g[::-1])) for i,w in enumerate(W)]
    M=np.array([[sum(dist(V[i],V[8+j]))/2 for j in range(8)] for i in range(8)])
    print(f'\nEntre si, {rpm} rpm, pé embaixo (diagonal = o mesmo motor tocado duas vezes)');print(' '*12+' '.join(f'{c[:9]:>9s}' for c in CARROS))
    for i,c in enumerate(CARROS): print(f'{c:12s}'+' '.join(f'{v:9.1f}' for v in M[i]))
    fora=M[~np.eye(8,dtype=bool)];print(f'mesmo motor até {np.diag(M).max():.1f} dB; motores diferentes de {fora.min():.1f} a {fora.max():.1f} dB')
