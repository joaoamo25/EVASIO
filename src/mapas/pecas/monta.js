// Junta as peças e devolve o mundo no formato que o jogo espera. É o fim de quase todo mundo.js.
import * as T from 'three'
export * from './base.js'
export * from './pista.js'
export * from './terreno.js'
export * from './espalha.js'
export * from './luzes.js'
export * from './cidade.js'
export * from './ceu.js'
export * from './imagem.js'
export {Perto} from './perto.js'

// Peça = objeto com qualquer um destes: raiz, noTrecho(i,grupo), configura(view), comeca(e), update(e), agua(e), solta().
export function montaMundo(ctx,pecas,extra={}){
  const p=pecas.filter(Boolean),chama=nome=>arg=>{for(const x of p)x[nome]?.(arg)}
  return {
    pecas:p,
    raizes:p.map(x=>x.raiz).filter(Boolean),
    // Só material que ainda não está em nenhum objeto da cena; o resto o jogo acha sozinho.
    materiais:p.flatMap(x=>x.semObjeto??[]),
    trecho(i){
      const g=new T.Group()
      g.name='Trecho '+i
      for(const x of p)x.noTrecho?.(i,g)
      return g
    },
    configura:chama('configura'),comeca:chama('comeca'),update:chama('update'),agua:chama('agua'),
    solta(){for(const x of p)x.solta?.()},
    ...extra
  }
}
