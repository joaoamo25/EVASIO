// Deserto: rali na terra vermelha. Junta as peças de pecas-*.js. A ficha (estrada, clima, regras) está em index.js.
import {carregaImagens,montaMundo,poeHorizonte} from '../pecas/monta.js'
import {criaChao,sombraVale} from './pecas-chao.js'
import {criaArvores,criaCapim} from './pecas-mato.js'
import {criaPedras} from './pecas-rocha.js'
import {criaCoisas,criaSoltos} from './pecas-coisas.js'
import {criaPoeira} from './pecas-poeira.js'
import {criaFila} from './pecas-fila.js'

export async function monta(ctx){
  const im=await carregaImagens({mato:'./mapas/outback/mato.webp',terra:'./mapas/outback/terra.webp',placas:'./mapas/outback/placas.webp'})
  const ceu=await poeHorizonte(ctx,'horizonte_outback.webp',{repete:3,base:-.9,altura:12.5,nevoa:.50,tom:[.78,.74,.80]})
  const fila=criaFila(ctx.celular?1.6:2.2)
  const {terreno,pista,beira,solo}=criaChao(ctx,im.terra,fila)
  const pedras=criaPedras(ctx,im.terra,solo,terreno)
  const capim=criaCapim(ctx,im.mato,fila);capim.usa(terreno)
  const arvores=criaArvores(ctx,im.mato,solo,terreno)
  const soltos=criaSoltos(ctx,pedras.pedraSolta,solo,terreno)
  // As árvores e as pedras trocam de pedaço em quadros diferentes: metade do serviço de cada vez.
  const e2={},meioPasso={raiz:soltos.raiz,update(e){Object.assign(e2,e);e2.d=e.d+40;soltos.update(e2)},solta(){soltos.solta()}}
  const coisas=criaCoisas(ctx,im,solo)
  const poeira=criaPoeira(ctx,d=>sombraVale(d,0))
  return montaMundo(ctx,[terreno,fila,beira,pista,pedras,capim,arvores,meioPasso,coisas,poeira,ceu,{solta(){for(const k in im)im[k].dispose()}}])
}
