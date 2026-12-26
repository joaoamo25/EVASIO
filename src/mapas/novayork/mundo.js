// Desenho do mapa de Nova York. A planta diz onde fica cada coisa; aqui cada peça só desenha a sua parte.
import {carregaImagens,criaEspalhador,criaLuzes,criaPista,criaPostes,criaTerreno,montaMundo,poeHorizonte} from '../pecas/monta.js'
import {smooth} from '../../route.js'
import {COTA,CRUZA,MARGEM,PONTE,TUNEL,VIADUTO} from './tracado.js'
import {fazPlanta} from './planta.js'
import {criaPredios} from './pecas-predios.js'
import {criaChao} from './pecas-chao.js'
import {tiposDaCidade} from './mobilia.js'
import {criaObras} from './pecas-obras.js'
import {criaBrilhos,criaPaineis,criaRio,criaTaxis,criaVapor} from './pecas-ar.js'

const cruzas=CRUZA.flat()
// Onde tem poste de rua: fora dos cruzamentos, do viaduto e do túnel.
const temPoste=d=>d>VIADUTO[0]&&d<VIADUTO[1]||d>TUNEL[0]-20&&d<TUNEL[1]+14?false:!cruzas.some(c=>Math.abs(d-c)<8)

export async function monta(ctx){
  const im=await carregaImagens({fachada:'fachadas_nova_york.webp',janelas:'./mapas/novayork/janelas.webp',terreo:'./mapas/novayork/terreos.webp',terreoLuz:'./mapas/novayork/terreos_luz.webp'}),{outdoor}=await carregaImagens({outdoor:'outdoors_nova_york.webp'})
  const ceu=await poeHorizonte(ctx,'horizonte_nova_york.webp',{repete:3,luz:.40,nevoa:.52,base:-.6})
  const planta=fazPlanta()
  const terreno=criaTerreno(ctx,{
    mar:true,mesa:1,rampa:6,raio:460,casa:320,niveis:2,perto:planta.perto,
    altura(x,z,q){
      if(!q)return -14
      const beira=smooth(PONTE-60,PONTE-20,q.d)*(1-smooth(MARGEM+10,MARGEM+50,q.d))
      return COTA-.35+(-13-COTA)*beira
    },
    cores:{corA:[.12,.125,.13],corB:[.15,.15,.155],corC:[.13,.13,.13],rochaA:[.18,.18,.18],rochaB:[.26,.25,.24],praia:[.16,.16,.16],raso:[.05,.09,.11]}
  })
  const pista=criaPista(ctx,{borda:null,corA:[.185,.192,.208],corB:[.19,.194,.204]})
  // Asfalto de avenida é mais liso que o da serra: menos grão e menos rachadura no mesmo material.
  pista.material.fragmentShader=pista.material.fragmentShader.replace('base+=large*.159+fine*.285;','base+=large*.10+fine*.12;').replace('base-=top.a*.131;','base-=top.a*.05;')
  const predios=criaPredios(ctx,planta,im)
  const chao=criaChao(ctx,planta)
  const postes=criaPostes(ctx,{cada:32,lado:'ambos',altura:8.8,braco:3.1,recuo:.75,cor:[1,.84,.62],forca:.55,raio:16,aceso:.6,corPoste:[.30,.31,.32],onde:temPoste})
  const obras=criaObras(ctx,planta),vapor=criaVapor(ctx,planta),paineis=criaPaineis(ctx,planta,outdoor)
  const tipos=tiposDaCidade(ctx),taxis=criaTaxis(ctx,tipos.taxi.niveis[0].geo.clone(),tipos.taxi.niveis[0].mat)
  const coisas=criaEspalhador(ctx,{tipos,frente:760,tras:40,semeia:(i,a,poe)=>{for(const o of planta.baldes.get(i)?.coisas??[])if(tipos[o.nome])poe(o.nome,{...o,y:o.y+(o.modelo!=null?taxis.teto(3+o.modelo):0),afunda:0})}})
  const luzes=criaLuzes(ctx,{fontes:i=>[...postes.fontes(i),...(planta.baldes.get(i)?.luzes??[])]})
  return montaMundo(ctx,[terreno,criaRio(ctx,planta),pista,chao,predios,obras,postes,criaBrilhos(ctx,planta),paineis,luzes,coisas,taxis,vapor,ceu])
}
