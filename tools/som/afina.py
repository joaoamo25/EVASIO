# Acerta o timbre de cada motor pela gravação de referência: toca a síntese no mesmo giro e na mesma carga da gravação,
# compara as 49 faixas e corrige a curva. Grava src/motores-timbre.js.   SOM_REF=pasta python3 tools/som/afina.py [voltas] [ids]
import json,os,re,subprocess,sys,tempfile
sys.path.insert(0,os.path.dirname(__file__))
from medida import *
AQUI=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));ARQ=AQUI+'/src/motores-timbre.js'
IDS=['s','shibuya','touge','perua','rali80','cunha','central','sedan_rali','viatura']
TMP=tempfile.mkdtemp()
PESO={('s','55727'):.6,('perua','505321'):1.2,('rali80','814880'):.7,('sedan_rali','369797'):1.4}
def refs(so):
    out=[]
    for r in REFS:
        if r[0] not in so or r[2]=='lenta': continue
        x,t,f=prepara(r);n=r[5];out.append(dict(id=r[0],arq=r[1],modo=r[2],n=n,t=t,f=f,x=x[int(t[0]*22050):int(t[-1]*22050)],giro=f*(30 if r[0]=='shibuya' else 120/n),peso=PESO.get((r[0],r[1]),1)))
    return out
def le():
    if not os.path.exists(ARQ): return {}
    s=open(ARQ).read();return json.loads(s[s.index('{'):])
def grava(T):
    linhas=[f' "{i}":{{"cheia":{json.dumps(T[i]["cheia"],separators=(",",":"))},\n  "solta":{json.dumps(T[i]["solta"],separators=(",",":"))},"nivel":{T[i].get("nivel",1)},"lenta":{T[i].get("lenta",1)}}}' for i in IDS if i in T]
    open(ARQ,'w').write('// Gerado por tools/som/afina.py. Timbre em dB, 6 pontos por oitava a partir de 40 Hz. Não edite à mão.\nexport const TIMBRE={\n'+',\n'.join(linhas)+'\n}\n')
def toca(lista,extra=None):
    """lista de (id, t, giro, carga) -> ondas mono a 48 kHz"""
    J=[]
    for k,(i,t,g,c) in enumerate(lista):
        t=np.asarray(t)-t[0];s=slice(None,None,4)
        J.append(dict(motor=i,t=[0]+(t[s]+.5).round(4).tolist(),giro=[float(g[0])]+np.asarray(g)[s].round(1).tolist(),carga=c if np.isscalar(c) else [float(c[0])]+np.asarray(c)[s].round(3).tolist(),saida=f'{TMP}/{k}.f32',**(extra[k] if isinstance(extra,list) else extra or {})))
    json.dump(J,open(TMP+'/j.json','w'));subprocess.run(['node',AQUI+'/tools/som/toca.mjs',TMP+'/j.json'],check=True)
    return [np.fromfile(j['saida'],np.float32)[int(.5*48000):] for j in J]
def liso(d):return np.convolve(np.pad(d,1,mode='edge'),[.2,.6,.2],'valid')
def medio(L):
    p=sum(w for _,w in L);return sum(d*w for d,w in L)/p
def sonoro(x,sr=48000):
    """volume percebido, LUFS (ITU-R BS.1770, sem porta)"""
    y=signal.lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x)
    y=signal.lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],y)
    return -.691+10*np.log10((y*y).mean()+1e-12)
MARCHA_LENTA=dict(s=900,shibuya=900,touge=750,perua=700,rali80=850,cunha=900,central=800,sedan_rali=750,viatura=650)
CORTE=dict(s=7500,shibuya=8000,touge=6700,perua=6700,rali80=6600,cunha=7800,central=8000,sedan_rali=7200,viatura=6100)
def prova(i,corte):
    """acelerada cheia de 40% a 97% do corte, a mesma para todos"""
    t=np.linspace(0,3,300);return (i,t,corte*(.4+.57*t/3),1)
def iguala(T,ids):
    alvo=sonoro(toca([prova(0,7850)])[0]) # o motor do jogo original é a régua do volume
    for v in range(5):
        W=[sonoro(w) for w in toca([prova(i,CORTE[i]) for i in ids],dict(trechos=True))]
        for i,l in zip(ids,W): T[i]['nivel']=round(float(np.clip(T[i].get('nivel',1)*10**((alvo-l)*1.15/20),.2,5)),3)
        grava(T)
    # marcha lenta: -28,5 LUFS para todos, para trocar de carro na garagem sem susto
    t=np.linspace(0,2.5,250)
    for v in range(4):
        W2=[sonoro(w) for w in toca([(i,t,np.full(250,MARCHA_LENTA[i]),0) for i in ids],dict(trechos=True))]
        for i,l in zip(ids,W2): T[i]['lenta']=round(float(np.clip(T[i].get('lenta',1)*10**((-28.5-l)/20),.5,3)),3)
        grava(T)
    print('marcha lenta',' '.join(f'{i} {l:.1f}' for i,l in zip(ids,W2)))
    print('volume alvo',round(alvo,1),'LUFS |',' '.join(f'{i} {l:.1f} (nivel {T[i]["nivel"]})' for i,l in zip(ids,W)))
if __name__=='__main__' and '--volume' in sys.argv: iguala(le(),IDS)
elif __name__=='__main__':
    voltas=int(sys.argv[1]) if len(sys.argv)>1 else 6;so=sys.argv[2].split(',') if len(sys.argv)>2 else IDS
    T={k:v for k,v in le().items() if k not in so or '--continua' in sys.argv};R=refs(so)
    alvo={(r['id'],r['modo']):0 for r in R}
    for k in alvo: alvo[k]=medio([(faixas(r['x'],22050),r['peso']) for r in R if (r['id'],r['modo'])==k])
    if ('touge','carga') in alvo: # nessa gravação o pneu canta acima de 1,2 kHz: dali para cima vale a queda do outro V6
        c=alvo['touge','carga'];v6=medio([(faixas(r['x'],22050),1) for r in refs(['central']) if r['modo']=='carga']);k=np.argmax(F0>1150);c[k:]=v6[k:]-v6[k]+c[k-3:k].mean();c-=nivel(c)
    # gravação abafada não manda no agudo: abaixo deste piso é o microfone, não o motor
    for k in alvo: alvo[k]=np.maximum(alvo[k],np.interp(np.log(F0),np.log([40,1200,3000,10000]),[-99,-58,-62,-74]))
    for i in so:
        c=alvo.get((i,'carga'));s=alvo.get((i,'solta'))
        if i not in T:
            c0=np.clip(liso(c-c.max()),-44,0);s0=np.clip(liso(s-s.max()),-44,0) if s is not None else c0-np.linspace(0,9,49)
            T[i]=dict(cheia=c0.round(1).tolist(),solta=s0.round(1).tolist())
    # sem gravação de pé fora, a curva solta segue a cheia com menos agudo
    grava(T)
    melhor={}
    for v in range(voltas+1):
        W=toca([(r['id'],r['t'],r['giro'],1 if r['modo']=='carga' else 0) for r in R])
        erro={}
        for k in alvo:
            m=medio([(faixas(w,48000),r['peso']) for w,r in zip(W,R) if (r['id'],r['modo'])==k])
            d=alvo[k]-m;ok=F0<3300;erro[k]=float(np.sqrt((d[ok]**2).mean()))
            nome='cheia' if k[1]=='carga' else 'solta'
            if k not in melhor or erro[k]<melhor[k][0]: melhor[k]=(erro[k],list(T[k[0]][nome]))
            if v<voltas:
                nome='cheia' if k[1]=='carga' else 'solta';c=np.array(T[k[0]][nome])
                c=c+.6*np.clip(liso(d),-9,9);c=np.clip(c-np.sort(c)[-3],-44,1);c[F0>7200]=np.minimum(c[F0>7200],c[F0<=7200][-1])
                T[k[0]][nome]=c.round(1).tolist()
                if (k[0],'solta') not in alvo: T[k[0]]['solta']=(c-np.linspace(0,9,49)).round(1).tolist()
        print(v,' '.join(f'{a}/{b[0]} {e:.1f}' for (a,b),e in erro.items()),flush=True)
        if v<voltas: grava(T)
    for (i,modo),(e,c) in melhor.items():
        T[i]['cheia' if modo=='carga' else 'solta']=c
        if (i,'solta') not in alvo: T[i]['solta']=(np.array(c)-np.linspace(0,9,49)).round(1).tolist()
    print('fica',' '.join(f'{a}/{b[0]} {e:.1f}' for (a,b),(e,_) in melhor.items()))
    grava(T);iguala(T,so) # com os trechos gravados que houver em public/som. Rodou corta.py depois? Repita com --volume
