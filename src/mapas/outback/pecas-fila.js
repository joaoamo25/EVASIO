// Monta o cenário aos poucos, em fatias de poucos milissegundos por quadro, pra não dar tranco quando entra um pedaço novo de estrada.
import {CHUNK} from '../../route.js'
// poe(i,grupo,alcance,trabalho): trabalho é um function* que dá yield no meio e devolve os objetos a pôr no grupo do pedaço i.
// Só começa quando o pedaço está a menos de `alcance` metros. Corte de câmera (forca) faz tudo de uma vez.
export function criaFila(ms=2){
  const lista=[]
  const agora=()=>performance.now()
  function acaba(t){
    for(const o of t.r??[]){o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;t.grupo.add(o)}
  }
  return {
    poe(i,grupo,alcance,trabalho){lista.push({i,grupo,alcance,g:trabalho()})},
    update({d,forca}){
      if(!lista.length)return
      const c=d/CHUNK-.5,ate=agora()+(forca?1e9:ms)
      while(agora()<ate){
        let k=-1,melhor=Infinity
        for(let n=lista.length-1;n>=0;n--){
          const t=lista[n]
          if(!t.grupo.parent){t.g.return();lista.splice(n,1);k=-1;melhor=Infinity;n=lista.length;continue} // o pedaço já foi embora
          const dist=Math.abs(t.i-c)*CHUNK
          if(dist<t.alcance&&dist<melhor){melhor=dist;k=n}
        }
        if(k<0)return
        const t=lista[k]
        let r=t.g.next()
        while(!r.done&&agora()<ate)r=t.g.next()
        if(!r.done)return
        t.r=r.value;acaba(t);lista.splice(k,1)
      }
    },
    solta(){lista.length=0}
  }
}
