// Gera baixar/EVASIO.html: o jogo inteiro num arquivo só, que abre com dois cliques, sem internet e sem instalar nada.
// Compila de novo num pacote único e embute todo arquivo que a versão do site baixaria. Quem pede arquivo passa por
// asset() (src/asset.js), que aqui responde com um endereço local. Ideia do tools/portable.mjs da base.
import {mkdir,open,readFile,readdir,rename} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import path from 'node:path'
import {build} from 'vite'

const raiz=path.resolve(import.meta.dirname,'..'),obra=path.join(raiz,'temp/baixar'),pasta=path.join(raiz,'baixar'),saida=path.join(pasta,'EVASIO.html')
await build({root:raiz,base:'./',logLevel:'warn',build:{outDir:obra,emptyOutDir:true,assetsInlineLimit:0,cssCodeSplit:false,chunkSizeWarningLimit:1e5,rollupOptions:{output:{format:'iife',inlineDynamicImports:true}}}})
const tipos={'.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff':'font/woff','.woff2':'font/woff2','.txt':'text/plain;charset=utf-8'}
const tipo=f=>tipos[path.extname(f)]||'application/octet-stream'
const le=f=>readFile(path.join(obra,f)),dados=async f=>`data:${tipo(f)};base64,`+(await le(f)).toString('base64')
const todos=(await readdir(obra,{recursive:true,withFileTypes:true})).filter(f=>f.isFile()).map(f=>path.relative(obra,path.join(f.parentPath,f.name)).replaceAll('\\','/')).sort()
let html=(await le('index.html')).toString()
const js=html.match(/<script[^<>]*src="\.\/(assets\/[^"]+\.js)"[^<>]*><\/script>/),estilo=html.match(/<link[^<>]*href="\.\/(assets\/[^"]+\.css)"[^<>]*>/)
if(!js||!estilo)throw Error('A compilação não deixou o código e o estilo onde eu esperava')
if(todos.filter(f=>f.endsWith('.js')).length!==1)throw Error('Sobrou pedaço de código fora do pacote único: '+todos.filter(f=>f.endsWith('.js')))

// Letras dentro do estilo; ícone e capa dentro da página, para aparecerem antes do resto.
let css=(await le(estilo[1])).toString()
for(const [tudo,alvo] of new Map([...css.matchAll(/url\((["']?)([^)"']+)\1\)/g)].filter(m=>!/^(data:|#)/.test(m[2])).map(m=>[m[0],m[2]])))
  css=css.replaceAll(tudo,'url('+await dados(path.posix.normalize(alvo.startsWith('/')?alvo.slice(1):alvo.startsWith('.')?path.posix.join('assets',alvo):alvo))+')')
html=html.replace(js[0],'').replace(estilo[0],()=>'<style>'+css+'</style>').replace(/\s*<link rel="(manifest|modulepreload|preload|apple-touch-icon)"[^>]*>/g,'').replace(/\s*<meta property="og:image"[^>]*>/,'')
for(const m of [...html.matchAll(/(src|srcset|href)="\.\/([^"]+)"/g)])html=html.replace(m[0],`${m[1]}="${await dados(m[2])}"`)
html=html.replace(/<\/body>\s*<\/html>\s*$/,'').trimEnd()

// Cada letra leva 7 bits em vez dos 6 do base64: o arquivo final fica 12% menor. Só três valores não podem ir crus
// no meio de uma página (nulo, retorno e o sinal de menor) e viram letras acentuadas, que ocupam dois bytes.
function sete(b){
  const o=Buffer.allocUnsafe(Math.ceil(b.length*8/7)*2+2);let n=0,ac=0,q=0
  const poe=v=>{if(v===0||v===13||v===60){v+=192;o[n++]=192|v>>6;o[n++]=128|v&63}else o[n++]=v}
  for(let i=0;i<b.length;i++){ac=ac<<8|b[i];q+=8;while(q>=7){q-=7;poe(ac>>q&127)}ac&=(1<<q)-1}
  if(q)poe(ac<<7-q&127)
  return o.subarray(0,n)
}
const dentro=[...todos.filter(f=>!/^(index\.html|manifest\.webmanifest|assets\/.*\.css|icones\/|fontes\/|arte\/compartilhar|surface\/p\/)/.test(f)&&f!==js[1]),js[1]]
await mkdir(pasta,{recursive:true})
const h=await open(saida+'.parte','w'),conta={}
await h.writeFile(html+'\n<!--\n'+(await readFile(path.join(raiz,'public/LICENCAS.txt'),'utf8')).replaceAll('--','- -')+'\n-->\n')
for(const f of dentro){
  let b=await le(f)
  const ext=path.extname(f),z=!/\.(webp|png|jpg|woff2?)$/.test(f)&&!(b[0]===0x1f&&b[1]===0x8b)
  if(z)b=gzipSync(b,{level:9})
  conta[f.split('/')[0]]=(conta[f.split('/')[0]]||0)+b.length
  await h.writeFile(`<script type="application/octet-stream" data-arquivo="${f}" data-tipo="${ext==='.js'?'text/javascript':tipo(f)}"${z?' data-gzip':''} data-n="${b.length}">`)
  await h.writeFile(sete(b));await h.writeFile('</script>\n')
}
await h.writeFile('<script>('+abre.toString()+')()</script>\n</body>\n</html>\n')
const tam=(await h.stat()).size
await h.close();await rename(saida+'.parte',saida)
for(const k in conta)console.log(k.padEnd(10),(conta[k]/1e6).toFixed(1)+' MB')
console.log('baixar/EVASIO.html',(tam/1e6).toFixed(1)+' MB,',dentro.length,'arquivos dentro')

// Roda na máquina de quem baixou: desembrulha um por um, para não dobrar a memória, e liga o jogo.
async function abre(){
  const arquivos=window.__evasioFiles=Object.create(null),tela=document.getElementById('load'),nota=document.getElementById('loadMessage')
  const bytes=(s,n)=>{
    const a=new Uint8Array(n)
    for(let i=0,k=0,ac=0,q=0;k<n;i++){let c=s.charCodeAt(i);if(c>127)c-=192;ac=(ac<<7|c)&32767;q+=7;if(q>7){q-=8;a[k++]=ac>>q}}
    return a
  }
  try{
    if(!('DecompressionStream' in window))throw Error('Este navegador é antigo. Abra no Chrome, Edge ou Firefox atualizado.')
    const nos=[...document.querySelectorAll('script[data-arquivo]')]
    let codigo='',i=0
    for(const n of nos){
      const type=n.dataset.tipo
      let b=new Blob([bytes(n.textContent,+n.dataset.n)],{type})
      n.textContent='';n.remove()
      if('gzip' in n.dataset)b=await new Response(b.stream().pipeThrough(new DecompressionStream('gzip')),{headers:{'Content-Type':type}}).blob()
      if(type==='text/javascript')codigo=await b.text()
      else arquivos[n.dataset.arquivo]=URL.createObjectURL(b)
      tela.style.setProperty('--loaded',.03+.18*++i/nos.length)
      if(i%6===0)await new Promise(r=>setTimeout(r))
    }
    const s=document.createElement('script');s.textContent=codigo;document.body.append(s)
  }catch(e){tela.className='error';nota.textContent='O jogo não conseguiu abrir. '+e.message;console.error(e)}
}
