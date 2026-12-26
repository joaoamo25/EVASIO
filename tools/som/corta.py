# Corta os trechos limpos das gravações livres em ciclos do motor e grava public/som/<carro>.bin (ver src/trechos.js).
#   python3 tools/som/corta.py [ids]
import json,os,struct,sys
sys.path.insert(0,os.path.dirname(__file__))
from afina import *
SR=22050
# (arquivo, modo, linha/ignição, âncoras). modo 0 pé embaixo, 1 pé fora ou marcha lenta. Ignições por ciclo na segunda coluna.
CORTES={
 's':(6,[('772802',0,1,[(28.1,38),(29,55),(29.8,80)]),('772802',0,1,[(31.2,78),(34,102),(34.5,107),(35.1,133)]),('772802',0,1,[(37.2,45),(38.2,75),(38.8,110),(39.3,155)]),
      ('772802',1,1,[(35.3,125),(35.8,95),(36.4,50)]),('772802',1,1,[(3.6,35.5),(7,35.5)])]),
 'shibuya':(4,[('814880',0,1,[(72.6,105),(73.5,170),(74.28,223)]),('814880',1,1,[(71.4,165),(72,150),(72.5,110)])]),
 'perua':(8,[('814880',0,2.5/4,[(54.6,150),(55.4,165),(56,170)])]),
 'rali80':(4,[('336787',0,1,[(3.4,127),(4.6,175),(5.32,242)])]),
 'cunha':(6,[('623436',0,1,[(12.6,55),(13,75),(14.6,145),(14.95,163)]),('623436',0,1,[(35.9,85),(37.2,115),(38.1,165)]),
      ('623436',1,1,[(38.3,160),(38.7,120),(39.3,90)]),('623436',1,1,[(44.2,110),(47,75),(49,62)])]),
 'central':(6,[('754775',0,1,[(7.4,168),(9,211),(11.2,256)]),('754775',0,1,[(1,62),(3,80),(6.4,120)]),('754775',1,1,[(60,99),(65,86.8)]),('754775',1,1,[(70,76),(74,67)])]),
 'sedan_rali':(4,[('369797',0,1,[(14.6,40),(15.2,75),(15.35,85)]),('273334',1,1,[(25.2,155),(26,110),(27,60)]),('273334',1,1,[(1,24.3),(5.5,24.3)])]),
}
CEDE=dict(s=.62,shibuya=.6,perua=.4,rali80=.55,cunha=.62,central=.62,sedan_rali=.55)
def ima(x):
    y=np.clip(np.round(x*32767),-32768,32767).astype(int);D=[min(32767,round(7*1.1**i)) for i in range(89)]
    J=[-1,-1,-1,-1,2,4,6,8];out=bytearray((len(y)+1)//2);v=k=0
    for i,a in enumerate(y):
        d=D[k];e=a-v;c=0
        if e<0:c=8;e=-e
        s=d>>3
        if e>=d:c|=4;e-=d;s+=d
        if e>=d>>1:c|=2;e-=d>>1;s+=d>>1
        if e>=d>>2:c|=1;s+=d>>2
        v=max(-32768,min(32767,v-s if c&8 else v+s));k=max(0,min(88,k+J[c&7]));out[i>>1]|=c<<(4 if i&1 else 0)
    return bytes(out)
def media(x,at,L,npc=256):
    """ciclo médio, para alinhar um trecho com o outro"""
    M=np.array([map_coordinates(x,[a+np.arange(npc)/npc*l],order=1) for a,l in zip(at,L)]);M/=np.sqrt((M**2).mean(1,keepdims=True))+1e-9
    m=M.mean(0);F=np.fft.rfft(m);F[0]=0;F[25:]=0;return np.fft.irfft(F,npc)
def corta(i,fase=0,cede=None,nivel=1):
    n,T=CORTES[i];sons=[];C=[];pos=0;molde=None
    for arq,modo,mult,anc in T:
        t0=max(0,anc[0][0]-1);x=ler(arq,sr=SR,ini=t0,dur=anc[-1][0]-t0+1).copy()
        x=signal.sosfiltfilt(signal.butter(3,32,'high',fs=SR,output='sos'),x)
        lenta=anc[0][1]==anc[-1][1]
        harm=[(1,1),(.6,.7),(1.4,.5),(1.6,.7)] if mult!=1 else [1,2,3]+([] if lenta else [(.5,.4),(1.5,.4)])
        t,f=segue(x,SR,[(t-t0,f) for t,f in anc],harm=harm);f=f/mult
        ph=np.concatenate([[0],np.cumsum((f[1:]+f[:-1])/2*np.diff(t))])/n
        m=np.interp(np.arange(.02,ph[-1],1),ph,t)*SR
        def tabela(m): return m[:-2],(m[2:]-m[:-2])/2
        at,L=tabela(m);c=media(x,at,L)
        if molde is None: molde=c
        else: # gira o ciclo até casar com o primeiro trecho
            r=np.fft.irfft(np.fft.rfft(molde)*np.conj(np.fft.rfft(c)));s=-r.argmax()/256
            m=np.interp(np.arange((.02+s)%1,ph[-1],1),ph,t)*SR;at,L=tabela(m)
        m=np.interp(np.arange(((m[0]/SR-0)*0+np.interp(m[0]/SR,t,ph)+fase)%1,ph[-1],1),ph,t)*SR;at,L=tabela(m)
        a,b=int(m[0])-8,int(m[-1])+8;a=max(0,a);y=x[a:b];pico=np.abs(y).max();y=y/pico*.92
        for p,l in zip(at-a,L):
            e=np.sqrt((y[int(p):int(p+2*l)]**2).mean());C.append((modo,120*SR/l,p+pos,l,1/e))
        sons.append(y);pos+=len(y)
    C.sort();modo=np.array([c[0] for c in C]);G=np.array([c[1] for c in C])
    partes=[[int(np.argmax(modo==k)),int(len(C)-1-np.argmax(modo[::-1]==k))] if (modo==k).any() else None for k in (0,1)]
    y=np.concatenate(sons)
    h=json.dumps(dict(amostras=len(y),ciclos=len(C),partes=partes,cede=CEDE[i] if cede is None else cede,nivel=nivel)).encode()
    h+=b' '*(-len(h)%4)
    d=struct.pack('<I',len(h))+h+b''.join(np.array([c[k] for c in C],np.float32).tobytes() for k in (2,3,4,1))+ima(y)
    os.makedirs(AQUI+'/public/som',exist_ok=True);open(f'{AQUI}/public/som/{i}.bin','wb').write(d)
    return len(d),[(int(G[a]),int(G[b])) if (a is not None) else None for a,b in [p or (None,None) for p in partes]],len(C)
if __name__=='__main__':
    for i in (sys.argv[1].split(',') if len(sys.argv)>1 else CORTES):
        tam,faixa,nc=corta(i)
        # nível: o gravado sozinho tem que soar tão alto quanto a síntese que ele cobre, na faixa em que foi gravado
        lo,hi=faixa[0];t=np.linspace(0,2.5,250);g=np.linspace(lo,min(hi,CORTE[i]),250)
        base=sonoro(toca([(i,t,g,1)])[0]);nivel=1
        for _ in range(4):
            corta(i,0,1,nivel);nivel*=10**((base-sonoro(toca([(i,t,g,1)],dict(trechos=True))[0]))/20)
        # fase: gira o gravado em relação à síntese até os dois se somarem em vez de se anularem
        notas=[]
        for fase in np.arange(0,1/CORTES[i][0]*2,1/(5*CORTES[i][0])):
            corta(i,fase,None,nivel);notas.append((sonoro(toca([(i,t,g,1)],dict(trechos=True))[0]),fase))
        v,fase=max(notas);corta(i,fase,None,nivel)
        print(f'{i}: {tam/1024:.0f} KB, {nc} ciclos, giro pé embaixo {faixa[0]}, pé fora {faixa[1]}, nível {nivel:.3f}, fase {fase:.3f}, soma {v-base:+.1f} dB (pior {min(notas)[0]-base:+.1f})',flush=True)
