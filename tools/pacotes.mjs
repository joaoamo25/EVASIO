// Monta os pacotes de modelos de cada mapa: corta o que fica fora do trecho da fuga, reorganiza os bytes
// pra comprimir melhor (sem perda) e confere que cada arquivo volta idêntico.
//   node tools/pacotes.mjs            (EVASIO=pasta do clone, se não for a padrão)
// Quem vai em qual pacote está em tools/pacotes.json. Mapa novo: uma linha lá, com os arquivos em modelos/.
// Os carros da garagem usam a mesma gravação, na hora de compilar o jogo (tools/carros.mjs).
import {readFileSync,writeFileSync,mkdirSync,readdirSync,rmSync,existsSync} from 'node:fs'
import {gzipSync,gunzipSync,inflateSync} from 'node:zlib'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {MAGIA,abre,monta} from '../src/pacote.js'
import {malha} from './malha.mjs'
import {vilaUsa} from '../src/villages.js'

const raiz=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const evasio=path.join(process.env.EVASIO||'./temp','public')
const zig=v=>v<<1^v>>31
const peso=b=>gzipSync(b,{level:1}).length // só pra escolher; o pacote sai no nível 9
const cru=b=>b[0]===31&&b[1]===139?gunzipSync(b):b

// ---- receitas: descrevem os campos de cada formato. campo(ini,n,passo,bytes,canais); idx(ini,n,bytes)
class Forma{
  constructor(b){this.b=b;this.partes=[];this.fim=0}
  resto(ate){if(ate>this.fim)this.partes.push(['c',this.fim,ate-this.fim]);this.fim=ate}
  registro(ini,n,passo,campos){this.resto(ini);for(const [off,el,canais] of campos)this.partes.push(['f',ini+off,n,passo,el,canais]);this.fim=ini+n*passo}
  campo(ini,n,el,canais){this.registro(ini,n,el*canais,[[0,el,canais]])}
  idx(ini,n,el){this.resto(ini);this.partes.push(['i',ini,n,el]);this.fim=ini+n*el}
}
const u32=(b,p)=>b.readUInt32LE(p),u16=(b,p)=>b.readUInt16LE(p)
// Cada leitor devolve o arquivo já cortado pro trecho [de, ate] e a descrição dos campos.
const junta=(...a)=>Buffer.concat(a)
const num32=v=>{const b=Buffer.alloc(4);b.writeUInt32LE(v>>>0);return b}
const leitores={
  car(b){const f=new Forma(b);let p=28;for(let g=0;g<2;g++){const n=u32(b,p),k=u32(b,p+4);p+=8;f.campo(p,n,2,8);p+=n*16;f.idx(p,k,4);p+=k*4}return f},
  'villages.bin'(b,m){
    const usa=m&&vilaUsa(m.de,m.ate),l=[];let p=8,v0=0
    for(let i=0,n=u32(b,4);i<n;i++){
      const nome=b.toString('latin1',p,p+32).split('\0')[0],c=u32(b,p+32),k=u32(b,p+36),len=40+c*18+k*2
      l.push({c,k,v0,fica:!usa||usa.has(nome.replace('.far','')),b:b.subarray(p,p+len)});p+=len;v0+=c
    }
    // Sombra assada das casas: fica só a parte do atlas que as casas usadas leem (com 4 texels de folga).
    const luz=inflateSync(b.subarray(p+12)),larg=u32(b,p+8),mapa=Buffer.from(luz.subarray(v0*4)),usado=new Uint8Array(mapa.length),fica=l.filter(q=>q.fica)
    for(const q of fica)for(let t=0,o=40+q.c*18;t<q.k;t+=3){
      const s=[0,1,2].map(j=>(q.v0+q.b.readUInt16LE(o+2*(t+j)))*4),x=s.map(j=>luz.readUInt16LE(j)/8),y=s.map(j=>luz.readUInt16LE(j+2)/8)
      const x0=Math.max(0,Math.floor(Math.min(...x))-4),x1=Math.min(larg-1,Math.ceil(Math.max(...x))+4)
      for(let r=Math.max(0,Math.floor(Math.min(...y))-4);r<=Math.ceil(Math.max(...y))+4;r++)usado.fill(1,r*larg+x0,r*larg+x1+1)
    }
    for(let i=0;i<mapa.length;i++)if(!usado[i])mapa[i]=255
    const tag=Buffer.from(b.subarray(p,p+12));tag.write('AOM2',0,'latin1')
    const f=new Forma(junta(b.subarray(0,4),num32(fica.length),...fica.map(q=>q.b),tag,...fica.map(q=>luz.subarray(q.v0*4,(q.v0+q.c)*4)),mapa));p=8
    for(const {c,k} of fica){p+=40;f.registro(p,c,18,[[0,2,5],[10,1,8]]);p+=c*18;f.idx(p,k,2);p+=k*2}
    p+=12;const nv=fica.reduce((a,q)=>a+q.c,0);f.campo(p,nv,2,2);p+=nv*4;f.campo(p,mapa.length,1,1)
    return f
  },
  'bridges.bin'(b,m){
    let p=8,n=u32(b,4);const guarda=[]
    for(let i=0;i<n;i++){
      const a=b.readFloatLE(p),e=b.readFloatLE(p+4),v=u32(b,p+44),k=u32(b,p+48),s=u32(b,p+52)
      const len=60+s*12+v*10+k*2+((v+k)&1?2:0)
      if(!m||e>m.de&&a<m.ate)guarda.push([b.subarray(p,p+len),v,k,s]);p+=len
    }
    const f=new Forma(junta(b.subarray(0,4),num32(guarda.length),...guarda.map(g=>g[0])));p=8
    for(const [bl,v,k,s] of guarda){let q=p+60;for(let j=0;j<3;j++){f.planos(q,s);q+=s*4}f.campo(q,v,1,4);q+=v*4;f.campo(q,v,1,4);q+=v*4;f.campo(q,v,2,1);q+=v*2;f.campo(q,k,2,1);p+=bl.length}
    return f
  },
  'tunnels.bin'(b,m){
    let p=8,n=u32(b,4);const guarda=[]
    for(let i=0;i<n;i++){
      const a=u16(b,p),e=u16(b,p+2),v=u32(b,p+4),k=u32(b,p+8),s=u16(b,p+12)
      let len=20+s*12+v*14+k*2;if((p+len)%4)len+=2
      if(!m||e>m.de&&a<m.ate)guarda.push([b.subarray(p,p+len),v,k,s]);p+=len
    }
    const f=new Forma(junta(b.subarray(0,4),num32(guarda.length),...guarda.map(g=>g[0])));p=8
    for(const [bl,v,k,s] of guarda){let q=p+20;for(let j=0;j<3;j++){f.planos(q,s);q+=s*4}f.campo(q,v,1,4);q+=v*4;f.campo(q,v,1,4);q+=v*4;f.campo(q,v,2,2);q+=v*4;f.campo(q,v,2,1);q+=v*2;f.campo(q,k,2,1);p+=bl.length}
    return f
  },
  'lago.bin'(b,m){
    let p=8,n=u32(b,4);const guarda=[]
    for(let i=0;i<n;i++){
      const ini=p,polo=b.readInt32LE(p),partes=u32(b,p+4);p+=8;const l=[]
      for(let j=0;j<partes;j++){const v=u32(b,p),k=u32(b,p+4);l.push([v,k]);p+=8+v*13+k*2}
      // Mesma conta de basin.js: uma placa aparece a menos de 6450 m da câmera.
      if(!m||-polo-m.zMin-320>-6450&&-polo-m.zMax-320<6450)guarda.push([b.subarray(ini,p),l])
    }
    const f=new Forma(junta(b.subarray(0,4),num32(guarda.length),...guarda.map(g=>g[0])));p=8
    for(const [bl,l] of guarda){let q=p+8;for(const [v,k] of l){q+=8;f.campo(q,v,2,3);q+=v*6;f.campo(q,v,1,3);q+=v*3;f.campo(q,v,1,4);q+=v*4;f.idx(q,k,2);q+=k*2}p+=bl.length}
    return f
  },
  'riva.bin'(b,m){
    const h=[1,2,3].map(i=>u32(b,i*4)),l=[];let p=16
    for(const n of h){const s=[];for(let i=0;i<n;i++,p+=72){const d=b.readFloatLE(p+68);if(!m||d>m.de&&d<m.ate)s.push(b.subarray(p,p+72))}l.push(s)}
    const f=new Forma(junta(b.subarray(0,4),...l.map(s=>num32(s.length)),...l.flat()));p=16
    for(const s of l){f.campo(p,s.length,4,18);p+=s.length*72}
    return f
  },
  'pass.bin'(b){const f=new Forma(b);let p=0;for(let g=0;g<11;g++){const n=u32(b,p),k=u32(b,p+4);p+=8;f.campo(p,n,4,12);p+=n*48;f.idx(p,k,4);p+=k*4}return f},
  'falesia.bin':b=>camas(b,16),'pietra.bin':b=>camas(b,12),'argine.bin':b=>camas(b,12),
  'cascata.bin'(b){const f=new Forma(b);let p=4;while(p<b.length){const n=u32(b,p),k=u32(b,p+4);p+=8;f.campo(p,n,4,10);p+=n*40;f.idx(p,k,2);p+=k*2}return f},
  'porto.bin'(b){const f=new Forma(b),n=u32(b,4),k=u32(b,8);f.registro(28,n,20,[[0,2,3],[6,1,10],[16,2,2]]);f.idx(28+n*20,k,2);return f},
  'forte.bin'(b){const f=new Forma(b),j=u32(b,4),d=JSON.parse(b.toString('utf8',8,8+j)),n=d.count;let p=8+j;f.campo(p,n,2,3);p+=n*6;f.campo(p,n,1,4);p+=n*4;f.campo(p,n,1,4);p+=n*4;f.campo(p,n,2,2);p+=n*4;f.idx(p,d.indexCounts[2],2);return f},
  'ivy.bin'(b){const f=new Forma(b),j=u32(b,4),d=JSON.parse(b.toString('utf8',8,8+j)),n=d.vertices;let p=8+j;for(const [el,c] of [[2,3],[2,3],[1,4],[1,4],[1,2]]){f.campo(p,n,el,c);p+=n*el*c}f.campo(p,d.indices,2,1);return f},
  'bosco.bin'(b){const f=new Forma(b);f.campo(12,(b.length-12)/4,1,4);return f},
  'onda.bin'(b){const f=new Forma(b);f.campo(8,(b.length-8)/4,1,4);return f}
}
function camas(b,w){const f=new Forma(b);let p=4;while(p<b.length){const n=u32(b,p),k=u32(b,p+4);p+=8;f.campo(p,n,4,w);p+=n*w*4;f.idx(p,k,2);p+=k*2}return f}
// Números já gravados em planos de bytes (pontes e túneis): só separa.
Forma.prototype.planos=function(ini,n){for(let j=0;j<4;j++)this.campo(ini+j*n,n,1,1)}

// ---- grava uma parte de várias formas e fica com a menor
function planos(b,ini,n,passo,el,canais,dif){
  const o=Buffer.alloc(n*el*canais)
  for(let c=0,k=0;c<canais;c++,k+=n*el){let a=0
    for(let i=0,p=ini+c*el;i<n;i++,p+=passo){
      let x=el===1?b.readInt8(p):el===2?b.readInt16LE(p):b.readInt32LE(p)
      if(dif){const d=el===1?(x-a)<<24>>24:el===2?(x-a)<<16>>16:x-a|0;a=x;x=zig(d)}
      for(let j=0;j<el;j++)o[k+j*n+i]=x>>>8*j&255
    }}
  return o
}
export async function grava(f){
  const {b}=f;f.resto(b.length)
  const receita=[],dados=[]
  const poe=(r,d)=>{receita.push([...r,d.length]);dados.push(d)}
  for(const [t,ini,n,...r] of f.partes){
    if(!n)continue
    if(t==='c'){poe([0,ini,n,0,0,0],b.subarray(ini,ini+n));continue}
    if(t==='i'){
      const [el]=r,o=[[[3,ini,n,0,el,1],malha.grava(b.subarray(ini,ini+n*el),n,el)]]
      for(const dif of [0,1])o.push([[1+dif,ini,n,el,el,1],planos(b,ini,n,el,el,1,dif)])
      poe(...o.sort((x,y)=>peso(x[1])-peso(y[1]))[0]);continue
    }
    // Canal por canal: cada um fica com a forma que comprime mais.
    const [passo,el,canais]=r
    for(let c=0;c<canais;c++){
      const o=[0,1].map(dif=>[[1+dif,ini+c*el,n,passo,el,1],planos(b,ini+c*el,n,passo,el,1,dif)])
      poe(...o.sort((x,y)=>peso(x[1])-peso(y[1]))[0])
    }
  }
  const src=Buffer.concat(dados),volta=monta(src,b.length,receita)
  if(!malha.igual(b,volta,f.partes.filter(p=>p[0]==='i')))throw Error('O pacote não volta igual')
  return {receita,src,size:b.length}
}
export async function pacote(itens){
  const files={},blob=[];let at=0
  for(const [nome,f] of itens){const {receita,src,size}=await grava(f);files[nome]=[at,src.length,size,receita];blob.push(src);at+=src.length}
  const h=Buffer.from(JSON.stringify(files)),z=gzipSync(Buffer.concat([num32(MAGIA),num32(h.length),h,...blob]),{level:9})
  abre(new Uint8Array(gunzipSync(z)).buffer)
  return z
}
export const forma=(nome,b,m)=>{b=cru(b);const l=leitores[nome.endsWith('.car')?'car':nome];return l?l(b,m):palpite(b)}
// Formato que ninguém descreveu (mapa novo): prova os tamanhos de registro mais comuns e fica com o que comprime mais.
function palpite(b){
  let melhor=new Forma(b),menor=peso(b)*.97
  if(b.length>4096)for(const el of [2,4])for(const passo of [2,4,6,8,12,16,20,24,28,32,36,40,48,64])if(passo%el===0){
    const n=Math.floor(b.length/passo),f=new Forma(b),t=peso(Buffer.concat(Array.from({length:passo/el},(_,c)=>planos(b,c*el,n,passo,el,1,1))))
    if(t<menor){menor=t;f.campo(0,n,el,passo/el);melhor=f}
  }
  return melhor
}

// Metade do tamanho, com a mesma média que a placa de vídeo faria no nível seguinte da textura.
function metade(b,cab,camadas){
  const L=512,h=L/2,o=Buffer.alloc(cab+h*h*4*camadas);b.copy(o,0,0,cab);o.writeUInt16LE(h,4);o.writeUInt16LE(h,6)
  for(let k=0;k<camadas;k++)for(let y=0;y<h;y++)for(let x=0;x<h;x++)for(let c=0;c<4;c++){
    const p=cab+((k*L+y*2)*L+x*2)*4+c
    o[cab+((k*h+y)*h+x)*4+c]=b[p]+b[p+4]+b[p+L*4]+b[p+L*4+4]+2>>2
  }
  return o
}
function le(nome){
  if(nome==='surface/bosco-p.bin')return metade(le('surface/bosco.bin'),12,2)
  if(nome==='surface/onda-p.bin')return metade(le('surface/onda.bin'),8,1)
  const nosso=path.join(raiz,'modelos',path.basename(nome))
  return readFileSync(existsSync(nosso)?nosso:path.join(evasio,nome))
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {roadPoint}=await import('../src/route.js')
  const cfg=JSON.parse(readFileSync(path.join(raiz,'tools/pacotes.json'))),lista=[]
  for(const [id,v] of Object.entries(cfg)){
    if(Array.isArray(v)){lista.push([id,v,null]);continue}
    const m={...v,zMin:Infinity,zMax:-Infinity}
    // Onde a câmera pode estar: do começo até a chegada (o trecho sem os 1410 m de vista à frente), com folga.
    for(let d=-60;d<=v.ate-1400;d+=5){const z=roadPoint(d).z;m.zMin=Math.min(m.zMin,z-60);m.zMax=Math.max(m.zMax,z+60)}
    lista.push([id,v.files,m])
  }
  const {createHash}=await import('node:crypto')
  const saida=path.join(raiz,'public/pacote'),index=[];mkdirSync(saida,{recursive:true})
  let T=0,Z=0
  for(const [id,nomes,m] of lista){
    const itens=nomes.map(n=>{const b=le(n);T+=b.length;return [n,forma(path.basename(n).replace('-p.bin','.bin'),b,m)]})
    const z=await pacote(itens),f=id+'-'+createHash('sha256').update(z).digest('hex').slice(0,8)+'.bin';Z+=z.length
    writeFileSync(path.join(saida,f),z);index.push(['./pacote/'+f,nomes]);console.log(id.padEnd(16),(z.length/1e6).toFixed(2),'MB',nomes.length,'arquivos')
  }
  const vale=new Set(index.map(([u])=>path.basename(u)))
  for(const f of readdirSync(saida))if(!vale.has(f))rmSync(path.join(saida,f))
  const h=path.join(raiz,'index.html');let t=readFileSync(h,'utf8').replace(/<script type="application\/json" id="evasio-packs">.*?<\/script>\n?/s,'')
  // O pacote de base já vem descendo enquanto o código chega.
  t=t.replace(/ *<link rel="preload" as="fetch"[^>]*>\n?/,'').replace('</head>',()=>'  <link rel="preload" as="fetch" crossorigin href="'+index[0][0]+'">\n</head>')
  t=t.replace(/ *<script type="module"/,()=>'<script type="application/json" id="evasio-packs">'+JSON.stringify({pacotes:index})+'</script>\n  <script type="module"')
  writeFileSync(h,t);console.log('total',(T/1e6).toFixed(1),'->',(Z/1e6).toFixed(1),'MB')
}
