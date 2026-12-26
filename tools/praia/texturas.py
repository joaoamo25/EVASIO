# Texturas da praia a partir de imagens CC0 (ver CREDITOS.md).  python3 tools/praia/texturas.py <pasta com os originais>
import sys,os,math
import numpy as np
from scipy.ndimage import uniform_filter
from PIL import Image,ImageFilter,ImageDraw,ImageChops
S=sys.argv[1];A=os.path.dirname(os.path.abspath(__file__));SAI=A+'/../../public/mapas/praia';os.makedirs(SAI,exist_ok=True)
rng=np.random.default_rng(11);R=rng.random
def folha(nome):
    c=Image.open(f'{S}/{nome}/{nome}_1K-JPG_Color.jpg').convert('RGB');o=Image.open(f'{S}/{nome}/{nome}_1K-JPG_Opacity.jpg').convert('L').resize(c.size)
    c=c.convert('RGBA');c.putalpha(o);return c
def recorta(im,x0,y0,x1,y1):
    w,h=im.size;c=im.crop((int(x0*w),int(y0*h),int(x1*w),int(y1*h)));return c.crop(c.getchannel('A').point(lambda v:255*(v>40)).getbbox())
def tinge(im,m,sat=1.):
    a=np.asarray(im).astype(float);y=a[...,:3].mean(-1,keepdims=True);a[...,:3]=np.clip((y+(a[...,:3]-y)*sat)*np.array(m),0,255);return Image.fromarray(a.astype(np.uint8))
def poe(base,im,x,y,ang,comp,larg,ancora=(.5,1.)):
    # cola a folha com o pé em (x,y), apontando pra ang (graus, 0 = pra cima, horário), com comp x larg pixels
    q=im.resize((max(1,int(larg)),max(1,int(comp))),Image.LANCZOS)
    L=int(2*max(q.size))+4;t=Image.new('RGBA',(L,L));t.paste(q,(int(L/2-q.width*ancora[0]),int(L/2-q.height*ancora[1])))
    t=t.rotate(-ang,Image.BICUBIC);base.alpha_composite(t,(int(x-L/2),int(y-L/2))) if x-L/2>=0 and y-L/2>=0 and x+L/2<base.width and y+L/2<base.height else cola(base,t,int(x-L/2),int(y-L/2))
def cola(base,t,x,y):
    x0,y0=max(0,x),max(0,y);x1,y1=min(base.width,x+t.width),min(base.height,y+t.height)
    if x1>x0 and y1>y0:base.alpha_composite(t.crop((x0-x,y0-y,x1-x,y1-y)),(x0,y0))
f6=folha('Foliage006');lam=[recorta(f6,*b) for b in[(.19,.03,.27,.45),(.36,.03,.44,.45),(.51,.0,.57,.44),(.19,.5,.28,1),(.36,.52,.44,1),(.50,.52,.58,1)]]
f1=folha('Foliage001');cap=[recorta(f1,x0,.02,x1,.94) for x0,x1 in[(.0,.09),(.11,.165),(.18,.27),(.30,.36),(.55,.60),(.61,.70),(.71,.78)]]
f2=folha('Foliage002');esp=[recorta(f2,x0,.05,x1,.98) for x0,x1 in[(.05,.23),(.35,.48),(.58,.74),(.80,.92)]]
l22=folha('LeafSet022');ov=[recorta(l22,*b) for b in[(.38,.0,.62,.47),(.72,.0,.95,.47),(.38,.5,.62,1),(.68,.5,.95,1)]]
l23=folha('LeafSet023');co=[recorta(l23,*b).rotate(90,expand=True) for b in[(0,0,.48,.32),(.5,0,1,.33),(0,.34,.48,.66),(.5,.36,1,.66),(0,.67,.48,1),(.5,.68,1,1)]]
def fronde(tom,sat,falha,seco=0):
    k=2;W,H=1024*k,256*k;im=Image.new('RGBA',(W,H));cy=H/2;itens=[]
    n=104
    for lado in(-1,1):
        for i in range(n):
            t=.13+.86*(i+R()*.7)/n
            if R()<falha:continue
            perfil=(min(1,(t-.09)/.22))**.7*(1-max(0,(t-.45)/.56)**1.9*.86)
            comp=perfil*H*.60*(.86+.24*R());a=(64-34*t+rng.normal(0,6+7*seco))   # aberta na base, fechada na ponta
            itens.append((R(),lado,t,comp,a))
    itens.sort()
    for o,lado,t,comp,a in itens:
        q=lam[int(R()*6)];b=.60+.40*o+.12*rng.normal(0,1);qq=tinge(q,[tom[0]*b*(1+.18*R()*(t)),tom[1]*b,tom[2]*b],sat)
        ang=90-a if lado<0 else 90+a
        larg=(7.6+3.2*R())*k*(.55+.45*min(1,comp/(H*.4)))
        poe(im,qq,t*W,cy+lado*2*k,ang,comp,larg)
    d=ImageDraw.Draw(im)
    for i in range(0,W,6):
        t=i/W;w=(8.5*(1-t)**.8+1.6)*k;c=np.array([150,150,62])*(1-seco)+np.array([140,104,62])*seco;c=c*(.8+.3*t)
        d.rectangle((i,cy-w/2,i+6,cy+w/2),fill=tuple(int(v) for v in c)+(255,));d.rectangle((i,cy-w/2,i+6,cy-w/5),fill=tuple(int(v*1.18) for v in c)+(255,))
    return im.resize((1024,256),Image.LANCZOS)
C=341
def moita(folhas,n,comp,prop,tom,sat,flor=None,nf=0,espalha=.40,sombra=.45):
    k=2;L=C*k;im=Image.new('RGBA',(L,L))
    for i in range(n):
        o=i/n;r=(1-o)**.7*espalha*L*math.sqrt(R());a=R()*6.283;x,y=L/2+r*math.cos(a),L/2+r*math.sin(a)*.94
        b=(sombra+(1.06-sombra)*o)*(.86+.28*R());q=tinge(folhas[int(R()*len(folhas))],[tom[0]*b*(.9+.25*R()),tom[1]*b,tom[2]*b],sat)
        g=math.degrees(math.atan2(x-L/2,-(y-L/2)))+rng.normal(0,42);c=comp*L*(.75+.5*R());poe(im,q,x,y,g,c,c*prop*(.55+.45*R()))
    for i in range(nf):
        r=espalha*L*.92*math.sqrt(R());a=R()*6.283;flor(im,L/2+r*math.cos(a),L/2+r*math.sin(a),k)
    return im.resize((C,C),Image.LANCZOS)
def petalas(cor,miolo,raio,n=5,curta=.62):
    def f(im,x,y,k):
        r=raio*k*(.8+.4*R());t=Image.new('RGBA',(int(r*3),)*2);d=ImageDraw.Draw(t);c=t.width/2;g0=R()*360
        for i in range(n):
            a=math.radians(g0+i*360/n);b=.82+.26*R();px,py=c+math.cos(a)*r*.5,c+math.sin(a)*r*.5
            p=Image.new('RGBA',t.size);ImageDraw.Draw(p).ellipse((c-r*.5,c-r*curta*.5,c+r*.5,c+r*curta*.5),fill=tuple(int(min(255,v*b)) for v in cor)+(255,))
            p=ImageChops.offset(p,int(r*.46),0).rotate(-math.degrees(a),Image.BICUBIC,center=(c,c));t.alpha_composite(p)
        d=ImageDraw.Draw(t);d.ellipse((c-r*.16,c-r*.16,c+r*.16,c+r*.16),fill=miolo+(255,))
        t=t.resize((t.width,max(3,int(t.height*(.6+.4*R())))),Image.BICUBIC).rotate(R()*360,Image.BICUBIC,expand=True)
        cola(im,t,int(x-t.width/2),int(y-t.height/2))
    return f
def tufo(folhas,n,alt,larg,tom,sat,abre,extra=None):
    k=2;L=C*k;im=Image.new('RGBA',(L,L))
    for i in range(n):
        o=i/n;b=(.55+.5*o)*(.85+.3*R());g=rng.normal(0,abre);h=alt*L*(.55+.45*R())*math.cos(math.radians(min(80,abs(g)))*.55)
        q=tinge(folhas[int(R()*len(folhas))],[tom[0]*b,tom[1]*b,tom[2]*b],sat);poe(im,q,L/2+rng.normal(0,.09)*L+g*.6*k,L-2,g,h,larg*k*(.7+.6*R()))
    for i in range(extra or 0):poe(im,tinge(esp[int(R()*4)],[1.3,1.12,.8]),L/2+rng.normal(0,.08)*L,L-2,rng.normal(0,abre*.6),alt*L*(.85+.2*R()),26*k)
    return im.resize((C,C),Image.LANCZOS)
at=Image.new('RGBA',(2048,1024))
for i,(tom,sat,fa,se) in enumerate([((.90,.98,.62),.80,.03,0),((1.02,1.02,.62),.82,.06,0),((1.42,1.18,.62),.80,.12,.3),((1.55,1.12,.80),.35,.22,1)]):at.paste(fronde(tom,sat,fa,se),(0,i*256))
cel=[moita(ov,120,.20,.46,(.92,1.02,.72),.85),                                                    # 0 naupaca, folha larga clara
 moita(co,110,.17,.62,(.62,.76,.60),.95,petalas((226,38,34),(250,205,70),25),9),                  # 1 hibisco vermelho
 moita(co,120,.13,.62,(.66,.78,.60),.9,petalas((214,52,122),(240,205,215),11,3,.95),62,.41),     # 2 primavera rosa
 moita(ov,70,.27,.34,(.66,.80,.60),.9,petalas((250,247,232),(247,196,52),17,5,.6),22),            # 3 jasmim-manga
 moita(ov,260,.10,.55,(.62,.78,.52),.9,sombra=.38,espalha=.44),                                   # 4 cerca viva
 moita(ov,85,.25,.34,(1.35,.62,.50),.8,sombra=.35),                                               # 5 cróton
 tufo(cap,64,.90,9,(1.05,1.12,.75),.85,17),                                                       # 6 capim verde
 tufo(cap,58,.84,7,(2.0,1.62,1.02),.55,20,9),                                                     # 7 capim seco
 tufo(lam,30,.98,30,(.72,.92,.70),.85,30)]                                                        # 8 folha de espada
for i,c in enumerate(cel):at.paste(c,(1024+i%3*C,i//3*C))
# sangra a cor por baixo do recorte, pra borda não ficar escura de longe
a=np.asarray(at).astype(np.float32);al=a[...,3:]/255;rgb=a[...,:3]*al;w=al.copy();ac,aw=rgb.copy(),w.copy()
for r in(2,4,8,16,32):
    f=lambda q:uniform_filter(q,2*r+1,mode='nearest')
    bw=f(w[...,0])[...,None];bc=np.stack([f(rgb[...,i]) for i in range(3)],-1);falta=np.clip(1-aw,0,1);ac+=falta*bc*.999;aw+=falta*bw
cor=np.where(al>.5,a[...,:3],ac/np.maximum(aw,1e-3));at=Image.fromarray(np.concatenate([np.clip(cor,0,255),a[...,3:]],-1).astype(np.uint8))
at.save(SAI+'/folhas.webp',quality=80,alpha_quality=80,method=6,exact=True)
def ladrilho(ent,nome,lado,media,contraste=1.,sat=1.,q=78):
    im=np.asarray(Image.open(ent).convert('RGB').resize((lado,lado),Image.LANCZOS)).astype(float)/255
    y=im.mean(-1,keepdims=True);im=y+(im-y)*sat;im=(im/im.mean((0,1)))**contraste*np.array(media);im*=np.array(media)/im.mean((0,1))
    Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).save(SAI+'/'+nome,quality=q,method=6)
ladrilho(S+'/rock_wall_10_c.jpg','muro.webp',512,(.335,.270,.215),1.05,.85)
Image.open(S+'/rock_wall_10_n.jpg').convert('RGB').resize((512,512),Image.LANCZOS).save(SAI+'/muro_n.webp',quality=82,method=6)
ladrilho(S+'/Ground080/Ground080_1K-JPG_Color.jpg','areia.webp',512,(.50,.50,.50),1.5,.6)
ladrilho(S+'/Grass004/Grass004_1K-JPG_Color.jpg','grama.webp',512,(.50,.50,.50),.75,.55)
ladrilho(S+'/palm_bark_c.jpg','casca.webp',256,(.43,.38,.32),1.5,.7)
ladrilho(S+'/Rock030/Rock030_1K-JPG_Color.jpg','lava.webp',512,(.50,.50,.50),1.1,.7)
for n in sorted(os.listdir(SAI)):print(n,os.path.getsize(SAI+'/'+n)//1024,'KB')
if len(sys.argv)>2:
    b=Image.new('RGBA',at.size,(150,185,215,255));b.alpha_composite(at);b.convert('RGB').save(sys.argv[2],quality=85)
