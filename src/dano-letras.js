// Placa e emblema dos nossos carros quando a traseira amassa. A letra tem muito mais vértice que a chapa onde está
// colada; se cada vértice seguisse a pancada por conta própria, ela afundava na lata. Aqui a placa anda inteira, como
// uma chapa rígida, e cada letra do emblema acompanha o triângulo da lataria que está embaixo dela.
// Conta pura, sem three nem tela: roda também dentro do worker do dano.
const {abs,max,min}=Math
const LETRA=19,EMBLEMA=22                       // materiais (motor.js): letra da placa e cromado do emblema
const DA_PLACA=new Set([2,3,11,19,21])          // suporte, moldura, faixa, letra e bandeira

function caixa(rest,ids,m){
  const v=[],a=[9,9,9],b=[-9,-9,-9]
  for(let i=0;i<ids.length;i+=2){
    const j=i/2*3
    if(ids[i]!==m||!(rest[j+2]>1.2))continue
    v.push(j)
    for(let k=0;k<3;k++){a[k]=min(a[k],rest[j+k]);b[k]=max(b[k],rest[j+k])}
  }
  return v.length>50?{v,a,b}:null
}

// Regressão do deslocamento num plano: a placa entorta junto com a lata, mas não dobra nem embola as letras.
function placa({rest,ids}){
  const c=caixa(rest,ids,LETRA)
  if(!c)return null
  const partes=[],apoio=[]
  for(let i=0;i<ids.length;i+=2){
    const j=i/2*3,x=rest[j],y=rest[j+1],z=rest[j+2]
    if(!DA_PLACA.has(ids[i])||abs(x)>.215||y<c.a[1]-.016||y>c.b[1]+.045||z<c.a[2]-.06||z>c.b[2]+.02)continue
    partes.push(j)
    if(ids[i]!==LETRA)apoio.push(j)
  }
  const n=apoio.length
  if(n<6)return null
  let x=0,y=0,xx=0,yy=0,xy=0
  for(const j of apoio){x+=rest[j]/n;y+=rest[j+1]/n}
  for(const j of apoio){const u=rest[j]-x,v=rest[j+1]-y;xx+=u*u;yy+=v*v;xy+=u*v}
  const det=xx*yy-xy*xy
  if(det<1e-8)return null
  return (a,toca)=>{
    for(let k=0;k<3;k++){
      let s=0,su=0,sv=0
      for(const j of apoio){const d=a[j+k]-rest[j+k];s+=d;su+=d*(rest[j]-x);sv+=d*(rest[j+1]-y)}
      const base=s/n,gu=(su*yy-sv*xy)/det,gv=(sv*xx-su*xy)/det
      for(const j of partes)a[j+k]=rest[j+k]+base+(rest[j]-x)*gu+(rest[j+1]-y)*gv
    }
    for(const j of partes)toca(j/3)
  }
}

// Cada vértice da letra guarda o triângulo de lataria por trás dele e os pesos dos três cantos.
function emblema({rest,ids,idx}){
  const c=caixa(rest,ids,EMBLEMA)
  if(!c)return null
  const chapa=[]
  for(let t=0;t<idx.length;t+=3){
    const p=[idx[t],idx[t+1],idx[t+2]]
    if(p.some(i=>ids[2*i]===EMBLEMA))continue
    const [A,B,C]=p.map(i=>3*i)
    const x0=min(rest[A],rest[B],rest[C]),x1=max(rest[A],rest[B],rest[C]),y0=min(rest[A+1],rest[B+1],rest[C+1]),y1=max(rest[A+1],rest[B+1],rest[C+1])
    if(x1<c.a[0]||x0>c.b[0]||y1<c.a[1]||y0>c.b[1]||max(rest[A+2],rest[B+2],rest[C+2])<c.a[2]-.03)continue
    const area=(rest[B]-rest[A])*(rest[C+1]-rest[A+1])-(rest[C]-rest[A])*(rest[B+1]-rest[A+1])
    if(abs(area)>1e-9)chapa.push({A,B,C,x0,x1,y0,y1,area})
  }
  const presos=[]
  for(const j of c.v){
    const x=rest[j],y=rest[j+1]
    let melhor=null,fora=-9
    for(const t of chapa){
      if(x<t.x0-1e-4||x>t.x1+1e-4||y<t.y0-1e-4||y>t.y1+1e-4)continue
      const {A,B,C}=t
      const b=((x-rest[A])*(rest[C+1]-rest[A+1])-(rest[C]-rest[A])*(y-rest[A+1]))/t.area
      const g=((rest[B]-rest[A])*(y-rest[A+1])-(x-rest[A])*(rest[B+1]-rest[A+1]))/t.area,a=1-b-g
      if(a<-.02||b<-.02||g<-.02)continue
      const z=a*rest[A+2]+b*rest[B+2]+g*rest[C+2]
      // A chapa de fora, mas nada que passe da frente da letra.
      if(z>c.b[2]+.004||z<rest[j+2]-.05||z<=fora)continue
      fora=z;melhor={j,A,B,C,a,b,g}
    }
    if(melhor)presos.push(melhor)
  }
  if(presos.length<c.v.length*.6)return null
  return (a,toca)=>{
    for(const {j,A,B,C,a:p,b:q,g:r} of presos){
      let anda=0
      for(let k=0;k<3;k++){
        const d=p*(a[A+k]-rest[A+k])+q*(a[B+k]-rest[B+k])+r*(a[C+k]-rest[C+k])
        a[j+k]=rest[j+k]+d
        anda=max(anda,abs(d))
      }
      if(anda<1e-6)continue
      a[j+2]+=min(.0025,anda*.05) // folga pra letra que atravessa a quina de uma dobra
      toca(j/3)
    }
  }
}

// Devolve null (carro sem letra nossa) ou a mesma assinatura do ajuste de placa da base em damage-core.js.
export function letrasNaLata(fonte){
  const passos=[placa(fonte),emblema(fonte)].filter(Boolean)
  if(!passos.length)return null
  return (a,touched,indices,changed)=>{
    const toca=i=>{if(!touched[i]){indices[changed++]=i;touched[i]=1}}
    for(const passo of passos)passo(a,toca)
    return changed
  }
}
