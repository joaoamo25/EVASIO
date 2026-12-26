// Praia: junta a ilha, a avenida, os hotéis, os coqueiros e a chegada no farol.
import {CHUNK,altitude,curve,heading,noise,pave,random,roadPoint,smooth} from '../../route.js'
import {CAMADA,cada,carregaImagem,criaEspalhador,criaPista,criaTerreno,materialPadrao,montaMundo,poeHorizonte} from '../pecas/monta.js'
import {PASTA,corDoChao,leAltura,ligaTexturas,malhaDeLonge} from './pecas-ilha.js'
import {casa,hotel,materialHotel} from './pecas-hotel.js'
import {coqueiro,copa,galho,materialFolha,nova,touceira} from './pecas-folhas.js'
import {beiraDeMato,calcadao,criaBeira,faixaAoLongo,materialBorda,muroDeJardim,muroDePedra} from './pecas-borda.js'
import {criaOndas,linhaDaAgua} from './pecas-mar.js'
import {banco,cerquinha,espreguicadeira,farol,guardaSol,pedra,pier,piscina,placaDeCurva,poste,postoSalvaVidas,pranchas,veleiro} from './pecas-coisas.js'
import {Vector3 as V} from 'three'

// Trechos, em metros da estrada.
const COMECO=-480 // também aparece no retrovisor da largada
export const HOTEIS=1680,PARQUE=2480,FAROL=5080
const naAvenida=d=>d<HOTEIS,noParque=d=>d>=HOTEIS&&d<PARQUE

export async function monta(ctx){
  const {u}=ctx
  const [relevo,tex,atlas,casca,fachada]=await Promise.all([leAltura(),ligaTexturas(),carregaImagem(PASTA+'folhas.webp',{nitidez:8}),
    carregaImagem(PASTA+'casca.webp',{repete:true}),carregaImagem('fachadas_praia.webp')])
  const [longe,beira]=await Promise.all([malhaDeLonge(ctx,tex),materialBorda(ctx,tex)])

  const ceu=await poeHorizonte(ctx,PASTA+'nuvens.webp',{repete:2,base:-1.2,altura:44.7,nevoa:0})
  const terreno=criaTerreno(ctx,{
    mar:true,mesa:5.2,rampa:9,
    altura:(x,z)=>relevo(x,z),
    // Areia do lado do mar (fora do costão) e lava onde a pista está no alto.
    mascara(x,z,q,y){
      if(!q)return [0,0]
      const alta=smooth(9,17,q.y),mar=q.l<0
      return [mar?(1-alta)*smooth(6,12,q.borda):0,mar?alta*smooth(5,14,q.borda):alta*smooth(2.5,8,q.borda)]
    },
    cores:{raso:[.17,.60,.62]},glsl:corDoChao
  })
  Object.assign(terreno.material.uniforms,tex)

  const pista=criaPista(ctx,{centro:'dupla',corCentro:'amarela',corA:[.408,.392,.372],corB:[.470,.436,.386]})
  // Asfalto seco e gasto de sol: menos mancha e menos trinca que o da serra, só neste mapa.
  for(const [de,para] of [['base+=large*.159+fine*.285;','base+=large*.075+fine*.185;'],['base-=top.a*.131;','base-=top.a*.070;']]){
    if(!pista.material.fragmentShader.includes(de))console.warn('Praia: o asfalto mudou, ajuste perdido: '+de)
    pista.material.fragmentShader=pista.material.fragmentShader.replace(de,para)
  }
  const muro=muroDePedra()
  const borda=criaBeira(ctx,beira,(m,d0,d1)=>{
    faixaAoLongo(m,d0,d1,-1,muro,1.25)
    faixaAoLongo(m,d0,d1,1,d1<=PARQUE?calcadao:beiraDeMato,4)
    if(d1<=HOTEIS&&d0>=COMECO){
      // Muro do jardim em lances, com uma entrada por pedaço.
      const r=random(d0*7+3),e=d0+18+r()*40,c=r()<.5?[.80,.72,.585]:[.86,.82,.74]
      muroDeJardim(m,d0+.3,e,{cor:c});muroDeJardim(m,e+7,d1-.3,{cor:c})
      // Entrada de carro: placa de concreto do passeio até o hotel.
      const q=(d,l,h)=>roadPoint(d,pave(d)+l,h).clone()
      for(const [l0,l1] of [[.3,2.0],[4.02,18]])m.face(q(e+.6,l0,.185),q(e+6.4,l0,.185),q(e+6.4,l1,.19),q(e+.6,l1,.19),[.60,.56,.50],0)
    }
  })

  const acaso=random(41),{mat:folha,sombra}=materialFolha(u,atlas,casca)
  const palma=(op,s)=>[0,1,2].map(k=>coqueiro(random(s),op,k))
  const niveis=([a,b,c])=>[{geo:a,mat:folha,ate:72,camada:3},{geo:b,mat:folha,ate:210,camada:CAMADA.SEM_SOMBRA},{geo:c,mat:folha,ate:1150,camada:CAMADA.LONGE}]
  const moita=(op,n)=>copa(nova(),acaso,{rx:.8,ry:.62,rz:.8,y:.42,...op,n}).geometria()
  const arbusto=(k,op={})=>({max:420,niveis:[{geo:moita({k,...op},26),mat:folha,ate:55,camada:3},{geo:moita({k,...op,tam:(op.tam??1)*1.5},9),mat:folha,ate:260,camada:CAMADA.SEM_SOMBRA}]})
  const arvore=(k,s,n)=>{
    const m=nova(),r=random(s),y=2.1
    galho(m,new V(0,-.2,0),new V(.1,y,.05),.20,.15)
    for(let i=0;i<5;i++){const a=i*1.257+r()*.5,p=new V(Math.cos(a)*1.7,y+1.5+r()*.6,Math.sin(a)*1.7);galho(m,new V(.1,y-.1,.05),p,.11,.05,4);copa(m,r,{x:p.x,y:p.y+.2,z:p.z,rx:1.35,ry:.95,rz:1.35,n,tam:1.35*(n<9?1.5:1),k,mexe:.10})}
    copa(m,r,{y:y+2.3,rx:1.6,ry:1.0,rz:1.6,n,tam:1.4*(n<9?1.5:1),k,mexe:.10})
    return m.geometria()
  }
  const tufo=(k,op)=>touceira(nova(),acaso,{k,...op}).geometria()
  const mato=criaEspalhador(ctx,{
    chao:terreno,semente:311,tras:70,
    tipos:{
      coqA:{max:320,niveis:niveis(palma({alto:10.5,tomba:2.6,rumo:2.6,frondes:28,comp:5.5},5))},
      coqB:{max:320,niveis:niveis(palma({alto:8.2,tomba:1.3,curva:-1,rumo:.9,frondes:26,comp:5.1},8))},
      coqC:{max:320,niveis:niveis(palma({alto:12.6,tomba:3.6,rumo:3.4,frondes:30,comp:5.7},13))},
      naupaca:arbusto(0,{tam:.95}),hibisco:arbusto(1,{tam:1.0}),primavera:arbusto(2,{tam:1.05,rx:1.0,ry:.75}),cerca:arbusto(4,{tam:.9,ry:.6}),croton:arbusto(5,{tam:.9,rx:.6,ry:.55,rz:.6}),
      manga:{max:160,niveis:[{geo:arvore(3,3,15),mat:folha,ate:70,camada:3},{geo:arvore(3,3,5),mat:folha,ate:520,camada:CAMADA.SEM_SOMBRA}]},
      sombreiro:{max:560,niveis:[{geo:arvore(4,9,15),mat:folha,ate:70,camada:3},{geo:arvore(4,9,5),mat:folha,ate:620,camada:CAMADA.SEM_SOMBRA}]},
      capim:{max:900,niveis:[{geo:tufo(6,{larg:.9,alto:.62}),mat:folha,ate:62,camada:CAMADA.SEM_SOMBRA}]},
      seco:{max:900,niveis:[{geo:tufo(7,{larg:.95,alto:.72,tom:[1.05,1,.9]}),mat:folha,ate:75,camada:CAMADA.SEM_SOMBRA}]},
      espada:{max:300,niveis:[{geo:tufo(8,{n:4,larg:1.7,alto:1.35,abre:.35}),mat:folha,ate:90,camada:3}]}
    },
    semeia(i,r,poe,d0){
      const tom=(a=.12)=>{const b=1-a/2+r()*a;return [b*(1+(r()-.5)*.10),b,b*(.94+r()*.10)]}
      const quente=a=>tom(a).map((c,k)=>c*[1.06,.90,.84][k]),palha=()=>tom(.25).map((c,k)=>c*[.80,.86,.82][k])
      const W=d=>pave(d)
      const coq=(d,l,e=1)=>poe(['coqA','coqB','coqC'][Math.floor(r()*3)],{d,l,escala:e*(.84+r()*.30),tinta:quente(.2),afunda:.1})
      const baixo=altitude(d0+40)<13
      // Lado do mar: coqueiros atrás do muro, de dois em dois, e moita rasteira na beira da areia.
      if(baixo)for(let k=0;k<4;k++){
        const d=d0+k*20+r()*9
        if(r()<.80)coq(d,-W(d)-2.4-r()*3.2)
        if(r()<.42)coq(d+2+r()*4,-W(d)-6.5-r()*7,.92)
      }
      const nMoita=baixo?34:22
      for(let k=0;k<nMoita;k++){
        const d=d0+r()*80,l=-W(d)-1.95-r()**1.9*(baixo?6:13)
        if(noise(d*.045,3)>.30)poe('naupaca',{d,l,escala:.85+r()*.85,larg:1.15+r()*.7,tinta:tom(.25)})
      }
      for(let k=0;k<26;k++){const d=d0+r()*80;poe(r()<.55?'seco':'capim',{d,l:-W(d)-1.35-r()**2*7,escala:.6+r()*.65,tinta:palha()})}
      // Pé do muro, na sarjeta de areia.
      for(let k=0;k<7;k++){const d=d0+r()*80;if(noise(d*.11,9)>.5)poe('seco',{d,l:-W(d)-.44,y:roadPoint(d,-W(d)-.4).y+.02,escala:.30+r()*.28,tinta:palha()})}
      const mao=(d,l,nome,op)=>poe(nome,{d,l,y:roadPoint(d,l).y+.14,...op})
      if(naAvenida(d0+40)&&d0>=COMECO){
        for(let k=0;k<4;k++){
          const d=d0+6+k*20+r()*8
          if(r()<.62)mao(d,W(d)+1.15,['coqA','coqB','coqC'][Math.floor(r()*3)],{escala:.82+r()*.26,tinta:tom(.2),giro:r()<.5?1.2+r():-1-r()})
          if(r()<.55)coq(d+5,W(d)+7.5+r()*5,.95)
          if(r()<.34)poe('manga',{d:d+9,l:W(d)+7.6+r()*2.5,escala:.85+r()*.3,tinta:tom()})
          if(r()<.30)poe('sombreiro',{d:d+3,l:W(d)+9+r()*6,escala:1+r()*.5,tinta:tom()})
        }
        for(let k=0;k<12;k++)poe(r()<.75?'cerca':'hibisco',{d:d0+k*6.8+r()*2,l:W(d0+40)+19.5+r()*1.5,escala:1.1+r()*.5,larg:1.3,tinta:tom(.2)})
        // Canteiro na frente e atrás do muro do jardim.
        for(let k=0;k<44;k++){
          const d=d0+k*80/44+r()*1.0,q=noise(d*.07,17),fora=r()<.45
          const nome=q<.38?'cerca':q<.52?'hibisco':q<.60?'primavera':q<.64?'croton':'cerca'
          if(fora){if(q>.36)mao(d,W(d)+4.75,nome,{escala:.46+r()*.22,larg:1.35,tinta:tom(.2)})}
          else poe(nome,{d,l:W(d)+6.5+r()*1.2,escala:1.0+r()*.45,larg:1.35,tinta:tom(.2)})
          if(r()<.18)poe('espada',{d,l:W(d)+6.6+r()*3,escala:.8+r()*.6,tinta:tom()})
        }
      }else if(noParque(d0+40)||d0<COMECO){
        for(let k=0;k<13;k++){const d=d0+r()*80,l=W(d)+8+r()**1.3*110;r()<.5?coq(d,l):poe('sombreiro',{d,l,escala:1.1+r()*1.1,tinta:tom(.2)})}
        for(let k=0;k<4;k++){const d=d0+k*20+r()*9;if(r()<.6)mao(d,W(d)+1.15,'coqB',{escala:.85+r()*.25,tinta:tom()})}
        for(let k=0;k<8;k++)poe(['hibisco','primavera','cerca'][k%3],{d:d0+r()*80,l:W(d0)+6+r()*20,escala:.8+r()*.7,tinta:tom(.2)})
      }else{
        // Encosta: capim seco, moita e árvore baixa subindo o morro.
        for(let k=0;k<70;k++){const d=d0+r()*80,l=W(d)+2.0+r()**2.2*34;if(noise(d*.09,l*.13)>.30)poe(r()<.66?'seco':'capim',{d,l,escala:.8+r()*1.0,tinta:palha()})}
        for(let k=0;k<7;k++)poe('espada',{d:d0+r()*80,l:W(d0)+3.4+r()*16,escala:.7+r()*.8,tinta:tom().map((c,k)=>c*[1.1,1,.95][k])})
        for(let k=0;k<26;k++){const d=d0+r()*80,q=r();poe(q<.55?'cerca':q<.8?'naupaca':'sombreiro',{d,l:W(d)+4.5+r()**1.4*90,escala:.8+r()*1.0,tinta:tom(.25)})}
        if(d0>=4960&&d0<5200)for(let k=0;k<14;k++){const d=d0+r()*80,l=-W(d)-12-r()*62;r()<.35?coq(d,l,.9):poe(r()<.6?'naupaca':'hibisco',{d,l,escala:.8+r()*.9,larg:1.2,tinta:tom(.2)})}
        // Fila de moitas floridas e coqueiros no pé do corte; mais mata em grupos morro acima.
        for(let k=0;k<30;k++){const d=d0+k*80/30+r()*1.6,q=noise(d*.05,31);if(q>.27)poe(q<.56?'cerca':q<.63?'hibisco':q<.69?'primavera':'naupaca',{d,l:W(d)+2.9+r()*1.5,escala:.75+r()*.6,larg:1.3,tinta:tom(.2)})}
        for(let k=0;k<6;k++){const d=d0+k*13.3+r()*7;if(noise(d*.021,47)>.26)coq(d,W(d)+3.6+r()*5.5,.95);if(r()<.7)coq(d+r()*6,W(d)+11+r()**1.4*60)}
        for(let k=0;k<4;k++){const c=d0+r()*80,e=W(c)+12+r()**1.3*85;for(let j=0;j<5;j++)poe(['sombreiro','manga','cerca','naupaca','sombreiro'][j],{d:c+(r()-.5)*15,l:e+(r()-.5)*13,escala:.9+r()*.9,tinta:tom(.22)})}
      }
    }
  })

  const predio=materialHotel(ctx,fachada)
  const H=(s,op,ate=190)=>{const h=hotel(random(s),op);return {max:40,niveis:[{geo:h.perto,mat:predio,ate},{geo:h.longe,mat:predio,ate:1400,camada:CAMADA.SEM_SOMBRA}]}}
  const cidade=criaEspalhador(ctx,{
    chao:terreno,semente:977,frente:1300,tras:140,
    tipos:{
      branco:H(3,{tipo:'branco',baias:7,andares:12}),
      alto:H(4,{tipo:'branco',baias:5,andares:19,parede:[.73,.655,.545],laje:[.83,.765,.67]}),
      creme:H(5,{tipo:'creme',baias:6,andares:9,parede:[.73,.645,.515],laje:[.83,.755,.64]}),
      azul:H(6,{tipo:'azul',baias:6,andares:15,guarda:'vidro'}),
      rosa:H(7,{tipo:'rosa',baias:9,andares:6,guarda:'cheia',parede:[.78,.555,.49],laje:[.86,.79,.73],telhado:true}),
      casa:{max:220,niveis:[{geo:casa(random(8)),mat:predio,ate:700}]}
    },
    semeia(i,r,poe,d0){
      const tom=()=>{const b=.93+r()*.10;return [b,b*(.98+r()*.03),b*(.95+r()*.06)]}
      if(d0>=COMECO&&d0+40<HOTEIS){
        // Um hotel por quarteirão na frente, de lado pra praia, e torres atrás.
        const k=['creme','branco','rosa','azul','branco','creme','alto','rosa'][(i%8+8)%8],d=d0+40
        const deFrente=k==='rosa',meia=deFrente?0:13
        poe(k,{d,l:pave(d)+(deFrente?24:19)+meia+r()*3,giro:deFrente?-Math.PI/2:Math.PI,tinta:tom(),afunda:0})
        const k2=['alto','azul','branco','alto','creme'][Math.floor(r()*5)]
        poe(k2,{d:d0+8+r()*30,l:pave(d)+78+r()*36,giro:r()<.5?Math.PI:-Math.PI/2,tinta:tom(),afunda:0})
        for(let q=0;q<3;q++)poe('casa',{d:d0+r()*80,l:pave(d)+140+r()*220,escala:.9+r()*.5,tinta:tom(),afunda:0})
        if(r()<.5)poe('alto',{d:d0+r()*80,l:pave(d)+170+r()*200,giro:r()*3,tinta:tom(),afunda:0})
      }
      // Casas de encosta: soltas na subida, juntas na vila do farol.
      if(d0>2560&&d0<6600)for(let q=0;q<2;q++)if(r()<(d0>4400?.8:.5))poe('casa',{d:d0+20+q*40+r()*8,l:pave(d0)+(d0>4400?16:23)+r()*30,giro:-Math.PI/2+(r()-.5)*.3,escala:.9+r()*.25,tinta:tom(),afunda:0})
    }
  })
  const agua=linhaDaAgua(relevo),ondas=criaOndas(ctx,agua)
  const liso=materialPadrao(u),r0=random(77),um=(geo,ate,max=120,camada=CAMADA.SOLIDO)=>({max,niveis:[{geo,mat:liso,ate,camada}]})
  const GIRO_PIER=.25,PIER=2130
  const vigia=casa(random(12),{larg:12,fundo:8,parede:[.88,.86,.80],telha:[.50,.20,.14]})
  const coisas=criaEspalhador(ctx,{
    chao:terreno,semente:1213,tras:90,frente:1500,
    tipos:{
      farol:um(farol(),2600,2),pier:um(pier(),1500,2),posto:um(postoSalvaVidas(),700,20),sol:um(guardaSol(),420,260),cadeira:um(espreguicadeira(),190,260),
      prancha:um(pranchas(),260,40),poste:um(poste(),520,90),banco:um(banco(),180,60),curva:um(placaDeCurva(),320,60),
      pedra:{max:700,niveis:[{geo:pedra(r0,2),mat:beira.mat,ate:130},{geo:pedra(r0,1),mat:beira.mat,ate:800,camada:CAMADA.SEM_SOMBRA}]},
      vigia:{max:4,niveis:[{geo:vigia,mat:predio,ate:1200}]},cerquinha:um(cerquinha(),240,80),
      piscina:um(piscina(),300,16),barco:um(veleiro(),2600,12,CAMADA.LONGE)
    },
    semeia(i,r,poe,d0){
      const W=pave(d0+40),meio=d0+40,alta=altitude(meio)>13
      if(meio>-200&&meio<PARQUE)for(const q of [20,60]){const d=d0+q;poe('poste',{d,l:W+.95,y:roadPoint(d,W).y+.12,giro:0,afunda:0})}
      if(!alta&&meio>-400){
        // Guarda-sóis em fileira na areia seca, cada grupo de uma cor.
        const cor=[[1.02,.42,.30],[.35,.78,.90],[1.05,.82,.34],[1,1,.98]][Math.floor(r()*4)],s=agua.em(meio)
        if(r()<.78)for(let k=0;k<9;k++){const d=d0+6+k*7.4+r()*2,l=s+16+(k%2)*5.5+r()*2;if(l<-W-13){poe('sol',{d,l,escala:.95+r()*.15,tinta:cor,tomba:(r()-.5)*.16,afunda:0});if(r()<.8)poe('cadeira',{d:d+.7,l:l-.4,giro:-Math.PI/2+.4*(r()-.5),afunda:.02})}}
        if(((i%5)+5)%5===2)poe('posto',{d:meio,l:s+13,giro:-Math.PI/2,afunda:.1})
        if(((i%4)+4)%4===1)poe('prancha',{d:d0+12,l:-W-6,giro:-1.2,afunda:.05})
      }
      if(meio>0&&meio<PARQUE)for(let k=0;k<2;k++)if(r()<.6)poe('banco',{d:d0+14+k*40,l:W+4.5,y:roadPoint(d0+14+k*40,W+4.5).y+.13,giro:-Math.PI/2,afunda:0})
      if(meio>0&&meio<HOTEIS&&i%2===0)poe('piscina',{d:d0+74,l:W+13.5,giro:Math.PI/2,afunda:0})
      if(alta){
        // Pedras no pé do costão e soltas no corte do morro.
        for(let k=0;k<26;k++){const d=d0+r()*80,l=agua.em(d)+(r()-.35)*16,e=.7+r()**3*3.4;poe('pedra',{d,l,escala:e,larg:.8+r()*.6,tinta:[.8+r()*.4,.8+r()*.35,.8+r()*.3],afunda:.35*e})}
        for(let k=0;k<9;k++){const d=d0+r()*80,e=.35+r()**2*1.5;poe('pedra',{d,l:W+3.2+r()**2*30,escala:e,larg:.8+r()*.6,tinta:[1.25+r()*.4,1.05+r()*.3,.9+r()*.3],afunda:.3*e})}
        if(Math.abs(curve(meio))>.0024){const lado=curve(meio)>0?-1:1;for(let k=0;k<4;k++){const d=d0+10+k*20;poe('curva',{d,l:lado*(W+(lado<0?1.4:1.2)),y:roadPoint(d,lado*W).y+(lado<0?.1:.1),giro:Math.PI+lado*.2,larg:lado<0?-1:1,afunda:0})}}
      }
      if(((i%9)+9)%9===4)poe('barco',{d:meio,l:-W-420-r()*900,y:-.1,giro:r()*6.28,escala:1.2+r()*.6,afunda:0})
      if(FAROL>=d0&&FAROL<d0+80){
        const f=FAROL-8,F=-W-84
        poe('farol',{d:f,l:F,escala:1.25,giro:Math.PI,afunda:0});poe('vigia',{d:f+22,l:F+10,giro:-.5,afunda:0});poe('vigia',{d:f-24,l:F+16,giro:.7,escala:.72,afunda:0})
        // Cerca branca na beira da ponta e caminho até a avenida.
        for(let k=0;k<30;k++)poe('cerquinha',{d:f-44+k*3,l:-W-52,giro:0,afunda:.05})
        for(let k=0;k<13;k++)for(const e of [-45,45])poe('cerquinha',{d:f+e,l:-W-53.5-k*3,giro:Math.PI/2,afunda:.05})
        for(let k=0;k<34;k++){const a=r()*6.283,e=20+r()*26;poe('pedra',{d:f+Math.cos(a)*e*1.5,l:F-6+Math.sin(a)*e,escala:.4+r()*1.2,larg:.8+r()*.5,tinta:[1,.95,.9],afunda:.3})}
      }
      if(PIER>=d0&&PIER<d0+80){const l=agua.em(PIER)+16;poe('pier',{d:PIER,l,y:2.15,giro:Math.PI/2+GIRO_PIER,afunda:0})}
    }
  })
  void CHUNK;void heading;void cada
  return montaMundo(ctx,[terreno,pista,borda,mato,cidade,coisas,longe,ondas,ceu,{solta(){for(const x of [atlas,casca,fachada,sombra])x.dispose()}}],{folhaSombra:sombra})
}
