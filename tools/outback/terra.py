# Terra batida com cascalho, emendável nos quatro lados. 1024 px = 3 m.
# RG = inclinação, B = altura (grão e pedrinha), A = 0 onde é terra, acima disso o tom de cada pedra.
# python3 tools/outback/terra.py public/mapas/outback/terra.webp
import sys,os
import numpy as np
from PIL import Image
N=1024; r=np.random.default_rng(7)
def ruido(f0,ex):
    k=np.fft.fftfreq(N)*N; kx,ky=np.meshgrid(k,k); f=np.hypot(kx,ky); f[0,0]=1
    e=np.where(f<f0,0,f**-ex); z=np.fft.ifft2(np.fft.fft2(r.normal(size=(N,N)))*e).real; return (z-z.mean())/z.std()
chao=.9*ruido(6,1.35)+.55*ruido(60,.7)+.5*ruido(200,.2)
h=chao*1.05; tom=np.zeros((N,N),np.float32); topo=np.full((N,N),-9.)
# densidade em manchas: cascalho junta, não chove por igual
m=ruido(2,1.6); m=(m-m.min())/(m.max()-m.min()); yy,xx=np.mgrid[-26:27,-26:27]
n=0
while n<5200:
    x,y=r.integers(0,N,2)
    if r.random()>m[y,x]**1.6*1.7: continue
    n+=1; R=min(24,1.7*np.exp(abs(r.normal(0,.74)))); a=r.uniform(0,np.pi); el=r.uniform(.6,1); g=np.arctan2(yy,xx)
    u=(xx*np.cos(a)+yy*np.sin(a)); v=(-xx*np.sin(a)+yy*np.cos(a))/el
    # pedra quebrada: polígono de 5 a 7 faces, quina gasta, topo chanfrado
    k=r.integers(5,8); an=np.sort(r.uniform(0,2*np.pi,k)); dk=r.uniform(.78,1.05,k)
    q=(np.stack([(u*np.cos(t)+v*np.sin(t))/(R*d) for t,d in zip(an,dk)])**1); q=np.maximum(q.max(0),np.hypot(u,v)/(R*1.12))
    dentro=q<1; hh=R*.55*np.minimum(1,(1-np.clip(q,0,1)**1.6)*2.1)+r.uniform(-.22,.22)*u+r.uniform(-.16,.16)*v
    I=(y+yy)%N; J=(x+xx)%N; alvo=hh+chao[y,x]*.6-R*.10
    vale=dentro&(alvo>topo[I,J])&(alvo>h[I,J]); h[I[vale],J[vale]]=alvo[vale]; topo[I[vale],J[vale]]=alvo[vale]; tom[I[vale],J[vale]]=r.uniform(.35,1)
gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5
f=lambda g:np.clip(.5-g*.19,0,1)
b=np.clip(.40+h*.055,0,1)
o=np.stack([f(gx),f(gy),b,tom],2); im=Image.fromarray((o*255+.5).astype(np.uint8),'RGBA')
os.makedirs(os.path.dirname(sys.argv[1]),exist_ok=True); im.save(sys.argv[1],quality=76,alpha_quality=60,method=6,exact=True)
print(os.path.getsize(sys.argv[1])//1024,'KB pedra',(tom>0).mean().round(3),'b',b.mean().round(3),b.std().round(3))
Image.fromarray((o[:512,:512,:3]*255).astype(np.uint8)).save('./temp')
