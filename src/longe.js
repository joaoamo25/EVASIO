// O que fica depois do túnel não entra no download da FUGA. Mesma interface, sem conteúdo.
import * as T from 'three'
export const nada=()=>{const root=new T.Group();root.visible=false;return {root,update(){}}}
export const loadStella=nada,loadObservatory=nada,loadTiming=nada,loadCrinale=nada
export const loadFunivia=nada
export function loadCockpit(){
  const c=nada()
  return Object.assign(c,{repair(){},impact(){},reflect(){},moveEye(){},pivot:new T.Vector3(),selector:new T.Vector3(),sunMap:{update(){},scene:new T.Scene()}})
}
