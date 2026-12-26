# Faz a ilha em volta da estrada da ficha: relevo, cor, relevo fino e a malha de longe.  python3 tools/praia/ilha.py
import json,subprocess,ctypes,os,tempfile,struct
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree,Delaunay
from scipy.ndimage import gaussian_filter,zoom,map_coordinates
A=os.path.dirname(os.path.abspath(__file__));SAI=os.path.join(A,'../../public/mapas/praia');os.makedirs(SAI,exist_ok=True)
T=tempfile.mkdtemp();subprocess.check_call(['node',A+'/estrada.mjs',T+'/e.json'])
E=np.array(json.load(open(T+'/e.json')))
P=4.;X0,Z0,W,H=-2560.,-7400.,1040,2160          # metros por ponto, canto e tamanho. mundo.js usa os mesmos números
x=X0+P*np.arange(W);z=Z0+P*np.arange(H);X,Z=np.meshgrid(x,z)
rng=np.random.default_rng(5)
def ruido(esc,sem,oit=4,cresta=False):
    r=np.zeros((H,W));a=1.;t=0
    g=np.random.default_rng(sem)
    for o in range(oit):
        e=esc/2**o/P;hh,ww=int(H/e)+5,int(W/e)+5
        n=g.random((hh,ww));oy,ox=g.random(2)
        q=map_coordinates(n,[np.arange(H)[:,None]/e+1+oy+0*X,np.arange(W)[None,:]/e+1+ox+0*X],order=3,mode='wrap')
        if cresta:q=1-np.abs(q*2-1)
        r+=a*q;t+=a;a*=.5
    return r/t
sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
mix=lambda a,b,t:a+(b-a)*t
# estrada mais perto de cada ponto
tr=cKDTree(E[:,[1,3]]);D,I=tr.query(np.stack([X,Z],-1).reshape(-1,2),workers=-1);I=I.reshape(H,W)
e=E[I];dx,dz=X-e[...,1],Z-e[...,3];L=np.cos(e[...,4])*dx+np.sin(e[...,4])*dz
d=e[...,0]+np.sin(e[...,4])*dx-np.cos(e[...,4])*dz;yr=e[...,2]
B=np.maximum(0,D.reshape(H,W)-e[...,5]);mar=L<0
# largura da praia em cada metro
ks=np.array([[-1200,58],[0,56],[500,62],[1000,54],[1500,60],[1750,50],[1950,66],[2200,74],[2440,52],[2700,44],[2900,52],[3100,40],[3350,62],[3600,46],[3850,74],[4100,60],[4400,86],[4650,84],[4860,70],[4960,120],[5040,175],[5120,170],[5210,105],[5320,70],[5700,64],[6200,72],[7000,60],[8200,64]])
n1=ruido(90,1);n2=ruido(26,2);n3=ruido(420,3)
C=np.interp(d,ks[:,0],ks[:,1])+(n1-.5)*16
alta=sm(9,17,yr)                                  # 1 onde a estrada está no alto: costão em vez de areia
areia=yr-.2-(yr-.2)*sm(9,1,1-0)*0
q=np.clip((B-8)/(C-8),0,1)
praia=(yr-.3)*(1-q)**1.15+ (n2-.5)*.5*sm(0,.2,q)*sm(1.02,.75,q)
r=np.clip((B-5)/(C-9),0,1);rug=ruido(34,4,5,True)
ponta=np.exp(-((d-5075)/95)**2);costao=yr*(1-sm(mix(.02,.62,ponta),mix(.80,.97,ponta),r)**.8)+(rug-.55)*16*sm(mix(.03,.55,ponta),mix(.25,.75,ponta),r)*sm(1.1,.55,r)+2.2*sm(.55,.8,r)
fora=np.maximum(0,B-C);fundo=-np.minimum(30,fora*mix(.026,.16,alta))
esq=mix(praia,costao,alta)*(fora<=0)+np.where(fora>0,fundo+alta*(rug-.62)*9*np.exp(-fora/26),0)
# terra firme
plano=yr+np.minimum(18,np.maximum(0,B-60)*.012)+(n3-.5)*10*sm(120,500,B)
plano=mix(plano,gaussian_filter(plano,34),sm(60,260,B))
cx,cz=-60.,-3420.;vx,vz=X-cx,Z-cz;th=np.arctan2(vz,vx);R=np.hypot(vx,vz*.93)*(1+.42*(ruido(800,8,3)-.5))
borda=415+150*np.exp(-((np.angle(np.exp(1j*(th-1.75))))/.62)**2)+38*np.sin(3*th+.6)+26*np.sin(5*th)   # crista mais alta do lado do mar
Rc=430.
def cone(R):
    t=np.clip((R-Rc)/720,0,1)
    fora=borda*(1-t)**1.75
    dentro=mix(120,borda,sm(.45,1.,R/Rc)**1.3)
    return np.where(R>Rc,fora,dentro)
vol=cone(R)
fl=th*21+1.6*np.sin(th*4)+2.4*(ruido(260,9,2)-.5)+R*.0012
sulco=np.abs(np.sin(fl*.5))**.7
vol-=(1-sulco)*np.clip(vol,0,210)*.62*sm(Rc-10,Rc+130,R)*sm(1140,760,R)
serra=ruido(1500,12,3,True)*.7+ruido(520,13,4,True)*.45
costas=np.maximum(0,sm(620,1700,X+260*(ruido(1100,14,2)-.5)))*(300+560*serra**1.7)
norte=sm(-4700,-6700,Z+500*(ruido(900,15,2)-.5))*sm(150,900,X-e[...,1])*(140+430*serra**1.6)
dirr=plano+np.maximum(vol,0)*sm(26,240,B)*1.0+np.maximum(costas,norte)*sm(120,700,B)
# barranco cortado na encosta: sobe logo depois da vala
dirr+=alta*(sm(4,17,B)*(4.5+7*n1)+sm(16,60,B)*6)*sm(300,60,B)
h=np.where(mar,esq,dirr)
# erosão só no morro e na serra
lib=ctypes.CDLL((subprocess.check_call(['gcc','-O3','-shared','-fPIC','-o',T+'/g.so',A+'/gota.c','-lm']),T+'/g.so')[1])
peso=(np.where(mar,0,1)*sm(30,130,B)*sm(12,60,h-plano)).astype(np.float32)
hf=np.ascontiguousarray((h+(ruido(40,21,4)-.5)*9*peso)/P,np.float32);fl_=np.zeros_like(hf)
f=lambda a:a.ctypes.data_as(ctypes.c_void_p)
lib.erode.argtypes=[ctypes.c_void_p]*3+[ctypes.c_int]*3+[ctypes.c_float]*3+[ctypes.c_int]
for n,er in((900000,.35),(900000,.22)):
    lib.erode(f(hf),f(peso),f(fl_),W,H,n,er,4.,.12,70)
h0=h;h=np.clip(hf*P,h-45,h+10);h=mix(h,h0,.45*sm(500,900,X));h=np.where(mar,h,np.maximum(h,plano-4));h=mix(h,gaussian_filter(h,.8),.6)
flx=gaussian_filter(np.log1p(fl_),1.)
# relevo fino e luz
gz,gx=np.gradient(h,P);nn=np.stack([-gx,np.ones_like(h),-gz],-1);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
oc=np.clip(1-(gaussian_filter(h,7)-h)/16,.45,1.08)*np.clip(1-(gaussian_filter(h,2.5)-h)/7,.6,1.1)
az,el=np.radians(-112),np.radians(22);S=np.array([np.sin(az)*np.cos(el),np.sin(el),-np.cos(az)*np.cos(el)])
sol=np.ones_like(h);px,pz=S[0]/np.hypot(S[0],S[2]),S[2]/np.hypot(S[0],S[2]);tan=np.tan(el)
hs=gaussian_filter(h,1)
for k in list(range(3,40,3))+list(range(44,230,9)):
    q=map_coordinates(hs,[np.arange(H)[:,None]+pz*k+0*X,np.arange(W)[None,:]+px*k+0*X],order=1,mode='nearest')
    sol=np.minimum(sol,sm(5,-3,q-(hs+tan*k*P)))
sol=gaussian_filter(sol,.8)
# cor: gramado e mata embaixo, capim seco na ladeira, terra vermelha e pedra na crista
c=lambda *v:np.array(v)
g1,g2,g3=ruido(60,31),ruido(14,32,3),ruido(300,33,3)
slope=1-nn[...,1];m=lambda a,b,t:a+(b-a)*t[...,None]
verde=m(c(.19,.235,.105),c(.325,.345,.17),sm(.35,.65,g2));capim=m(c(.42,.40,.20),c(.56,.47,.28),sm(.3,.7,g1));pedra=m(c(.36,.23,.15),c(.50,.35,.23),sm(.3,.7,.5*g2+.5*np.sin(h*.16+g1*5)*.5+.25))
alt=h-plano;seco=sm(.36,.58,.42*g1+.25*g3+.20*np.clip(alt/330,0,1)+.24-.10*np.clip(flx-1.2,0,2))
cor=m(verde,capim,seco);cor=m(cor,pedra,sm(.20,.38,slope+.13*(g2-.5)-.05*np.clip(flx-1.,0,1.6))*sm(18,70,alt))
longe=sm(400,1300,X)*sm(30,120,alt)+sm(-4900,-5600,Z);cor=m(cor,verde*c(.86,1.0,1.02),np.clip(longe,0,1)*.75)
# baixada: copas escuras, telhados claros, ruas
casas=sm(160,260,B)*sm(40,12,alt)*(~mar)*sm(1.,.9,longe)
bl=np.random.default_rng(4).random((H//3+1,W//4+1)).repeat(3,0).repeat(4,1)[:H,:W]
cid=np.where((bl>.90)[...,None],m(c(.62,.58,.52),c(.80,.77,.72),g2),m(c(.13,.19,.08),c(.27,.32,.13),sm(.3,.7,g2)))
cor=m(cor,cid,casas*sm(.35,.5,g3+.1))
mancha=(~mar)*alta*sm(200,60,B)*sm(.52,.66,rug*.55+g2*.25+.22*g1);cor=m(cor,m(c(.25,.20,.16),c(.42,.33,.25),g2),mancha)
gram=(~mar)*sm(150,60,B)*(1-alta);cor=m(cor,m(c(.27,.36,.12),c(.40,.45,.18),g1),gram*.8)
ar=m(c(.80,.70,.52),c(.88,.79,.62),g1);lava=m(c(.13,.115,.105),c(.27,.22,.18),sm(.35,.7,rug*.6+g2*.5))
veg=m(c(.25,.33,.12),c(.40,.42,.19),g1)
cl=m(lava,veg,sm(.50,.62,g1*.6+nn[...,1]*.45-.10)*sm(3,9,h))
esqc=m(ar,cl,alta);esqc=m(esqc,veg,(1-alta)*sm(12,5,B+(n2-.5)*6))
cor=np.where(mar[...,None],esqc,cor)
cor=m(cor,c(.30,.30,.30)+0*cor,sm(1.6,.2,B))
cor=np.clip(cor*np.clip(oc,.45,1.06)[...,None]*(.93+.14*g2)[...,None],0,1)
sv=lambda a,n,q:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(SAI+'/'+n,quality=q,method=6)
sv(cor,'ilha_cor.webp',80)
sv(np.stack([nn[...,0]*.5+.5,sol,nn[...,2]*.5+.5],-1),'ilha_luz.webp',82)
# altura: um ponto a cada 8 m, 16 bits em dois canais
hh=gaussian_filter(h,.7)[::2,::2];q=np.clip((hh+40)*50,0,65535).astype(np.uint16)
q=(q//4)*4                                          # degrau de 8 cm: a imagem fica menor
Image.fromarray(np.stack([q>>8,q&255,0*q],-1).astype(np.uint8)).save(SAI+'/ilha_alt.webp',lossless=True,quality=100,method=6)
np.save(T+'/h.npy',h)
# malha de longe: começa com poucos pontos e acrescenta onde o erro é maior
g=gaussian_filter(h,1.);lim=lambda v,n:np.clip(np.round(v),0,n-1).astype(int)
pts=np.array([(j,i) for j in lim(np.linspace(0,H-1,30),H) for i in lim(np.linspace(0,W-1,14),W)])
yy,xx=np.mgrid[0:H:2,0:W:2];alvo=g[::2,::2];vale=(alvo>-3).astype(float)*(.45+.55*sm(20,120,alvo))
from scipy.interpolate import LinearNDInterpolator
for k in range(11):
    t=Delaunay(pts);er=np.abs(LinearNDInterpolator(t,g[pts[:,0],pts[:,1]])(np.stack([yy,xx],-1))-alvo)*vale
    cas=max(6,int(46*.80**k));hq,wq=er.shape[0]//cas*cas,er.shape[1]//cas*cas
    b=er[:hq,:wq].reshape(hq//cas,cas,wq//cas,cas).transpose(0,2,1,3).reshape(-1,cas*cas)
    jj,ii=np.divmod(np.arange(len(b)),wq//cas);a=b.argmax(1);mxx=b.max(1);ok=mxx>np.quantile(mxx,.45)
    ok&=mxx>1.2
    novo=np.stack([(jj*cas+a//cas)*2,(ii*cas+a%cas)*2],1)[ok]
    pts=np.unique(np.concatenate([pts,novo]),axis=0)
    if len(pts)>9500:break
t=Delaunay(pts);hp=g[pts[:,0],pts[:,1]];tri=t.simplices;tri=tri[(hp[tri]>-2.5).any(1)]
# sentido anti-horário visto de cima (x pra direita, z pra baixo)
a,b_,c_=[pts[tri[:,i]] for i in range(3)];s=(b_[:,1]-a[:,1])*(c_[:,0]-a[:,0])-(b_[:,0]-a[:,0])*(c_[:,1]-a[:,1])
tri[s>0]=tri[s>0][:,[0,2,1]]
us=np.unique(tri);mp=np.zeros(len(pts),int);mp[us]=np.arange(len(us));tri=mp[tri];pts=pts[us];hp=hp[us]
with open(SAI+'/ilha.bin','wb') as fo:
    fo.write(struct.pack('<2H',len(pts),0)+struct.pack('<I',len(tri)))
    fo.write(np.stack([pts[:,1],pts[:,0],np.clip((hp+40)*50,0,65535)],1).astype('<u2').tobytes())
    fo.write(tri.astype('<u2').tobytes())
print('pontos',len(pts),'triângulos',len(tri),'altura',h.min(),h.max())
for n in os.listdir(SAI):print(n,os.path.getsize(SAI+'/'+n)//1024,'KB')
# conferência: vista de cima com luz
lux=np.clip(cor*(np.array([.44,.50,.60])+np.array([1.34,1.04,.70])*(np.clip(nn@S,0,1)*sol)[...,None]),0,1);lux[h<0]=c(.12,.45,.52)
if os.environ.get('VER'):Image.fromarray((lux*255).astype(np.uint8)).save(os.environ['VER'])
