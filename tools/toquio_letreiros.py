"""Escreve nos painéis de luz que estavam vazios em public/mapas/toquio/rua.webp.
uso: python tools/toquio_letreiros.py DelaGothicOne-Regular.ttf michroma-latin-400-normal.woff   (as duas fontes são SIL OFL)
Roda depois de toquio_texturas.py. Só palavras comuns de rua e a marca da Escala 1:1: nenhum nome de loja."""
import sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
dela,mich=sys.argv[1:3];arq=Path(__file__).resolve().parent.parent/'public/mapas/toquio/rua.webp';S=4
atlas=Image.open(arq).convert('RGB');assert atlas.size==(1024,1024)
D=lambda t:ImageFont.truetype(dela,t*S)
M=lambda t:ImageFont.truetype(mich,t*S)
def celula(x0,y0,x1,y1,desenha,escurece=.90):
    im=atlas.crop((x0,y0,x1,y1)).resize(((x1-x0)*S,(y1-y0)*S),Image.BICUBIC).point(lambda v:int(v*escurece))
    desenha(im,ImageDraw.Draw(im),im.width,im.height);atlas.paste(im.resize((x1-x0,y1-y0),Image.LANCZOS),(x0,y0))
def meio(d,x,y,t,f,cor,**k):d.text((x,y),t,font=f,fill=cor,anchor='mm',stroke_fill=cor,**k)
def ambar(im,d,w,h):
    d.rectangle([10*S,10*S,96*S,h-10*S],fill=(176,24,20));meio(d,53*S,h/2,'酒',D(58),(255,236,200))
    meio(d,(96*S+w)/2,h*.40,'居酒屋',D(62),(58,16,8));meio(d,(96*S+w)/2,h*.83,'二十四時間',D(21),(150,30,16))
def branco(im,d,w,h):
    meio(d,w/2,h*.40,'ESCALA 1:1',M(52),(8,9,12),stroke_width=2*S);y=h*.80;a=(228,150,0);p=26*S
    d.line([p,y,w/2-92*S,y],fill=a,width=3*S);d.line([w/2+92*S,y,w-p,y],fill=a,width=3*S)
    for x,s in ((p,1),(w-p,-1)):d.polygon([(x,y),(x+s*16*S,y-6*S),(x+s*16*S,y+6*S)],fill=a);d.line([x,y-12*S,x,y+12*S],fill=a,width=3*S)
    meio(d,w/2,y,'エスカーラ',D(23),(16,17,20))
def em_pe(im,d,w,h):
    d.rectangle([9*S,9*S,w-9*S,86*S],fill=(198,24,40));meio(d,w/2,47*S,'歌',D(56),(255,255,255))
    for i,c in enumerate('カラオケ'):meio(d,w/2,(124+i*68)*S,c,D(58),(18,20,30))
celula(6,262,506,378,ambar);celula(518,262,1018,378,branco,.80);celula(390,390,506,762,em_pe,.92)
for i,(c,cor) in enumerate(zip('麺肉茶薬歌酒',[(196,24,30),(255,240,240),(66,26,6),(240,244,255),(255,240,255),(18,40,110)])):
    celula(262,388+i*64,378,444+i*64,lambda im,d,w,h:meio(d,w/2,h*.49,c,D(44),cor),.95)
atlas.save(arq,quality=88,method=6);print(arq.stat().st_size)
