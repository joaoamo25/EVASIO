"""Diferença entre duas pastas de fotos: média por canal (0 a 255), parte dos pixels acima de 8, PSNR e SSIM."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
A,B=Path(sys.argv[1]),Path(sys.argv[2])
def ssim(a,b):
    def f(x,n=7):
        c=np.pad(x.cumsum(0).cumsum(1),((1,0),(1,0)));return (c[n:,n:]-c[:-n,n:]-c[n:,:-n]+c[:-n,:-n])/n/n
    a=a@[.299,.587,.114];b=b@[.299,.587,.114];ma,mb=f(a),f(b);va,vb,c=f(a*a)-ma*ma,f(b*b)-mb*mb,f(a*b)-ma*mb
    return (((2*ma*mb+6.5)*(2*c+58.5))/((ma*ma+mb*mb+6.5)*(va+vb+58.5))).mean()
for p in sorted(A.glob('*.png')):
    if not (B/p.name).exists(): continue
    a,b=[np.asarray(Image.open(q).convert('RGB')).astype('float64') for q in (p,B/p.name)]
    d=np.abs(a-b);m=(d**2).mean()
    print(p.stem,'media %.3f  acima de 8: %.2f%%  PSNR %s  SSIM %.4f'%(d.mean(),100*(d.max(2)>8).mean(),'igual' if m==0 else '%.1f dB'%(10*np.log10(65025/m)),ssim(a,b)))
