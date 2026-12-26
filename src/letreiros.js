// Os carros do trânsito vêm da base com marca e placa em relevo na lataria. Aqui saem os nomes de lá e entram
// os nossos: cada modelo leva o nome de um instrumento de desenho e uma placa que não existe em lugar nenhum.
import * as T from 'three'

// Traços em uma malha de 4 por 6, com os cantos chanfrados de letra de emblema.
const TRACOS={
  A:['0,0 0,4 1,6 3,6 4,4 4,0','0,2.4 4,2.4'],B:['0,0 0,6 3.2,6 4,5.2 4,4 3.2,3.1 0,3.1','3.2,3.1 4,2.3 4,.8 3.2,0 0,0'],
  C:['4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1'],D:['0,0 0,6 2.8,6 4,4.8 4,1.2 2.8,0 0,0'],E:['4,6 0,6 0,0 4,0','0,3 3.2,3'],
  G:['4,5 3,6 1,6 0,5 0,1 1,0 4,0 4,2.8 2.2,2.8'],I:['2,0 2,6'],L:['0,6 0,0 4,0'],M:['0,0 0,6 2,3 4,6 4,0'],N:['0,0 0,6 4,0 4,6'],
  O:['1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0'],P:['0,0 0,6 3,6 4,5 4,3.7 3,2.7 0,2.7'],Q:['1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0','2.6,1.4 4.2,-.3'],
  R:['0,0 0,6 3,6 4,5 4,3.7 3,2.8 0,2.8','2.2,2.8 4,0'],S:['4,5.2 3.2,6 .8,6 0,5.2 0,3.8 .8,3.1 3.2,3.1 4,2.3 4,.8 3.2,0 .8,0 0,.8'],
  T:['0,6 4,6','2,6 2,0'],U:['0,6 0,1 1,0 3,0 4,1 4,6'],V:['0,6 2,0 4,6'],
  0:['1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0','.6,.6 3.4,5.4'],1:['.8,4.8 2.2,6 2.2,0'],2:['0,5 1,6 3,6 4,5 4,3.8 0,0 4,0']
}
for(const k in TRACOS)TRACOS[k]=TRACOS[k].map(t=>t.split(' ').map(p=>p.split(',').map(Number)))

// apaga: caixas [material, x mínimo, x máximo, y mínimo, y máximo, ponta]. escreve: [texto, x, y, altura, largura, traço, material, ponta]
const placa=(texto,y,ponta,h,w)=>[texto,0,y,h,w,h*.12,3,ponta]
const FICHAS=[
  {apaga:[[3,-.206,.206,.342,.431,1],[11,-.28,.28,.657,.701,1],[15,-.18,.06,.54,.586,1],[11,.06,.18,.54,.586,1]],
   escreve:[['TRENA',0,.679,.024,.46,.0052,11,1],placa('TRE1P1',.386,1,.070,.37)]},
  {apaga:[[3,-.206,.206,.360,.449,1],[11,-.25,.25,.525,.708,1],[16,.09,.182,.525,.58,1]],
   escreve:[['PRUMO',0,.689,.024,.42,.0052,11,1],placa('PRU1P1',.404,1,.070,.37)]},
  {apaga:[[3,-.206,.206,.297,.386,1],[11,-.27,.27,.658,.702,1],[4,-.17,.075,.608,.645,1],[13,.07,.156,.608,.645,1]],
   escreve:[['NIVEL',0,.681,.026,.46,.0056,11,1],placa('NIV1P1',.341,1,.070,.37)]},
  {apaga:[[3,-.204,.204,.379,.476,1],[3,-.154,.154,.349,.429,-1],[5,-.156,.156,.646,.701,1]],
   escreve:[['REGUA',0,.674,.034,.33,.0062,5,1],placa('REG1P1',.428,1,.076,.36),placa('REG1P1',.389,-1,.060,.27)]},
  {apaga:[[3,-.204,.204,.411,.503,1],[3,-.154,.154,.388,.464,-1],[5,-.205,.205,.708,.768,1],[5,.50,.63,.58,.65,1],[7,.50,.63,.58,.65,1]],
   escreve:[['ESQUADRO',0,.737,.032,.47,.0060,5,1],placa('ESQ1P1',.457,1,.076,.36),placa('ESQ1P1',.426,-1,.060,.27)]},
  {apaga:[[3,-.204,.204,.426,.523,1],[3,-.154,.154,.358,.438,-1],[5,.272,.451,.830,.878,1]],
   escreve:[['BITOLA',.361,.854,.030,.19,.0050,5,1],placa('BIT1P1',.475,1,.076,.36),placa('BIT1P1',.398,-1,.060,.27)]}
]

function traca(texto,x,y,h,w,g,ponta,poe){
  const passo=w/(texto.length-1+.72),larg=passo*.72
  for(let k=0;k<texto.length;k++){
    const x0=x-w/2+k*passo
    for(const linha of TRACOS[texto[k]]??[]){
      const P=linha.map(([a,b])=>[(x0+a/4*larg-x)*ponta+x,y+(b/6-.5)*h])
      for(let i=0;i+1<P.length;i++){
        const [ax,ay]=P[i],[bx,by]=P[i+1],n=Math.hypot(bx-ax,by-ay)||1,tx=(bx-ax)/n*g/2,ty=(by-ay)/n*g/2
        // Cada traço passa meio traço da ponta, assim os cantos fecham.
        poe([ax-tx-ty,ay-ty+tx],[bx+tx-ty,by+ty+tx],[bx+tx+ty,by+ty-tx],[ax-tx+ty,ay-ty-tx])
      }
    }
  }
}

export function rebatiza(corpo,modelo){
  const ficha=FICHAS[modelo]
  if(!ficha)return corpo
  const p=corpo.attributes.position.array,nm=corpo.attributes.normal.array,f=corpo.attributes.finish.array,idx=corpo.index.array
  const fica=[],tirou=ficha.apaga.map(()=>[])
  for(let t=0;t<idx.length;t+=3){
    const a=idx[t],b=idx[t+1],c=idx[t+2]
    let achou=-1
    for(let q=0;q<ficha.apaga.length&&achou<0;q++){
      const [m,x0,x1,y0,y1,ponta]=ficha.apaga[q]
      if([a,b,c].every(i=>f[2*i]===m&&p[3*i]>x0&&p[3*i]<x1&&p[3*i+1]>y0&&p[3*i+1]<y1&&p[3*i+2]*ponta>1.9))achou=q
    }
    if(achou<0)fica.push(a,b,c)
    else tirou[achou].push(a,b,c)
  }
  const pos=[],nor=[],fin=[],n0=p.length/3
  for(const [texto,x,y,h,w,g,mat,ponta] of ficha.escreve){
    // A letra nova assenta na mesma chapa da antiga: a profundidade vem dos vértices que saíram ali perto.
    let q=-1,melhor=9
    ficha.apaga.forEach((c,i)=>{const e=Math.abs((c[3]+c[4])/2-y)+Math.abs((c[1]+c[2])/2-x)*.2+(c[5]===ponta?0:9)+(c[0]===mat?0:.05);if(tirou[i].length&&e<melhor){melhor=e;q=i}})
    if(q<0)continue
    const base=tirou[q]
    let ny=0,nz=0
    for(const i of base){ny+=nm[3*i+1];nz+=nm[3*i+2]}
    const nl=Math.hypot(ny,nz)||1;ny=ny/nl*32700;nz=nz/nl*32700
    const fundo=(u,v)=>{
      let soma=0,peso=0
      for(const i of base){const d=(p[3*i]-u)**2+4*(p[3*i+1]-v)**2+2e-5,k=1/(d*d);soma+=p[3*i+2]*k;peso+=k}
      return soma/peso+.0006*ponta
    }
    traca(texto,x,y,h,w,g,ponta,(...cantos)=>{
      const k=n0+pos.length/3
      for(const [u,v] of cantos){pos.push(u,v,fundo(u,v));nor.push(0,ny,nz);fin.push(mat,255)}
      // Frente da face para fora, como no resto da lataria.
      const [o,q1,q2]=cantos,frente=((q1[0]-o[0])*(q2[1]-o[1])-(q1[1]-o[1])*(q2[0]-o[0]))*nz>0
      fica.push(...(frente?[k,k+1,k+2,k,k+2,k+3]:[k,k+2,k+1,k,k+3,k+2]))
    })
  }
  const g=new T.BufferGeometry(),P=new Float32Array(p.length+pos.length),N=new Int16Array(P.length),F=new Uint8Array(P.length/3*2)
  P.set(p);P.set(pos,p.length);N.set(nm);N.set(nor,nm.length);F.set(f);F.set(fin,f.length)
  g.setAttribute('position',new T.BufferAttribute(P,3))
  g.setAttribute('normal',new T.BufferAttribute(N,3,true))
  g.setAttribute('finish',new T.BufferAttribute(F,2))
  g.setIndex(new T.BufferAttribute(new Uint32Array(fica),1))
  g.computeBoundingSphere()
  return g
}
