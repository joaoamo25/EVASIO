# Junta as figuras do Blender no atlas do mato: 8 x 4 celas de 256 px. A cor sangra pra fora do recorte, pra beirada não ficar preta.
# python3 tools/outback/cola.py <pasta das figuras> public/mapas/outback/mato.webp
import sys,os
import numpy as np
from PIL import Image
de,pra=sys.argv[1:3]; C=256; o=np.zeros((4*C,8*C,4),np.float32)
for i in range(32):
    f=f'{de}/c{i:02d}.png'
    if not os.path.exists(f): continue
    im=np.asarray(Image.open(f).convert('RGBA'),np.float32)/255
    a=im[...,3:]; p=np.concatenate([im[...,:3]*a,a],2).reshape(C,2,C,2,4).mean((1,3))
    a=p[...,3:]; c=p[...,:3]/np.maximum(a,1e-4)
    # sangra: borra cor*alfa cada vez mais largo e usa onde não tem nada
    acc=p.copy(); cor=np.where(a>.02,c,0); tem=(a>.02).astype(np.float32); borra=p.copy()
    for _ in range(7):
        b=np.pad(borra,((1,1),(1,1),(0,0))); borra=sum(b[1+y:C+1+y,1+x:C+1+x] for y in(-1,0,1) for x in(-1,0,1))/9
        bc=borra[...,:3]/np.maximum(borra[...,3:],1e-5); novo=(tem<.5)&(borra[...,3:]>1e-4); cor=np.where(novo,bc,cor); tem=np.where(novo,1,tem)
    media=(p[...,:3].sum((0,1))/max(p[...,3].sum(),1e-3)); cor=np.where(tem>.5,cor,media)
    # Recorte com teste de alfa: engrossa um pouco o fio fino, senão some de longe.
    a=np.clip(a*1.35,0,1)
    y,x=i//8,i%8; o[y*C:(y+1)*C,x*C:(x+1)*C]=np.concatenate([cor,a],2)
os.makedirs(os.path.dirname(pra),exist_ok=True)
Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8),'RGBA').save(pra,quality=82,alpha_quality=88,method=6,exact=True)
print(os.path.getsize(pra)//1024,'KB')
