# Assa o céu de nuvens (nuvens.c) na imagem de horizonte da praia.  python3 tools/praia/nuvens.py
import subprocess,tempfile,os,numpy as np
from PIL import Image
A=os.path.dirname(os.path.abspath(__file__));T=tempfile.mkdtemp()
subprocess.check_call(['gcc','-O3','-ffast-math','-fopenmp',A+'/nuvens.c','-lm','-o',T+'/n']);subprocess.check_call([T+'/n',T+'/r'])
a=np.fromfile(T+'/r','<f4').reshape(512,2048,4);c,al=a[...,:3],np.clip(a[...,3:],0,1)
from scipy.ndimage import gaussian_filter
a=gaussian_filter(a,(.7,.7,0));c,al=a[...,:3],np.clip(a[...,3:],0,1)
c=1-np.exp(-np.maximum(c,0)*1.35);c=np.clip(c*1.13/np.array([1.12,1.05,.99]),0,1)   # o céu multiplica por isto depois
c=np.where(al>.01,c,np.array([.82,.80,.78]))
im=Image.fromarray((np.concatenate([c,al],-1)*255+.5).astype(np.uint8));im.save(A+'/../../public/mapas/praia/nuvens.webp',quality=84,alpha_quality=88,method=6,exact=True)
print(os.path.getsize(A+'/../../public/mapas/praia/nuvens.webp')//1024,'KB')
if os.environ.get('VER'):
    y=np.linspace(1,0,512)[:,None,None];s=np.array([.30,.50,.76])*y+np.array([.90,.92,.94])*(1-y);im=c*np.array([1.12,1.05,.99])*al+s**1*(1-al)
    Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).save(os.environ['VER'])
