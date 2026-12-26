# Folha com o espectro de cada puxada: tempo na horizontal, frequência na vertical (logarítmica), 12 s.
#   python3 tools/som/quadro.py pasta-com-wav saida.jpg
import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from medida import *
from PIL import Image,ImageDraw,ImageFont
NOMES=dict(s='S: seis contrapostos biturbo',shibuya='SHIBUYA: rotativo de dois rotores biturbo',touge='TOUGE: V6 3.5 aspirado',perua='PERUA: V8 biturbo cruzado',rali80='RALI 80: quatro em linha turbo, antiatraso',cunha='CUNHA: V6 com carburadores',central='CENTRAL: V6 de giro alto, comando variável',sedan_rali='SEDÃ: quatro contrapostos turbo',viatura='VIATURA: V8 americano')
def quadro(x,sr,w,h,lo=40,hi=9000):
    f,t,Z=signal.stft(x,sr,nperseg=4096,noverlap=4096-max(1,len(x)//w),boundary=None,padded=False)
    P=20*np.log10(np.abs(Z)+1e-7);y=np.geomspace(hi,lo,h);A=np.array([P[np.searchsorted(f,v)-1:np.searchsorted(f,v)+1].max(0) for v in y])
    A=A+np.interp(np.log(y),np.log([40,200,9000]),[0,0,22])[:,None] # clareia o agudo
    m=np.percentile(A,99.7);A=np.clip((A-m+62)/62,0,1)
    c=np.stack([np.interp(A,[0,.4,.75,1],v) for v in ([11,38,226,255],[14,58,176,244],[20,92,64,214])],-1)
    return Image.fromarray(c.astype('uint8')).resize((w,h),Image.LANCZOS)
if __name__=='__main__':
    pasta,saida=sys.argv[1:3];ids=[i for i in NOMES if os.path.exists(f'{pasta}/{i}.wav')]
    W,H,M=760,250,30;folha=Image.new('RGB',(2*(W+58)+10,(len(ids)+1)//2*(H+M+16)+8),(11,14,20));d=ImageDraw.Draw(folha)
    try: ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14);fp=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',10)
    except OSError: ft=fp=ImageFont.load_default()
    for k,i in enumerate(ids):
        x0=50+(k%2)*(W+58);y0=M+(k//2)*(H+M+16)
        folha.paste(quadro(ler(f'{pasta}/{i}.wav',48000),48000,W,H),(x0,y0));d.text((x0,y0-22),NOMES[i],fill=(236,232,222),font=ft)
        for hz in (50,100,200,500,1000,2000,5000): d.text((x0-40,y0+H*np.log(9000/hz)/np.log(9000/40)-6),f'{hz}',fill=(150,156,166),font=fp)
        for s in range(0,12,2): d.text((x0+s*W/12,y0+H+1),f'{s} s',fill=(150,156,166),font=fp)
    folha.save(saida,quality=86)
