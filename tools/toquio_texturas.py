# Desenha as texturas próprias do mapa Neon (public/mapas/toquio). Tudo calculado aqui, sem imagem de fora:
# painéis de luz abstratos, porta de enrolar, porta de vidro, toldo, placas da via e o horizonte sem a torre.
#   python3 tools/toquio_texturas.py
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont
from pathlib import Path
raiz=Path(__file__).resolve().parent.parent
saida=raiz/'public/mapas/toquio'; saida.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(5)
N=1024
atlas=np.zeros((N,N,3),np.float32)
def grade(w,h):
    y,x=np.mgrid[0:h,0:w].astype(np.float32); return x/w,y/h
def rampa(t,cores):
    t=np.clip(t,0,1)*(len(cores)-1);i=np.minimum(t.astype(int),len(cores)-2);f=(t-i)[...,None]
    c=np.array(cores,np.float32);return c[i]*(1-f)+c[i+1]*f
def ondas(w,h,cores,n,amp,freq,brilho,desce=0,semente=0):
    x,y=grade(w,h);a=w/h
    img=rampa(x*.7+y*.3,cores)
    r=np.random.default_rng(semente)
    for k in range(n):
        f=k/max(1,n-1)
        c=.5+(f-.5)*.75+amp*np.sin(x*freq*6.283+f*2.3+semente)+amp*.45*np.sin(x*freq*11+f*4+semente*2)
        d=np.abs(y-c)*h
        l=np.exp(-(d/(1.6+2.2*r.random()))**2)*brilho+np.exp(-(d/9)**2)*.22
        img+=l[...,None]*np.array([1,.93,.97],np.float32)
    return img
def aneis(w,h,cores,cx,cy,passo):
    x,y=grade(w,h);r=np.hypot((x-cx)*w,(y-cy)*h)
    img=rampa(np.clip(r/max(w,h)*1.5,0,1),cores)
    s=np.sin(r/passo*6.283)
    return img*(.70+.22*s[...,None])+np.clip(s-.35,0,1)[...,None]*np.array([.85,.75,.55],np.float32)
def borda(img,b=3,cor=(.10,.10,.11)):
    img[:b]=cor;img[-b:]=cor;img[:,:b]=cor;img[:,-b:]=cor;return img
def poe(img,x,y,b=3):
    h,w=img.shape[:2];atlas[y:y+h,x:x+w]=borda(np.clip(img,0,1),b)
# Seis painéis deitados, 512 x 128
R,M,A,C,L,V=(1,.16,.42),(.86,.13,.70),(.18,.30,1),(.10,.80,.90),(1,.52,.16),(.42,.16,.86)
poe(ondas(512,128,[V,A,V,M],7,.16,.55,.95,semente=1),0,0)
poe(aneis(512,128,[(1,.80,.40),(1,.40,.30),M,(.8,.12,.5)],.42,.5,15),512,0)
poe(ondas(512,128,[L,R,L,(1,.35,.30)],4,.14,.8,.9,semente=2),0,128)
poe(ondas(512,128,[C,(.1,.55,.8),C,(.3,.95,.85)],4,.17,.7,.9,semente=3),512,128)
poe(np.full((128,512,3),(1.,.80,.50),np.float32)*(.80+.25*np.sin(grade(512,128)[1]*3.1416))[...,None],0,256)
poe(np.full((128,512,3),(.90,.96,1.),np.float32)*(.78+.25*np.sin(grade(512,128)[1]*3.1416))[...,None],512,256)
# Quatro painéis em pé, 128 x 384
x,y=grade(128,384)
g=rampa(y,[M,(.7,.3,.95),A,C]);s=np.abs(x-.5-.20*np.sin(y*9.+.4)-.08*np.sin(y*21))*128
g+=(np.exp(-(s/4)**2)*.95+np.exp(-(s/16)**2)*.25)[...,None];poe(g,0,384)
poe(aneis(128,384,[(1,.85,.5),(.95,.35,.85),(1,.30,.35),(.95,.22,.28)],.5,.40,14),128,384)
q=np.zeros((384,128,3),np.float32)
for i,c in enumerate([(1,1,1),R,(1,.78,.36),A,V,(.92,.97,1)]):
    q[i*64+3:(i+1)*64-3,5:-5]=np.array(c)*(.80+.2*np.sin(np.mgrid[0:58,0:118][0]/58*3.14))[...,None]
poe(q,256,384)
poe(np.full((384,128,3),(.95,.97,1.),np.float32)*(.86+.14*np.sin(x*3.14))[...,None],384,384)
# Porta de enrolar 256 x 256, limpa e suja
def enrola(suja):
    x,y=grade(256,256);s=.5+.5*np.sin(y*256/8*6.283)
    c=np.array((.40,.415,.43))*(.62+.42*s)[...,None]
    n=np.asarray(Image.fromarray((rng.random((4,6))*255).astype(np.uint8)).resize((256,256),Image.BICUBIC),np.float32)/255
    m=np.asarray(Image.fromarray((rng.random((2,22))*255).astype(np.uint8)).resize((256,256),Image.BICUBIC),np.float32)/255
    c=c*(.80+.26*n+(.22*m if suja else .1*m))[...,None]
    if suja:c=c*np.array((1.02,.96,.88))*(.70+.32*(1-y))[...,None]
    c[:, :7]*=.45;c[:,-7:]*=.45;c[:10]*=.5;c[-7:]*=.55
    return c
poe(enrola(False),512,384,1);poe(enrola(True),768,384,1)
# Entrada de prédio: porta de vidro com luz quente e parede de azulejo escuro, 256 x 256
im=Image.new('RGB',(256,256),(46,44,46));d=ImageDraw.Draw(im)
for yy in range(0,256,12):
    for xx in range(-(yy//12%2)*12,256,24):
        t=int(rng.integers(-7,8));d.rectangle([xx+1,yy+1,xx+22,yy+10],fill=(58+t,55+t,57+t))
d.rectangle([62,44,196,256],fill=(24,24,26));d.rectangle([68,50,190,254],fill=(214,190,142))
d.rectangle([68,50,190,82],fill=(250,238,206));d.rectangle([68,228,190,254],fill=(150,128,96))
d.rectangle([84,120,112,226],fill=(182,154,112));d.rectangle([150,96,184,168],fill=(196,176,136))
for xx in (68,126,130,188):d.rectangle([xx,50,xx+3,254],fill=(30,30,32))
d.rectangle([206,110,240,150],fill=(236,240,244));d.rectangle([210,114,236,146],fill=(170,186,196))
poe(np.asarray(im,np.float32)/255,512,640,1)
# Janelões do segundo andar com cortina e luz, 256 x 128 duas vezes
def janela(quente,ap):
    im=Image.new('RGB',(256,128),(30,31,34));d=ImageDraw.Draw(im)
    for i in range(4):
        a=(16,20,26) if ap[i] else quente
        d.rectangle([6+i*62,8,62+i*62,120],fill=a)
        if not ap[i]:
            d.rectangle([6+i*62,8,62+i*62,30],fill=tuple(min(255,int(c*1.25)) for c in a))
            d.rectangle([6+i*62,92,62+i*62,120],fill=tuple(int(c*.55) for c in a))
        d.line([34+i*62,8,34+i*62,120],fill=(26,26,29),width=3)
    return np.asarray(im,np.float32)/255
poe(janela((226,186,120),[0,1,0,0]),768,640,1);poe(janela((186,204,222),[1,0,0,1]),768,768,1)
# Toldo listrado 256 x 64 e lambe-lambe (cartazes sem texto) 256 x 64
x,y=grade(256,64);t=(np.floor(x*12)%2)[...,None]
poe((t*np.array((.55,.10,.10))+(1-t)*np.array((.62,.58,.52)))*(.65+.35*y)[...,None],512,896,1)
im=Image.new('RGB',(256,64),(70,68,66));d=ImageDraw.Draw(im)
for i in range(7):
    c=[(196,60,70),(230,190,80),(60,120,170),(228,226,218),(40,42,60),(90,160,130),(214,120,60)][i]
    d.rectangle([4+i*36,5,34+i*36,58],fill=c);d.ellipse([10+i*36,14,28+i*36,32],fill=tuple(255-v//2 for v in c));d.rectangle([9+i*36,42,29+i*36,45],fill=(30,30,34));d.rectangle([9+i*36,49,23+i*36,51],fill=(30,30,34))
poe(np.asarray(im,np.float32)/255,768,896,1)
# Placas da via: seta de curva, saída, túnel. Nomes nossos, nada de lugar de verdade.
fonte=None
for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']+[str(p) for p in (raiz/'public/fontes').glob('*.ttf')]:
    if Path(f).exists():fonte=f;break
F=lambda t:ImageFont.truetype(fonte,t) if fonte else ImageFont.load_default(t)
def placa(w,h,cor,f):
    im=Image.new('RGB',(w*3,h*3),cor);d=ImageDraw.Draw(im);d.rounded_rectangle([12,12,w*3-13,h*3-13],24,outline='white',width=6);f(d);return np.asarray(im.resize((w,h),Image.LANCZOS),np.float32)/255
def seta(d,x,y,t,giro):
    a=np.radians(giro);p=np.array([(-.13,1),(-.13,0),(-.45,0),(0,-.75),(.45,0),(.13,0),(.13,1)])*t
    m=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]);d.polygon([tuple(q) for q in (p@m.T)+[x,y]],fill='white')
verde=(8,92,62)
def p1(d):
    seta(d,150,190,90,0);d.text((270,70),'EXPRESSO',font=F(72),fill='white');d.text((270,190),'NEON  5',font=F(90),fill='white')
def p2(d):
    seta(d,630,190,90,40);d.text((60,60),'EXIT 5',font=F(110),fill='white');d.text((60,220),'CARACOL  300 m',font=F(52),fill='white')
atlas[896:1024,0:256]=placa(256,128,verde,p1);atlas[896:1024,256:512]=placa(256,128,verde,p2)
# Seta de curva em amarelo e preto, 128 x 128, e faixa zebrada
im=Image.new('RGB',(384,384),(238,178,20));d=ImageDraw.Draw(im)
d.polygon([(90,40),(210,40),(320,192),(210,344),(90,344),(200,192)],fill=(18,18,20))
seta1=np.asarray(im.resize((128,128),Image.LANCZOS),np.float32)/255
atlas[768:896,0:128]=seta1
x,y=grade(128,128);atlas[768:896,128:256]=np.where((((x+y)*4)%1<.5)[...,None],np.array((.93,.68,.06)),np.array((.05,.05,.055)))
# Placa redonda azul de mão e quadro de luz comum
im=Image.new('RGB',(384,384),(30,30,33));d=ImageDraw.Draw(im);d.ellipse([12,12,372,372],fill='white');d.ellipse([28,28,356,356],fill=(20,70,170));seta(d,192,176,130,0)
atlas[768:896,256:384]=np.asarray(im.resize((128,128),Image.LANCZOS),np.float32)/255
im=Image.new('RGB',(384,384),(30,30,33));d=ImageDraw.Draw(im);d.ellipse([12,12,372,372],fill=(196,24,30));d.ellipse([60,60,324,324],fill=(24,60,150));d.line([85,85,299,299],fill=(196,24,30),width=44)
atlas[768:896,384:512]=np.asarray(im.resize((128,128),Image.LANCZOS),np.float32)/255
Image.fromarray((np.clip(atlas,0,1)*255).astype(np.uint8)).save(saida/'rua.webp',quality=84,method=6)
# Horizonte da arte pronta sem a torre alta: apaga o recorte dela até a linha dos prédios vizinhos.
h=np.array(Image.open(raiz/'public/arte/horizonte_toquio.webp').convert('RGBA'))
h[:300,1200:1290,3]=0
h[:345,1204:1262,3]=0                      # o pé da torre some atrás de um prédio vizinho copiado por cima
v=h[290:400,1290:1348].copy();h[290:400,1204:1262]=v
Image.fromarray(h).resize((2048,512)).save(saida/'horizonte.webp',quality=80,method=6)
for p in sorted(saida.glob('*')):print(p.name,p.stat().st_size)
