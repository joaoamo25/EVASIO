// joga só com um controle de mentira, do carregamento ao recomeço: node testes/com-controle.js [xbox|play|switch|estranho] [cel]
const {pagina,porta}=require('./comum.js'),assert=require('assert/strict')
const ids={xbox:['Xbox 360 Controller (XInput STANDARD GAMEPAD)','standard',17,4],play:['DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)','standard',17,4],switch:['Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)','standard',17,4],estranho:['Controle Estranho (Vendor: 9999 Product: 0001)','',12,2]}
;(async()=>{
  const tipo=process.argv[2]||'xbox',cel=process.argv[3]==='cel',{b,p,erros}=await pagina({...(cel?{largura:844,altura:390,cel}:{largura:640,altura:360}),antes:()=>{
    window.__pad=null;window.__treme=[];window.__copiado=''
    window.poe=(id,mapping,nb,ne)=>{window.__pad={id,mapping,index:0,connected:true,timestamp:0,buttons:Array.from({length:nb},()=>({value:0,pressed:false})),axes:Array(ne).fill(0),vibrationActuator:{playEffect(t,o){window.__treme.push(o);return Promise.resolve('complete')},reset(){return Promise.resolve()}}}}
    window.bt=(i,v)=>{window.__pad.buttons[i]={value:v,pressed:v>.5}}
    window.ex=(i,v)=>{window.__pad.axes[i]=v}
    navigator.getGamepads=()=>[window.__pad,null,null,null]
  }})
  const T=Date.now(),certo=m=>console.log('certo:',m,((Date.now()-T)/1000).toFixed(0)+'s')
  await p.goto('http://127.0.0.1:'+porta+'/?diagnostics=1',{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>window.ready&&document.querySelector('#painel:not([hidden])'),null,{timeout:80000})
  // Aqui não há placa de vídeo: desenhar é desligado para o relógio do jogo andar em tempo real. O resto é o jogo de verdade.
  await p.evaluate(()=>{game.draw=()=>{};game.refine=()=>{};const e=app.fuga;const m=e.show.bind(e);e.show=(...a)=>{m(...a);if(e.estudio)e.estudio.desenha=()=>{if(e.estudio.troca)e.estudio.entra()}}})
  const espera=(f,a)=>p.waitForFunction(f,a,{timeout:12000,polling:30})
  const quadros=n=>p.evaluate(n=>new Promise(r=>{const f=()=>--n<0?r():requestAnimationFrame(f);f()}),n)
  const toca=async i=>{await p.evaluate(i=>bt(i,1),i);await quadros(3);await p.evaluate(i=>bt(i,0),i);await quadros(3)}
  const pg=()=>p.evaluate(()=>app.menu.page),foco=()=>p.evaluate(()=>document.activeElement.dataset?.a)
  const foto=n=>p.screenshot({path:`${__dirname}/k-${tipo}${cel?'-cel':''}-${n}.png`})
  await p.evaluate(a=>poe(...a),ids[tipo]);await quadros(3)
  if(tipo==='estranho'){
    await p.evaluate(()=>app.menu.act('ajustes'));await quadros(2);assert.ok(await p.$('[data-a=ensina]'));await p.evaluate(()=>app.menu.act('ensina'));await quadros(3)
    const eixo=async(i,v)=>{await p.evaluate(([i,v])=>ex(i,v),[i,v]);await quadros(3);await p.evaluate(i=>ex(i,0),i);await quadros(3)}
    await foto('ensina');await eixo(0,1);await eixo(0,-1);await eixo(1,1);await eixo(1,-1);for(const i of [7,6,3,2,1,5,0,9])await toca(i)
    assert.equal(await pg(),'ajustes');certo('ensinou os 12 botões');await p.evaluate(()=>app.menu.show('inicio'));await quadros(3)
    await p.evaluate(()=>{window.B={sim:2,nao:1,rt:7,lt:6,x:3,a:2,rb:5,start:9,baixo:()=>ex(1,1),cima:()=>ex(1,-1),direita:()=>ex(0,1),solta:()=>{ex(0,0);ex(1,0)}}})
  }else await p.evaluate(s=>{window.B={sim:s?1:0,nao:s?0:1,rt:7,lt:6,x:2,a:0,rb:5,start:9,baixo:()=>bt(13,1),cima:()=>bt(12,1),direita:()=>bt(15,1),solta:()=>{for(const i of [12,13,14,15])bt(i,0)}}},tipo==='switch')
  const N=await p.evaluate(()=>{const {sim,nao,rt,lt,x,a,rb,start}=B;return {sim,nao,rt,lt,x,a,rb,start}})
  const dir=async d=>{await p.evaluate(d=>B[d](),d);await quadros(3);await p.evaluate(()=>B.solta());await quadros(3)}
  await toca(N.nao);assert.match(await p.textContent('#aviso'),/Controle/);assert.equal(await p.evaluate(()=>app.input.modo),'controle');certo('avisou que ligou, dicas em modo controle')
  const dica=await p.evaluate(()=>[...document.querySelectorAll('.pe .tc')].map(n=>n.textContent.trim()||'desenho').join(' '));console.log('dicas do rodapé:',dica)
  assert.equal(await foco(),'fugir');await dir('baixo');assert.equal(await foco(),'garagem');await dir('baixo');assert.equal(await foco(),'mapas');await dir('cima');await dir('cima');await dir('cima');assert.equal(await foco(),'ajustes');await dir('baixo');certo('navega a lista e dá a volta')
  await dir('baixo');await toca(N.sim);assert.equal(await pg(),'garagem');const antes=await p.evaluate(()=>app.fuga.vendo.carro);await dir('direita');const novo=await p.evaluate(()=>app.fuga.vendo.carro);assert.notEqual(novo,antes)
  await dir('baixo');assert.equal(await p.evaluate(()=>app.fuga.vendo.cor),1);await espera(c=>app.fuga.estudio.id===c&&!app.fuga.root.classList.contains('carregando'),novo);await toca(N.sim);await espera(()=>app.menu.page==='inicio')
  assert.equal(await p.evaluate(()=>game.vestido),novo);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('fuga-garagem')).carro),novo);certo('garagem: trocou para '+novo+', cor 1, vestiu e guardou')
  await p.evaluate(()=>app.fuga.foca(document.querySelector('[data-a=mapas]')));await toca(N.sim);assert.equal(await pg(),'mapas');await dir('direita');assert.equal(await p.evaluate(()=>app.fuga.vendoMapa),'campo');assert.equal(await p.$('[data-a=correr]:not(.dica)'),null);certo('mapas: Campo trancado só deixa treinar')
  await toca(N.nao);assert.equal(await pg(),'inicio');assert.equal(await p.evaluate(()=>app.fuga.guardado.d.mapa),'praia');certo('voltar não escolhe mapa trancado')
  await p.evaluate(()=>app.fuga.foca(document.querySelector('.forte')));await toca(N.sim);await espera(()=>!app.menu.page);await foto('largada')
  assert.ok(await p.evaluate(()=>document.querySelector('.dicas').classList.contains('in')));certo('começou a corrida com as dicas: '+await p.evaluate(()=>[...document.querySelectorAll('.dicas>span')].map(n=>(n.querySelector('.tc').textContent.trim()||'[desenho]')+' '+n.lastChild.textContent).join(', ')))
  await p.evaluate(i=>bt(i,1),N.rt);await espera(()=>state.kmh>45);certo('acelera')
  await p.evaluate(()=>ex(0,.5));await quadros(6);assert.ok(await p.evaluate(()=>app.input.values.turn>.3));await p.evaluate(()=>ex(0,0));certo('vira no analógico')
  const t0=await p.evaluate(()=>state.chase.turbo);await p.evaluate(i=>bt(i,1),N.x);await espera(()=>state.chase.boosting);await p.waitForTimeout(500);assert.ok(await p.evaluate(()=>state.chase.turbo)<t0+.02);await p.evaluate(i=>bt(i,0),N.x);certo('turbo')
  await p.evaluate(i=>bt(i,1),N.rb);await quadros(5);assert.ok(await p.evaluate(()=>game.look.rear||app.input.values.back===1));await p.evaluate(i=>bt(i,0),N.rb);certo('olha pra trás')
  await p.evaluate(({rt,a})=>{bt(rt,0);bt(a,1)},N);await espera(()=>state.hand>.6);await p.evaluate(i=>bt(i,0),N.a);certo('freio de mão')
  await p.evaluate(i=>bt(i,1),N.lt);const v0=await p.evaluate(()=>state.vel);await p.waitForTimeout(600);assert.ok(await p.evaluate(()=>state.vel)<v0);await p.evaluate(i=>bt(i,0),N.lt);certo('freia')
  console.log('pulsos de vibração:',await p.evaluate(()=>__treme.length))
  if(cel)assert.equal(await p.evaluate(()=>getComputedStyle(document.getElementById('touch')).display),'none')
  await toca(N.start);assert.equal(await pg(),'pause');await toca(N.start);assert.equal(await pg(),null);certo('pausa e volta')
  await p.evaluate(()=>{window.__g=__pad;__pad=null});await espera(()=>app.menu.page==='pause');assert.match(await p.textContent('#painel p'),/desligou/);await foto('caiu');certo('controle caiu: pausou e avisou')
  if(cel)assert.notEqual(await p.evaluate(()=>getComputedStyle(document.getElementById('touch')).display),'none')
  await p.evaluate(()=>{__pad=__g});await quadros(3);await toca(N.nao);assert.equal(await pg(),null);certo('ligou de novo e continuou')
  await p.evaluate(()=>{state.d=5340;state.vel=40;state.l=1.6;state.traffic.forEach(t=>{if(!t.cop)t.active=false})});await p.evaluate(i=>bt(i,1),N.rt);await espera(()=>app.menu.page==='fim');await p.evaluate(i=>bt(i,0),N.rt)
  assert.equal(await p.evaluate(()=>state.chase.ending),'fuga');assert.ok(await p.evaluate(()=>app.fuga.guardado.aberto('campo')));assert.equal(await foco(),'proximo');await foto('fim');certo('escapou, abriu o próximo mapa')
  await dir('direita');assert.equal(await foco(),'denovo');await toca(N.sim);await espera(()=>!app.menu.page);assert.ok(await p.evaluate(()=>state.d<50&&!state.finished));certo('recomeçou só com o controle')
  console.log('erros na página:',erros.length);await b.close()
})().catch(e=>{console.log('FALHOU',e.stack.slice(0,900));process.exit(1)})
