// Desenha as placas do Outback (4 x 3 celas de 512 x 256): aviso do cangatu, bicho inventado, e as placas de curva do rali.
// node tools/outback/placas.cjs saida.png   depois: python3 -c "from PIL import Image;Image.open('saida.png').save('public/mapas/outback/placas.webp',quality=84)"
const raiz=require('child_process').execSync('npm root -g').toString().trim(),{chromium}=require(raiz+'/playwright')
const bicho=`<g fill="#17120c" stroke="#17120c" stroke-linejoin="round" stroke-linecap="round">
<path d="M64 124c-20 6-38 2-44-12-5-12 4-23 14-20 8 3 7 13 0 12" fill="none" stroke-width="9"/>
<path d="M58 126c-4-26 12-50 40-54 20-3 34 6 38 18l6-20c3-9 12-14 20-12 6 1 9 4 18 6 6 1 7 6 1 8-8 2-15 3-19 7-4 5-6 16-11 26-6 13-17 23-32 27-20 6-46 6-61-6z"/>
<path d="M66 82l-9-15 17 6 2-19 13 13 7-18 10 17 12-14 4 18 13-7-2 17"/>
<path d="M82 118c-14 8-20 18-14 26l16 14h26c5 0 5-6 0-7l-16-2-7-8 22-12z"/>
<path d="M126 116l10 14 14 4c4 1 5 6 1 6l-19-1-16-18z"/>
<path d="M160 60c-2-10-8-14-9-24M156 44l-12-6M163 58c1-9 7-13 9-20M168 48l10-4" fill="none" stroke-width="4.5"/>
</g><circle cx="165" cy="67" r="2.4" fill="#e7a51d"/>`
const seta=(p,e='')=>`<path d="${p}" fill="none" stroke="#fff" stroke-width="17" stroke-linejoin="round" stroke-linecap="butt"/>${e}`
const ponta=(x,y,g)=>`<path d="M-22 12L0-24L22 12Z" transform="translate(${x} ${y}) rotate(${g})" fill="#fff"/>`
const rali=(ic,l1,l2,nota)=>`<rect width="512" height="256" fill="#8d6d4f"/><rect x="7" y="7" width="498" height="242" fill="#efe6d4"/>
<rect x="7" y="7" width="178" height="242" fill="#b5281a"/><g transform="translate(6 38)">${ic}</g>
<text x="204" y="${l2?98:128}" font-size="${l2?64:Math.min(76,76*9/l1.length)}" font-weight="900" fill="#1a1410" letter-spacing="-1.5">${l1}</text>${l2?`<text x="204" y="164" font-size="64" font-weight="900" fill="#1a1410" letter-spacing="-1.5">${l2}</text>`:''}
<text x="206" y="222" font-size="36" font-weight="800" fill="#b5281a" letter-spacing="1">${nota}</text>`
const C=[
 `<g transform="translate(0 0) scale(1 .5)"><path d="M256 14L498 256L256 498L14 256Z" fill="#17120c"/><path d="M256 34L478 256L256 478L34 256Z" fill="#e7a51d"/><path d="M256 50L462 256L256 462L50 256Z" fill="none" stroke="#17120c" stroke-width="7"/><g transform="translate(66 68) scale(1.9)">${bicho}</g></g>`,
 rali(seta('M50 176V110M130 176V110')+`<path d="M12 60L34 40L50 74L60 180H12zM168 60L146 40L130 74L120 180H168z" fill="#fff"/>`,'DESFILADEIRO','','PAREDE DOS 2 LADOS'),
 rali(seta('M50 176V104C50 60 92 46 118 66C136 82 128 108 108 108')+ponta(100,110,-95),'LONGA','QUE FECHA','DIREITA 4 &gt; 2'),
 rali(seta('M20 150C50 150 58 90 90 90C122 90 130 150 160 150')+ponta(90,44,0),'LOMBADA','','NÃO TIRE O PÉ'),
 rali(seta('M90 180V160C90 130 50 134 50 108C50 80 130 86 130 58V40')+ponta(130,28,0),'SEQUÊNCIA','','ESQ · DIR · ESQ · DIR'),
 rali(`<g stroke="#fff" stroke-width="13">${[54,82,110,138,166].map(y=>`<path d="M26 ${y}H154"/>`).join('')}</g><path d="M26 40V180M154 40V180" stroke="#fff" stroke-width="9"/>`,'MATA-','BURRO','CERCA A 60 M'),
 rali(`<g fill="none" stroke="#fff" stroke-width="13"><path d="M16 78c25-22 50 22 75 0s50 22 75 0M16 118c25-22 50 22 75 0s50 22 75 0M16 158c25-22 50 22 75 0s50 22 75 0"/></g>`,'RIO SECO','','AREIA FOFA'),
 rali(seta('M132 180V92C132 62 104 58 96 78L78 140')+ponta(72,152,197),'COTOVELO','','ESQUERDA 1'),
 `<rect width="512" height="256" fill="#5a3f2b"/>${[0,1,2,3].map(i=>`<rect x="0" y="${i*64+2}" width="512" height="60" fill="${['#76553a','#6d4d34','#7a583c','#6a4a32'][i]}"/>`).join('')}<text x="256" y="122" text-anchor="middle" font-size="88" font-weight="900" fill="#efe0c4" textLength="450" lengthAdjust="spacingAndGlyphs">POEIRA ALTA</text><text x="256" y="196" text-anchor="middle" font-size="44" font-weight="800" fill="#e0b878" letter-spacing="3">FIM DO DESFILADEIRO</text>`,
 `<rect width="512" height="256" fill="#17120c"/><rect x="10" y="10" width="492" height="236" fill="#e7a51d"/><text x="256" y="112" text-anchor="middle" font-size="92" font-weight="900" fill="#17120c" letter-spacing="-1">CANGATU</text><text x="256" y="206" text-anchor="middle" font-size="76" font-weight="800" fill="#17120c">próximos 8 km</text>`
]
;(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:2048,height:768}})
await p.setContent(`<body style="margin:0;background:transparent">${C.map((c,i)=>`<svg width="512" height="256" viewBox="0 0 512 256" style="position:absolute;left:${i%4*512}px;top:${(i>>2)*256}px;font-family:Inter Display,Inter,sans-serif">${c}</svg>`).join('')}</body>`)
await p.evaluate(()=>{for(const t of document.querySelectorAll('text')){const b=t.getBBox(),meio=t.getAttribute('text-anchor')==='middle',cabe=meio?462:290;if(b.width>cabe){const k=cabe/b.width,x=+t.getAttribute('x'),y=+t.getAttribute('y');t.setAttribute('transform',`translate(${x} ${y}) scale(${k} ${Math.max(k,.82)}) translate(${-x} ${-y})`)}}})
await p.screenshot({path:process.argv[2],omitBackground:true});await b.close()})()
