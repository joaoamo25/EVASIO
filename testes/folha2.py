# junta fotos numa folha: python3 folha2.py saida.jpg largura colunas a.png b.png ...
import sys
from PIL import Image
s,w,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); L=[Image.open(f).convert('RGB') for f in sys.argv[4:]]
L=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in L]; h=max(i.height for i in L); r=-(-len(L)//c)
o=Image.new('RGB',(w*c,h*r))
for k,i in enumerate(L): o.paste(i,(k%c*w,k//c*h))
o.save(s,quality=88)
