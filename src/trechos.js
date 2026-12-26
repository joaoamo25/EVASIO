// Trechos gravados de motor: public/som/<carro>.bin, só o do carro escolhido. Quem corta é tools/som/corta.py.
// O arquivo: tamanho do cabeçalho (4 bytes), JSON, tabela de ciclos, som em ADPCM de 4 bits. Um ciclo são duas voltas
// do motor; a tabela diz onde cada um começa, quanto dura e quanto pesa, do giro mais baixo ao mais alto.
const SALTO=[-1,-1,-1,-1,2,4,6,8]
const DEGRAU=[]
for(let i=0,v=7;i<89;i++){DEGRAU.push(Math.min(32767,Math.round(v)));v*=1.1}
export function adpcm(bytes,n){
  const y=new Float32Array(n+2)
  let v=0,k=0
  for(let i=0;i<n;i++){
    const c=bytes[i>>1]>>(i&1?4:0)&15,d=DEGRAU[k]
    let s=d>>3
    if(c&4)s+=d
    if(c&2)s+=d>>1
    if(c&1)s+=d>>2
    v=Math.max(-32768,Math.min(32767,c&8?v-s:v+s))
    k=Math.max(0,Math.min(88,k+SALTO[c&7]))
    y[i]=v/32768
  }
  return y
}
export function abreTrechos(buf,motor){
  const tam=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,tam)))
  let p=4+tam
  const f=n=>{const a=new Float32Array(buf.slice(p,p+4*n));p+=4*n;return a}
  const at=f(h.ciclos),len=f(h.ciclos),gain=f(h.ciclos),giro=f(h.ciclos)
  // Para cada giro, os ciclos mais parecidos (pelo menos cinco): sorteia entre eles para nenhum se repetir em fila.
  const span=[],find=[]
  for(const parte of h.partes){
    if(!parte){span.push(null);find.push(null);continue}
    const [de,ate]=parte,lo=giro[de],hi=Math.max(lo*1.001,giro[ate]),t=new Uint16Array(128)
    for(let b=0;b<64;b++){
      const alvo=lo+(hi-lo)*b/63
      let a=de
      while(a<ate&&giro[a]<alvo)a++
      let z=a
      while(z-a<Math.min(4,ate-de)||z<ate&&giro[z+1]<alvo*1.02&&z-a<12||a>de&&giro[a-1]>alvo*.98&&z-a<12){
        if(a>de&&(z>=ate||alvo-giro[a-1]<giro[z+1]-alvo))a--
        else if(z<ate)z++
        else break
      }
      t[b]=a;t[64+b]=z
    }
    span.push([lo,hi]);find.push(t)
  }
  return {id:motor,data:adpcm(new Uint8Array(buf,p),h.amostras),at,len,gain,find,span,duck:h.cede,level:h.nivel}
}
