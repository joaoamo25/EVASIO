// Usa todas as peças de uma vez. Serve de exemplo pra quem vai fazer mapa novo.
import {Vector3 as V} from 'three'
import {noise,smooth,random} from '../../route.js'
import {ACAB,Malha,cada,carregaImagens,criaCidade,criaEspalhador,criaLetreiros,criaLuzes,criaPista,criaPostes,criaTerreno,materialPadrao,montaMundo,perfis,poeHorizonte,quarteiroes} from '../pecas/monta.js'

const CIDADE=2050 // até aqui é avenida
function arvore(acaso,simples){
  const m=new Malha(),v=(x,y,z)=>new V(x,y,z)
  m.tubo(v(0,0,0),v(.15,2.6,0),.17,.10,[.24,.18,.13],{t:ACAB.MADEIRA,lados:simples?4:6,tampa:false})
  if(simples)m.bolota(0,4.1,0,1.75,1.7,1.75,[.15,.22,.08],acaso,{t:ACAB.FOLHA,aspero:.2,detalhe:1})
  else for(let i=0;i<4;i++){
    const g=i/4*6.283+acaso()
    m.folhagem(Math.cos(g)*.8,3.7+i*.28,Math.sin(g)*.8,1.25,1.05,1.25,34,1.05,[.18,.27,.10],acaso)
  }
  return m.geometria(true)
}
export async function monta(ctx){
  const {u}=ctx
  const [im,placas]=await Promise.all([
    carregaImagens({fachada:'fachadas_nova_york.webp',fachadaLuz:'fachadas_nova_york_luz.webp',vitrine:'vitrines_nova_york.webp',vitrineLuz:'vitrines_nova_york_luz.webp'}),
    carregaImagens({paineis:'paineis_toquio.webp'})
  ])
  const ceu=await poeHorizonte(ctx,'horizonte_nova_york.webp',{repete:3,luz:.55,nevoa:.25})

  const terreno=criaTerreno(ctx,{
    mar:true,mesa:5,rampa:30,
    altura(x,z,q){
      if(!q)return -14
      const cidade=1-smooth(CIDADE-60,CIDADE+200,q.d)
      // Costa: à esquerda desce pro mar, à direita sobe o morro.
      const morro=q.y+Math.max(0,q.borda-6)*.34*(.65+.5*noise(x*.006,z*.006))+6*noise(x*.021,z*.021)
      const praia=q.y-Math.max(0,q.borda-8)*.20+1.5*noise(x*.03,z*.03)
      const solto=q.l>0?Math.min(morro,120+20*noise(x*.004,z*.004)):Math.max(-16,praia)
      return solto+(q.y-.3-solto)*cidade
    },
    cores:{corA:[.13,.17,.07],corB:[.22,.24,.10],corC:[.27,.24,.15]}
  })
  const pista=criaPista(ctx,{
    centro:'dupla',corCentro:'amarela',
    esquerda:d=>d<CIDADE?[perfis.calcada({larg:4})]:[perfis.mureta()],
    direita:d=>d<CIDADE?[perfis.calcada({larg:4})]:[perfis.guia(),perfis.acostamento()]
  })
  const cidade=criaCidade(ctx,{
    imagens:im,andares:[4,4,6,4],
    predios(i,acaso,poe){
      quarteiroes(i,poe,{ate:CIDADE-40,recuo:4,alt:[16,64]})
      // Segunda fila, mais alta, só pra encher o céu.
      quarteiroes(i,poe,{ate:CIDADE-40,recuo:34,alt:[45,130],lote:[24,40],prof:[26,34],vitrine:false,semente:77,fachadas:[1,2]})
    }
  })
  const letreiros=criaLetreiros(ctx,{
    imagem:placas.paineis,colunas:8,cores:[[1,.45,.7],[1,.35,.2],[.4,.6,1],[1,.6,.25],[.7,.4,1],[.4,1,.6],[1,.8,.5],[1,.75,.2]],
    semeia(i,acaso,poe,d0){
      cada(d0,d0+80,27,(d,k)=>{if(d>40&&d<CIDADE-60)poe({d,lado:k%2?1:-1,recuo:3.2,y:5.2+acaso()*4,larg:1.25,alt:5,cela:Math.floor(acaso()*8),giro:90})})
    }
  })
  const postes=criaPostes(ctx,{cada:34,lado:'ambos',onde:d=>d<CIDADE+500})
  const luzes=criaLuzes(ctx,{fontes:i=>[...postes.fontes(i),...letreiros.fontes(i)]})

  const folha=materialPadrao(u,{vento:1}),acaso=random(3),pedra=new Malha()
  pedra.bolota(0,.3,0,.9,.6,.8,[.42,.40,.37],acaso,{t:ACAB.CONCRETO,aspero:.3})
  const mato=criaEspalhador(ctx,{
    chao:terreno,
    tipos:{
      arvore:{max:900,niveis:[{geo:arvore(acaso),mat:folha,ate:110,sombra:arvore(acaso,true)},{geo:arvore(acaso,true),mat:folha,ate:520}]},
      pedra:{max:300,niveis:[{geo:pedra.geometria(true),mat:folha,ate:160}]}
    },
    semeia(i,acaso,poe,d0){
      for(let k=0;k<46;k++){
        const d=d0+acaso()*80,l=16+acaso()**1.5*170
        if(d>CIDADE+60)poe('arvore',{d,l,escala:1.1+acaso()*1.1,tinta:[.85+acaso()*.3,.85+acaso()*.3,.85+acaso()*.2]})
        else if(d<CIDADE-40&&k<5)poe('arvore',{d:d0+k*16,l:(k%2?1:-1)*9.6,escala:.85})
      }
      if(d0>CIDADE+60)for(let k=0;k<14;k++)poe('pedra',{d:d0+acaso()*80,l:(acaso()<.5?-1:1)*(11+acaso()*24),escala:.5+acaso()*1.4})
    }
  })
  return montaMundo(ctx,[terreno,pista,cidade,letreiros,postes,luzes,mato,ceu])
}
