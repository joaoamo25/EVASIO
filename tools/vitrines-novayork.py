# Monta public/mapas/novayork/terreos.webp: 16 térreos (4 x 4) a partir das 4 vitrines da arte (sem letra) e das fachadas.
# As 12 primeiras são comércio, as 4 últimas entrada de prédio. Letras: Anton e IBM Plex (OFL), nomes genéricos.
# uso: python3 tools/vitrines-novayork.py <pasta da arte bruta> <pasta das fontes>
import sys,random
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont,ImageOps
bruto,fontes=sys.argv[1:3]
L=Image.LANCZOS;N=1024
fo=lambda f,t:ImageFont.truetype(f'{fontes}/{f}',t)
ANTON='anton_Anton-Regular.ttf';PLEX='ibmplexsanscondensed_IBMPlexSansCondensed-Bold.ttf'
v=Image.open(bruto+'/vitrines_ny.png').convert('RGB')
T=[v.crop((k*N,0,(k+1)*N,N)) for k in range(4)]
fa=Image.open(bruto+'/fachadas_ny.png').convert('RGB')
random.seed(11);rnd=random.random
def arr(i):return np.asarray(i).astype(np.float32)
def img(a):return Image.fromarray(a.clip(0,255).astype('uint8'))
def tinge(i,box,cor,forca=1):               # troca a cor de uma área mantendo luz e sombra
    r=arr(i.crop(box));y=r@np.array([.3,.59,.11],np.float32);y=y/max(1,y.mean())
    c=np.stack([y*c for c in cor],-1);o=i.copy();o.paste(img(r*(1-forca)+c*forca),box[:2]);return o
def matiz(i,box,passo,sat=1):
    h=np.asarray(i.crop(box).convert('HSV')).astype(int);h[...,0]=(h[...,0]+passo)%256;h[...,1]=(h[...,1]*sat).clip(0,255)
    o=i.copy();o.paste(Image.fromarray(h.astype('uint8'),'HSV').convert('RGB'),box[:2]);return o
def neon(i,xy,txt,t,cor,halo):
    c=Image.new('RGB',i.size);ImageDraw.Draw(c).text(xy,txt,font=fo(ANTON,t),fill=halo,anchor='mm')
    o=img(arr(i)+arr(c.filter(ImageFilter.GaussianBlur(26)))*1.6+arr(c.filter(ImageFilter.GaussianBlur(8)))*.8)
    ImageDraw.Draw(o).text(xy,txt,font=fo(ANTON,t),fill=cor,anchor='mm');return o
def letra(i,xy,txt,t,cor,f=ANTON):
    o=i.copy();ImageDraw.Draw(o).text(xy,txt,font=fo(f,t),fill=cor,anchor='mm');return o
# vidros da floricultura, onde entra outro interior
VID=[(130,447,303,500),(334,447,510,500),(523,447,705,500),(718,447,893,500),(334,513,510,834),(523,513,705,834),(718,513,893,834),(147,536,302,905)]
AREA=(128,440,896,908)
def interior(i,novo):
    m=Image.new('L',(N,N));d=ImageDraw.Draw(m)
    for r in VID:d.rectangle(r,fill=255)
    m=m.filter(ImageFilter.GaussianBlur(1.6));c=i.copy();c.paste(novo.resize((AREA[2]-AREA[0],AREA[3]-AREA[1]),L),AREA[:2])
    # um resto do reflexo original segura o vidro no lugar
    return Image.composite(img(arr(c)*.93+arr(i.filter(ImageFilter.GaussianBlur(9)))*.07),i,m)
def sala(fundo,chao,luz):
    w,h=768,468;y=np.linspace(0,1,h)[:,None,None];x=np.linspace(-1,1,w)[None,:,None]
    a=np.array(fundo)[None,None]*(1.15-.55*y)*(1-.25*x*x);a=np.where(y>.8,np.array(chao)*(1.3-.6*y)*(1-.2*x*x),a);i=img(a);d=ImageDraw.Draw(i)
    for k in range(4):
        cx=95+k*190+rnd()*20;d.ellipse((cx-34,14,cx+34,30),fill=luz)
    g=i.filter(ImageFilter.GaussianBlur(22));return img(arr(i)*.8+arr(g)*.45)
def estante(i,cores,x0,x1,y0,y1,filas,larg,alt=1.):
    d=ImageDraw.Draw(i);p=(y1-y0)/filas
    for f in range(filas):
        b=y0+(f+1)*p;d.rectangle((x0,y0+f*p,x1,b),fill=(38,26,17));x=x0+4
        while x<x1-6:
            w=larg*(.6+rnd()*.8);hh=p*(.62+rnd()*.26)*alt;c=random.choice(cores);k=.55+rnd()*.6
            d.rectangle((x,b-7-hh,min(x+w-1.5,x1-3),b-7),fill=tuple(int(min(255,q*k)) for q in c));x+=w
        d.rectangle((x0,b-7,x1,b),fill=(112,76,44))
    return i
livros=[(150,46,38),(186,150,96),(52,78,104),(60,92,66),(206,190,150),(110,60,74),(200,128,52)]
discos=[(214,60,44),(238,190,70),(56,130,150),(232,222,200),(40,42,52),(166,72,120),(82,150,96)]
def livraria():
    i=sala((214,160,96),(92,62,38),(255,238,200));estante(i,livros,0,768,56,330,4,13);d=ImageDraw.Draw(i)
    for k in range(5):
        x=70+k*150;d.rectangle((x-52,372,x+52,384),fill=(120,80,46))
        for j in range(4):d.rectangle((x-44+j*22,350-rnd()*14,x-26+j*22,372),fill=random.choice(livros))
    return i.filter(ImageFilter.GaussianBlur(1.3))
def discoteca():
    i=sala((196,150,120),(60,50,48),(255,236,214));estante(i,discos,0,768,50,210,2,58,1.05);estante(i,discos,20,748,262,400,2,30,.9);return i.filter(ImageFilter.GaussianBlur(1.4))
def lavanderia():
    i=sala((206,222,226),(120,130,134),(255,255,255));d=ImageDraw.Draw(i)
    for f in range(2):
        for k in range(7):
            x=16+k*108;y=96+f*150;d.rounded_rectangle((x,y,x+96,y+138),8,fill=(228,232,232),outline=(150,158,162),width=3);d.ellipse((x+17,y+36,x+79,y+98),fill=(60,72,84),outline=(172,180,186),width=7);d.rectangle((x+12,y+10,x+84,y+22),fill=(120,142,168))
            d.pieslice((x+25,y+44,x+71,y+90),20+rnd()*60,170,fill=random.choice([(150,90,80),(80,110,150),(200,196,180)]))
    return i.filter(ImageFilter.GaussianBlur(1.3))
def chapeus():
    i=sala((224,176,112),(96,64,42),(255,242,210));d=ImageDraw.Draw(i)
    for f in range(3):
        y=140+f*98;d.rectangle((0,y,768,y+7),fill=(120,80,46))
        for k in range(9):
            x=48+k*84+rnd()*14;c=random.choice([(70,48,36),(150,120,84),(44,46,54),(120,44,40),(190,170,132)]);d.ellipse((x-34,y-15,x+34,y),fill=c);d.ellipse((x-19,y-40,x+19,y-6),fill=tuple(int(q*1.12) for q in c));d.rectangle((x-19,y-17,x+19,y-11),fill=(30,24,22))
    return i.filter(ImageFilter.GaussianBlur(1.3))
esp=ImageOps.mirror
def toldo(i,cor,listra=None):
    o=tinge(i,(40,262,985,446),cor,.93);
    base=arr(i);m=((base[...,1]>base[...,0]*1.25)&(base[...,1]<150))[...,None]   # só o pano, que era verde
    m[:255]=0;m[450:]=0
    a=np.where(m,arr(o),base)
    if listra:
        x=np.arange(N)[None,:,None];lis=(np.floor(x/47)%2==0)&m;y=base@np.array([.3,.59,.11]);a=np.where(lis,(y[...,None]/max(1,y[300:380,300:700].mean()))*np.array(listra),a)
    return img(a)
pl=(24,40,1000,236) # faixa do letreiro das lojas de tijolo
def loja(cor,toldoCor,txt,cl,t,novo=None,listra=None,vira=False,moldura=None):
    i=tinge(T[1],pl,cor,.92);i=toldo(i,toldoCor,listra)
    if novo is not None:i=interior(i,novo)
    if moldura:i=tinge(i,(0,440,128,N),moldura,.8);i=tinge(i,(910,240,N,N),moldura,.8);i=tinge(i,(0,240,40,440),moldura,.8)
    if vira:i=esp(i)
    return letra(i,(512,146),txt,t,cl)
def lanche(txt,cor,halo,passo,vira,escuro=1,sat=1):
    i=matiz(T[0],(80,360,940,870),passo,sat) if passo else T[0]
    if escuro!=1:
        a=arr(i);a[60:360]*=escuro;a[860:]*=escuro;a[:, :90]*=escuro;a[:,930:]*=escuro;i=img(a)
    if vira:i=esp(i)
    return neon(i,(512,160),txt,130,cor,halo)
def porta(txt,cor,cl,vira,t=104):
    i=T[2] if cor is None else tinge(T[2],(0,30,1024,370),cor,.75)
    if vira:i=esp(i)
    return letra(i,(512,140),txt,t,cl)
def saguao(txt,mar,vira,t=64,cl=(196,160,98)):
    i=T[3]
    if mar:i=tinge(i,(0,258,155,N),mar,.85);i=tinge(i,(880,258,N,N),mar,.85);i=tinge(i,(0,84,N,226),tuple(q*.62 for q in mar),.8)
    if vira:i=esp(i)
    return letra(i,(512,154),txt,t,cl,PLEX)
def terreo():                                   # térreo de pedra com janelas, sem loja
    n=fa.size[0]//2;k=n*4.6/13.2;x0=n+n*.355;y0=n*.735;q=fa.crop((int(x0),int(y0),int(x0+k),int(min(n*.985,y0+k)))).resize((N,N),L);return q
tiles=[
 lanche('DINER',(255,232,220),(255,40,20),0,False),
 loja((40,46,50),(20,74,66),'FLOWERS',(226,214,184),112),
 porta('KEYS',None,(44,48,54),False),
 loja((92,26,30),(96,24,30),'BOOKS',(238,214,160),118,livraria(),vira=True),
 lanche('LUNCH',(226,255,240),(30,170,120),92,True,.8,.5),
 loja((214,218,214),(40,86,140),'LAUNDRY',(30,58,104),112,lavanderia(),listra=(222,226,224),moldura=(96,92,88)),
 porta('HARDWARE',(58,86,70),(222,206,160),True,96),
 loja((24,24,28),(30,30,34),'RECORDS',(240,176,52),112,discoteca(),moldura=(70,66,66)),
 loja((150,40,28),(166,38,28),'DELI',(248,232,196),124,T[0].crop((330,372,930,858)),listra=(232,224,206)),
 loja((36,52,84),(34,48,80),'HATS',(230,220,196),120,chapeus(),vira=True,moldura=(128,116,100)),
 lanche('BAR',(255,226,214),(255,30,60),236,True,.42),
 porta('SHOES',(112,52,42),(236,220,186),False,104),
 saguao('NORTH TOWER',None,False),
 saguao('No. 40',(150,140,122),True,92,(214,176,108)),
 saguao('THE ALDER',(70,40,34),False),
 terreo()]
# De onde sai luz em cada um: [áreas], e se o letreiro brilha.
quente=lambda a,p:np.clip((a.max(2)/255-p)/.3,0,1)
def luzes(k,i):
    a=arr(i);m=np.zeros((N,N),np.float32);nome=['l','f','p','f','l','f','p','f','f','f','l','p','s','s','s','t'][k];vira=k in(3,4,6,9,10,13)
    R={'l':[(100,372,935,865)],'f':VID,'p':[(770,395,935,950)],'s':[(150,300,880,960)],'t':[]}[nome]
    for r in R:
        x0,y0,x1,y1=r
        if vira:x0,x1=N-x1,N-x0
        m[y0:y1,x0:x1]=1
    m*=quente(a,.34)
    if nome=='l':m[72:262]=quente(a[72:262],.72)*(np.abs(a[72:262].max(2)-a[72:262].min(2))>26)*.62
    if nome=='t':m=quente(a,.5)*np.clip((a[...,0]-a[...,2])/255*4-.5,0,1)
    m=np.asarray(img(m*255).filter(ImageFilter.GaussianBlur(2.2)))/255.
    if nome=='l':a[72:262]*=np.array({0:(1,.42,.36),4:(.40,1,.78),10:(1,.30,.38)}[k])
    return img(a*m[...,None]*(.62 if k==5 else .8 if k==4 else 1))
def folha(l,t):
    o=Image.new('RGB',(4*t,4*t))
    for k,i in enumerate(l):o.paste(i.resize((t,t),L),(k%4*t,k//4*t))
    return o
s='public/mapas/novayork/'
folha(tiles,384).save(s+'terreos.webp',quality=80,method=6)
folha([luzes(k,i) for k,i in enumerate(tiles)],160).save(s+'terreos_luz.webp',quality=74,method=6)
# janelas.webp, casado com public/arte/fachadas_nova_york.webp: vermelho = vidro de toda janela, verde = quanto daquele ponto é luz acesa.
# Coordenadas lidas da imagem de 1932 pontos.
K=1024/1932
def grade(ox,oy,cols,rows):return [(ox+x0,oy+y0,ox+x1,oy+y1) for x0,x1 in cols for y0,y1 in rows]
G=966
R=grade(0,0,[(50,114),(211,275),(372,435),(532,596),(692,756),(853,916)],[(82,216),(318,447),(549,681),(780,913)])
R+=grade(G,0,[(52,136),(184,271),(377,459),(507,588),(699,780),(830,912)],[(72,210),(310,447),(548,684),(784,920)])
R+=grade(0,G,[(4+69*k,4+69*k+62) for k in range(14)],[(42+160.6*k,127+160.6*k) for k in range(6)])
R+=grade(G,G,[(54,119),(250,315),(363,427),(540,605),(652,718),(847,913)],[(85,217),(321,453),(555,684),(788,918)])
m=Image.new('L',(1024,1024));d=ImageDraw.Draw(m)
for x0,y0,x1,y1 in R:d.rectangle([v*K for v in(x0,y0,x1,y1)],fill=255)
f=arr(Image.open('public/arte/fachadas_nova_york.webp').convert('RGB').resize((1024,1024),L));l=arr(Image.open('public/arte/fachadas_nova_york_luz.webp').convert('RGB').resize((1024,1024),L))
q=(l.max(2)/np.maximum(20,f.max(2))).clip(0,1);j=np.asarray(m.filter(ImageFilter.GaussianBlur(.7)))/255.
img(np.stack([j*255,q*j*255,0*q],-1)).save(s+'janelas.webp',quality=82,method=6)
