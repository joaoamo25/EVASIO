// Lado que grava a malha de índices no formato do meshoptimizer (MIT, Arseny Kapoulkine), versão 1.
// Quem lê é indices() em src/pacote.js. Triângulos vizinhos viram 1 byte; o resto é diferença do anterior.
const zig=v=>(v<<1^v>>31)>>>0
function passada(ix,n,tabela,usos){
  const code=Buffer.alloc(1+n/3),extra=[]
  let next=0,last=0,eo=0,vo=0
  const edge=new Int32Array(32).fill(-1),vert=new Int32Array(16).fill(-1)
  const pv=v=>{vert[vo]=v;vo=vo+1&15},pe=(a,b)=>{edge[eo]=a;edge[eo+1]=b;eo=eo+2&31}
  const longe=(l,v)=>{let x=zig(v-last|0);last=v;while(x>127){l.push(x&127|128);x>>>=7}l.push(x)}
  const idade=(v,max)=>{for(let k=0;k<max;k++)if(vert[vo-1-k&15]===v)return k;return -1}
  code[0]=0xe1
  for(let i=0,t=1;i<n;i+=3,t++){
    const T=[ix[i],ix[i+1],ix[i+2]]
    let p=-1,r=0
    for(let k=0;k<15&&p<0;k++)for(let g=0;g<3;g++){const at=eo-2-2*k&31;if(edge[at]===T[g]&&edge[at+1]===T[(g+1)%3]){p=k;r=g;break}}
    if(p>=0){
      const a=T[r],b=T[(r+1)%3],c=T[(r+2)%3],k=idade(c,13)
      let q
      if(c===next){q=0;next++;pv(c)}
      else if(k>=1&&k<=12)q=k
      else{q=c===last-1?13:c===last+1?14:15;if(q===15)longe(extra,c);else last=c;pv(c)}
      code[t]=p<<4|q;pe(c,b);pe(a,c)
    }else{
      const g=[0,1,2].find(g=>T[g]===next)??0,a=T[g],b=T[(g+1)%3],c=T[(g+2)%3],novo=a===next
      const guarda=next
      if(novo)next++
      const casa=v=>{if(v===next){next++;return 0}const k=idade(v,14);return k<0?15:k+1}
      let z=casa(b),w=casa(c)
      // Byte zero com a longe zeraria a contagem de quem lê.
      if(!novo&&!z&&!w){next=guarda;z=w=15}
      const e=z<<4|w,q=novo&&z<15&&w<15?tabela.indexOf(e):-1
      if(novo&&z<15&&w<15)usos[e]=(usos[e]||0)+1
      if(q>=0)code[t]=0xf0|q
      else{
        // Mesmo caso com a novo: só pode ir pela tabela (que sempre tem o zero) ou explícito.
        code[t]=novo?0xfe:0xff;extra.push(e)
        if(!novo)longe(extra,a);if(z===15)longe(extra,b);if(w===15)longe(extra,c)
      }
      pv(a);if(z===0||z===15)pv(b);if(w===0||w===15)pv(c)
      pe(b,a);pe(c,b);pe(a,c)
    }
  }
  return Buffer.concat([code,Buffer.from(extra),Buffer.from([...tabela,0,0])])
}
export const malha={
  grava(bytes,n,el){
    if(n%3)throw Error('Malha sem triângulos inteiros')
    const b=Buffer.from(bytes),ix=el===2?new Uint16Array(n):new Uint32Array(n),usos={}
    for(let i=0;i<n;i++)ix[i]=el===2?b.readUInt16LE(i*2):b.readUInt32LE(i*4)
    passada(ix,n,[0],usos)
    const t=[0,...Object.entries(usos).sort((x,y)=>y[1]-x[1]).map(x=>+x[0]).filter(e=>e)].slice(0,14)
    while(t.length<14)t.push(0)
    return passada(ix,n,t,{})
  },
  // Igual byte a byte fora dos índices; nos índices, mesmo triângulo com o mesmo lado, podendo girar o começo.
  igual(a,b,idx){
    if(a.length!==b.length)return false
    b=Buffer.from(b.buffer,b.byteOffset,b.length)
    let p=0
    for(const [,ini,n,el] of [...idx].sort((x,y)=>x[1]-y[1])){
      if(a.compare(b,p,ini,p,ini))return false
      const r=el===2?(x,i)=>x.readUInt16LE(ini+i*2):(x,i)=>x.readUInt32LE(ini+i*4)
      for(let i=0;i<n;i+=3){
        const A=[r(a,i),r(a,i+1),r(a,i+2)],B=[r(b,i),r(b,i+1),r(b,i+2)]
        if(![0,1,2].some(g=>A[g]===B[0]&&A[(g+1)%3]===B[1]&&A[(g+2)%3]===B[2]))return false
      }
      p=ini+n*el
    }
    return !a.compare(b,p,b.length,p,a.length)
  }
}
