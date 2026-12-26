// Pacote de modelos: um gzip com cabeçalho JSON e, pra cada arquivo, a receita que devolve os bytes originais.
// A receita só troca a ordem dos bytes pra comprimir melhor. O que sai daqui é idêntico ao arquivo de origem
// (só o vértice inicial de um triângulo pode girar, sem mudar o desenho). O lado que grava fica em tools/pacotes.mjs.
export const MAGIA=0x31474e46 // FNG1
const dez=v=>v>>>1^-(v&1)

// Malha de índices no formato do meshoptimizer (MIT, Arseny Kapoulkine). Decodificador de referência, enxuto.
function indices(out,n,src){
  let code=1,data=1+n/3,next=0,last=0,eo=0,vo=0
  const aux=src.length-16,edge=new Uint32Array(32),vert=new Uint32Array(16)
  const leb=()=>{let v=0;for(let i=0;;i+=7){const b=src[data++];v|=(b&127)<<i;if(b<128)return v}}
  const pv=v=>{vert[vo]=v;vo=vo+1&15},pe=(a,b)=>{edge[eo]=a;edge[eo+1]=b;eo=eo+2&31},near=()=>last+=dez(leb())
  for(let i=0;i<n;i+=3){
    const c0=src[code++],p=c0>>>4,q=c0&15
    let a,b,c
    if(p<15){
      const at=eo-2-2*p&31
      a=edge[at];b=edge[at+1]
      if(q===0)pv(c=next++)
      else if(q<13)c=vert[vo-1-q&15]
      else pv(c=q===13?--last:q===14?++last:near())
      pe(c,b);pe(a,c)
    }else{
      let z,w
      if(q<14){const e=src[aux+q];z=e>>>4;w=e&15;a=next++}
      else{const e=src[data++];if(!e)next=0;z=e>>>4;w=e&15;a=q===14?next++:near()}
      b=z===0?next++:z===15&&q>13?near():vert[vo-z&15]
      c=w===0?next++:w===15&&q>13?near():vert[vo-w&15]
      pv(a);if(z===0||z===15&&q>13)pv(b);if(w===0||w===15&&q>13)pv(c)
      pe(b,a);pe(c,b);pe(a,c)
    }
    out[i]=a;out[i+1]=b;out[i+2]=c
  }
}
// Receita: [tipo, começo, quantos, passo, bytes por número, canais, tamanho gravado]
// 0 cópia. 1 planos de bytes. 2 planos com diferença do anterior. 3 malha de índices.
export function monta(src,size,receita){
  const out=new Uint8Array(size)
  let at=0
  for(const [tipo,ini,n,passo,el,canais,len] of receita){
    const s=src.subarray(at,at+=len)
    if(tipo===0){out.set(s,ini);continue}
    if(tipo===3){
      const t=new (el===2?Uint16Array:Uint32Array)(n)
      indices(t,n,s);out.set(new Uint8Array(t.buffer),ini);continue
    }
    for(let c=0,k=0;c<canais;c++,k+=n*el){
      let o=ini+c*el,v=0
      if(el===1)for(let i=0;i<n;i++,o+=passo)out[o]=tipo===1?s[k+i]:v=v+dez(s[k+i])
      else if(el===2)for(let i=0;i<n;i++,o+=passo){
        const x=s[k+i]|s[k+n+i]<<8
        v=tipo===1?x:v+dez(x);out[o]=v;out[o+1]=v>>8
      }else for(let i=0;i<n;i++,o+=passo){
        const x=s[k+i]|s[k+n+i]<<8|s[k+2*n+i]<<16|s[k+3*n+i]<<24
        v=tipo===1?x:v+dez(x)|0;out[o]=v;out[o+1]=v>>8;out[o+2]=v>>16;out[o+3]=v>>24
      }
    }
  }
  return out
}
export function abre(buffer){
  const dv=new DataView(buffer)
  if(dv.getUint32(0,true)!==MAGIA)throw Error('Pacote de modelos inválido')
  const n=dv.getUint32(4,true),dados=new Uint8Array(buffer,8+n)
  return {files:JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,n))),dados}
}
