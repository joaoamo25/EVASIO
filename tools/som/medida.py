# Medida de som de motor: acha o giro numa gravação, desdobra por ciclo e tira o timbre. Precisa de numpy, scipy, pillow, ffmpeg.
import numpy as np, subprocess, os
from scipy import signal
# Pasta com as gravações de referência baixadas (não vão no repositório): <número>.mp3. A lista está em docs/SOM.md.
R=os.environ.get('SOM_REF','temp/som-ref').rstrip('/')+'/'
def ler(i,sr=22050,ch=1,ini=None,dur=None):
    a=['ffmpeg','-v','error']+(['-ss',str(ini)] if ini is not None else [])+(['-t',str(dur)] if dur else [])+['-i',i if '/' in i else R+i+'.mp3','-ac',str(ch),'-ar',str(sr),'-f','f32le','-']
    x=np.frombuffer(subprocess.run(a,capture_output=True).stdout,np.float32)
    return x.reshape(-1,ch).T if ch>1 else x
def espectro(x,sr,nfft=2048,hop=512):
    f,t,Z=signal.stft(x,sr,nperseg=nfft,noverlap=nfft-hop,window='hann',boundary=None,padded=False)
    return f,t,20*np.log10(np.abs(Z)+1e-7)
def imagem(x,sr,out,fmax=2000,w=1500,h=420,nfft=4096,faixa=70):
    from PIL import Image,ImageDraw
    hop=max(1,len(x)//w)
    f,t,S=espectro(x,sr,nfft,hop)
    k=f<=fmax;S=S[k]
    m=np.percentile(S,99.7);A=np.clip((S-m+faixa)/faixa,0,1)
    im=Image.fromarray((A[::-1]*255).astype('uint8')).resize((w,h))
    d=ImageDraw.Draw(im)
    T=len(x)/sr
    for s in range(0,int(T)+1,max(1,int(T/20))): d.text((int(s/T*w),2),str(s),fill=255)
    for q in range(0,int(fmax),max(100,int(fmax/8)//100*100)): d.text((2,h-12-int(q/fmax*h)),str(q),fill=255)
    im.save(out)
from scipy.ndimage import map_coordinates
def _trilha(x,sr,t,f0,cand,harm,win,lam):
    n=int(win*sr);nf=1<<int(np.ceil(np.log2(n*6)));w=np.hanning(n)
    I=(t*sr).astype(int)[:,None]+np.arange(n)[None,:]-n//2
    X=np.pad(x,(n,n));Z=np.log(np.abs(np.fft.rfft(X[np.clip(I+n,0,len(X)-1)]*w,nf,axis=1))+1e-5)
    med=np.median(Z,axis=1,keepdims=True)
    Z=np.maximum(Z-med,0)
    E=np.zeros((len(t),len(cand)))
    for h,p in harm:
        fr=f0[:,None]*(1+cand[None,:])*h*nf/sr
        ok=fr<Z.shape[1]-2
        E+=p*np.where(ok,map_coordinates(Z,[np.repeat(np.arange(len(t))[:,None],len(cand),1),np.minimum(fr,Z.shape[1]-2)],order=1),0)
    df=lam*np.abs(cand[:,None]-cand[None,:])
    D=E[0].copy();B=np.zeros(E.shape,int)
    for i in range(1,len(t)):
        c=D[None,:]-df;B[i]=c.argmax(1);D=E[i]+c.max(1)
    j=D.argmax();P=np.zeros(len(t),int)
    for i in range(len(t)-1,-1,-1):P[i]=j;j=B[i][j]
    return f0*(1+cand[P])
def segue(x,sr,anc,harm=(1,2,3,4),larg=.1,win=.11,hop=.005):
    harm=[(h if isinstance(h,tuple) else (h,1)) for h in harm]
    at,af=np.array(anc,float).T
    if sr>9000:
        q=int(sr//7000);x=signal.decimate(x,q,ftype='fir');sr=sr/q
    t=np.arange(at[0],at[-1],hop);f=np.exp(np.interp(t,at,np.log(af)))
    f=_trilha(x,sr,t,f,np.linspace(-larg,larg,81),harm,win,140)
    f=signal.savgol_filter(f,13,2)
    # segunda passada no dominio da fase: janela maior, sem borrar subida
    for L,W in ((.03,14),(.012,22)):
        fr=f.mean();ph=np.concatenate([[0],np.cumsum((f[1:]+f[:-1])/2*np.diff(t))])
        y=np.interp(np.interp(np.arange(0,ph[-1],1/ (sr/fr)),ph,t)*sr,np.arange(len(x)),x)
        tu=ph/fr
        r=_trilha(y,sr,tu,np.full(len(t),fr),np.linspace(-L,L,41),harm,W/fr,500)/fr
        f=signal.savgol_filter(f*r,13,2)
    return t,f
def dobra(x,sr,t,f,npc=512):
    ph=np.concatenate([[0],np.cumsum((f[1:]+f[:-1])/2*np.diff(t))])
    tt=np.interp(np.arange(int(ph[-1]*npc))/npc,ph,t)
    return map_coordinates(x,[tt*sr],order=3),tt
def espectro_ordem(y,npc,ciclos=64):
    n=min(len(y),int(npc*ciclos)); 
    f,P=signal.welch(y,npc,nperseg=n,noverlap=n//2,window='hann',scaling='spectrum')
    return f,10*np.log10(P+1e-14)
def picos_ordem(f,P,maxo=5,n=26,prom=6):
    k=f<maxo; p,_=signal.find_peaks(P[k],prominence=prom)
    p=p[np.argsort(-P[p])][:n];p.sort()
    return [(round(float(f[i]),3),int(P[i]-P[k].max())) for i in p]
# (carro, arquivo, modo, linha/ignicao, ancoras da linha, n ignicoes por ciclo de 720)
REFS=[
 ('s','772802','carga',1,[(28.1,38),(29,55),(29.8,80)],6),
 ('s','772802','carga',1,[(31.2,78),(34,102),(34.5,107),(35.1,133)],6),
 ('s','772802','carga',1,[(37.2,45),(38.2,75),(38.8,110),(39.3,155)],6),
 ('s','55727','carga',1,[(2,85),(4,115),(7,165)],6),
 ('s','772802','solta',1,[(35.3,125),(35.8,95),(36.5,45)],6),
 ('s','772802','lenta',1,[(3.5,35.5),(8,35.5)],6),
 ('shibuya','814880','carga',1,[(72.6,105),(73.5,170),(74.75,258)],6), # rotativo: 6 faces em 3 voltas
 ('shibuya','814880','solta',1,[(71.4,165),(72,150),(72.5,110)],6),
 ('touge','71740','carga',1,[(2.35,190),(2.7,215),(3.3,300)],6),
 ('perua','814880','carga',2.5/4,[(54.6,150),(55.4,165),(56,170)],8),
 ('perua','505321','carga',2.5/4,[(3.0,130),(3.25,222)],8),
 ('rali80','336787','carga',1,[(1.2,120),(3.3,125),(4.6,175),(5.3,240)],4),
 ('rali80','336787','carga',1,[(10.8,175),(12,215),(13.3,255),(14.8,280)],4),
 ('rali80','814880','carga',1,[(40,140),(41.2,175)],4),
 ('cunha','623436','carga',1,[(12.6,55),(13,75),(14.6,145),(14.95,163)],6),
 ('cunha','623436','carga',1,[(35.9,85),(37.2,115),(38.1,165)],6),
 ('cunha','623436','solta',1,[(38.3,160),(38.7,120),(39.3,90)],6),
 ('cunha','623436','solta',1,[(44.2,110),(47,75),(49,62)],6),
 ('central','754775','carga',1,[(7.4,168),(9,211),(11.2,256)],6),
 ('central','754775','carga',1,[(12,184),(15.5,215)],6),
 ('central','754775','solta',1,[(59.5,100),(65,86.8),(72,72)],6),
 ('sedan_rali','369797','carga',1,[(14.6,40),(15.2,75),(15.35,85)],4),
 ('sedan_rali','273334','solta',1,[(25.2,155),(26,110),(27,60)],4),
 ('sedan_rali','273334','lenta',1,[(1,24.3),(6,24.3)],4),
 ('viatura','332636','carga',1,[(31,295),(33.5,320),(36.8,350)],8),
]
def prepara(r,sr=22050):
    car,i,modo,mult,anc,n=r
    t0=max(0,anc[0][0]-1);x=ler(i,sr=sr,ini=t0,dur=anc[-1][0]-t0+1)
    a=[(t-t0,f/ mult) for t,f in anc]
    if mult!=1:
        t,f=segue(x,sr,[(t-t0,f) for t,f in anc],harm=[(1,1),(.6,.7),(1.4,.5),(1.6,.7)]);f=f/mult
    else: t,f=segue(x,sr,a,harm=[(.5,.4)]*(modo!='lenta')+[1,2,3,(1.5,.4)])
    return x,t,f

F0=40*2**(np.arange(49)/6)
def faixas(x,sr,ini=0,fim=None):
    """densidade média de energia, em dB, em 49 faixas de 1/6 de oitava a partir de 40 Hz"""
    x=x[int(ini*sr):None if fim is None else int(fim*sr)]
    f,P=signal.welch(x,sr,nperseg=min(8192,len(x)),window='hann')
    out=[]
    for c in F0:
        a,b=c*2**(-1/12),c*2**(1/12);k=(f>=a)&(f<b)
        out.append(P[k].mean() if k.sum()>1 else np.interp(c,f,P))
    d=10*np.log10(np.array(out)+1e-14)
    return d-nivel(d)
def nivel(d):
    """volume percebido aproximado: energia por faixa com peso A"""
    f=F0;A=20*np.log10(12194**2*f**4/((f*f+20.6**2)*np.sqrt((f*f+107.7**2)*(f*f+737.9**2))*(f*f+12194**2)))+2
    return 10*np.log10((10**((d+A)/10)*f).sum())
def ordens(x,sr,t,f,n,voltas=3):
    """nível de cada meia ordem, em dB, relativo à maior, até 3 vezes a ignição"""
    y,_=dobra(x,sr,t,f);m=min(96,len(y)//512)
    o,P=espectro_ordem(y,512,ciclos=m)
    v=np.array([P[abs(o-k/n)<=.6/m].max() if (abs(o-k/n)<=.6/m).any() else -120 for k in range(1,voltas*n+1)])
    return v-v.max()
