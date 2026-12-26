// Defeitos que só aparecem no navegador.  PORTA=5306 node testes/falhas-tela.js toque|estados|semnada|rede|memoria
// Cada parte leva menos de um minuto. Quase tudo roda com o desenho desligado: aqui o que interessa é a lógica.
const {pagina,porta}=require('./comum.js')
const parte=process.argv[2]||'toque';let ruins=0
const confere=(ok,texto,extra='')=>{console.log((ok?'  ok     ':'  FALHOU ')+texto+(ok?'':'  '+JSON.stringify(extra)));if(!ok)ruins++}
const abre=async(o={})=>{
  const k=await pagina({largura:844,altura:390,cel:true,...o})
  if(o.rota)await o.rota(k.p)
  await k.p.goto(`http://127.0.0.1:${porta}/?diagnostics=1${o.q||''}`,{waitUntil:'domcontentloaded',timeout:40000})
  if(!o.cru){
    await k.p.waitForFunction(()=>window.ready&&document.querySelector('#painel:not([hidden])'),null,{timeout:90000})
    if(!o.desenha)await k.p.evaluate(()=>{game.draw=()=>{};game.refine=()=>{}})
  }
  return k
}
const partes={
  async toque(){
    const {b,ctx,p,erros}=await abre(),cdp=await ctx.newCDPSession(p)
    const dedo=(tipo,...q)=>cdp.send('Input.dispatchTouchEvent',{type:tipo,touchPoints:q.map(q=>({x:q.x,y:q.y,id:q.id,radiusX:8,radiusY:8,force:1}))})
    const meio=(s,id)=>p.evaluate(([s,id])=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,id}},[s,id])
    const ve=()=>p.evaluate(()=>{const {turn,throttle,brake,boost}=app.input.values;return {turn:+turn.toFixed(2),throttle,brake,boost,pag:app.menu.page,cam:app.prefs.camera,v:state.vel,t:state.runTime}})
    const espera=ms=>p.waitForTimeout(ms)
    await p.tap('#painel .forte');await p.waitForFunction(()=>!app.menu.page,null,{timeout:30000});await espera(600)
    const gas=await meio('[data-hold=throttle]',0),freio=await meio('[data-hold=brake]',0),volante=await meio('.handSlide',1),turbo=await meio('.nitro',2),pausa=await meio('[data-do=pause]',3),camera=await meio('[data-do=camera]',4)
    const virado={...volante,x:volante.x+volante.w*.35}
    await dedo('touchStart',gas);await espera(1000);let q=await ve();confere(q.throttle===1&&q.v>5,'um dedo acelera',q)
    await dedo('touchStart',volante);await dedo('touchMove',virado);await espera(200);q=await ve();confere(q.throttle===1&&q.turn>.8,'dois dedos: vira sem soltar o acelerador',q)
    await dedo('touchStart',turbo);await espera(200);q=await ve();confere(q.boost===1&&q.throttle===1&&q.turn>.8,'três dedos: turbo junto',q)
    await dedo('touchEnd',turbo);await espera(200);q=await ve();confere(!q.boost&&q.throttle===1,'soltar o turbo não solta o resto',q)
    await dedo('touchMove',{...freio,id:0});await espera(200);q=await ve();confere(q.brake===1&&!q.throttle,'escorregar do acelerador para o freio',q)
    await dedo('touchMove',gas);await dedo('touchMove',{x:-20,y:volante.y,id:1});await espera(200);q=await ve();confere(q.throttle===1&&q.turn<-.8,'dedo que sai da tela continua valendo',q)
    await p.evaluate(()=>dispatchEvent(new Event('resize')));await espera(200);q=await ve();confere(q.throttle===1,'tela muda de tamanho com o dedo no pedal',q)
    await dedo('touchStart',camera);await dedo('touchEnd',camera);await espera(200);q=await ve();confere(q.cam===1,'câmera com dois dedos nos pedais',q)
    await dedo('touchStart',pausa);await dedo('touchEnd',pausa);await espera(300);q=await ve();confere(q.pag==='pause','pausa com dois dedos nos pedais',q)
    await dedo('touchEnd',gas);await dedo('touchEnd',volante);await espera(200)
    await p.tap('#painel .forte');await espera(300);q=await ve();confere(q.pag===null&&!q.throttle,'continuar sem pedal preso',q)
    await dedo('touchStart',{...gas,id:5});await espera(200);await dedo('touchCancel');await espera(200);q=await ve();confere(!q.throttle,'toque cancelado pelo sistema solta o pedal',q)
    await p.evaluate(()=>document.exitFullscreen?.().catch(()=>{}));await espera(600)
    await p.setViewportSize({width:390,height:844});await espera(700);q=await ve();confere(q.pag==='pause','girar para em pé pausa',q)
    await p.tap('#painel .forte');await espera(300);const t=(await ve()).t;await espera(700);q=await ve();confere(q.pag===null&&q.t===t,'em pé o relógio não anda',q)
    await p.setViewportSize({width:844,height:390});await espera(900);q=await ve();confere(q.t>t,'deitado de novo, a fuga segue',q)
    confere(!erros.length,'sem erro na página',erros);await b.close()
  },
  async estados(){
    const {b,p,erros}=await abre({cel:false,largura:640,altura:360})
    const espera=ms=>p.waitForTimeout(ms),pag=()=>p.evaluate(()=>app.menu.page)
    const esconde=v=>p.evaluate(v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))},v)
    const corre=()=>p.evaluate(()=>app.fuga.larga())
    await corre();await p.keyboard.press('Escape');await espera(100);confere(await pag()==='pause','pausa antes da largada');await p.keyboard.press('Escape');await espera(100);confere(await pag()===null,'e volta')
    await p.keyboard.down('KeyW');await espera(4500)
    let r=await p.evaluate(()=>({sirene:app.fuga.siren?.gain.gain.value,d:state.d,cops:state.chase.cops.length}));confere(r.d>20&&r.cops>0,'andou e a polícia veio',r)
    await esconde(true);await espera(300);const t0=await p.evaluate(()=>[state.runTime,app.audio.ac?.state]);confere(await pag()==='pause'&&t0[1]!=='running','aba escondida pausa e cala',t0)
    await esconde(false);await espera(400);confere((await p.evaluate(()=>state.runTime))===t0[0]&&await pag()==='pause','aba de volta espera a pessoa')
    await p.keyboard.press('Escape');await p.keyboard.up('KeyW')
    // placar escondido: a sirene continua sendo atualizada
    await p.keyboard.press('KeyH');await espera(300);r=await p.evaluate(()=>{const a=app.fuga.siren.last;return new Promise(ok=>setTimeout(()=>ok([a,app.fuga.siren.last]),500))});confere(r[1]>r[0],'sirene viva com o placar escondido',r);await p.keyboard.press('KeyH')
    // capotado
    await p.evaluate(()=>{state.vel=30;state.impact(17,1)});await espera(300);await p.keyboard.press('Escape');await espera(200);confere(await pag()==='pause','pausa no meio do capotamento');await p.keyboard.press('Escape');await espera(200)
    // fim: pausa no segundo antes do placar
    for(const como of ['tecla','aba']){
      await corre();await p.evaluate(()=>{state.tick({throttle:1,brake:0,turn:0,hand:0});state.chase.hp=0;state.wrecked=false;state.tick({throttle:1,brake:0,turn:0,hand:0})})
      if(como==='tecla')await p.keyboard.press('Escape');else{await esconde(true);await esconde(false)}
      await espera(200);confere(await pag()==='fim','fim + '+como+' cai no placar, não num Pausado sem saída',await pag())
      await espera(1500);confere(await pag()==='fim','e continua nele')
    }
    // recomeçar 50 vezes pela tela
    const antes=await p.evaluate(()=>[document.querySelectorAll('*').length,game.scene.children.length])
    for(let i=0;i<50;i++)await p.evaluate(i=>{app.restart();const s=state;for(let k=0;k<200+i*8;k++)s.tick({throttle:1,brake:0,turn:i%3?0:.4,hand:0,boost:1});if(i%4===0)s.impact(16,1);if(i%2){app.menu.show('pause');app.menu.close()}},i)
    r=await p.evaluate(()=>[document.querySelectorAll('*').length,game.scene.children.length,state.traffic.filter(t=>t.cop&&!state.chase.cops.includes(t)).length]);confere(Math.abs(r[0]-antes[0])<30&&r[1]-antes[1]<3&&!r[2],'recomeçar 50 vezes não acumula nada',[antes,r])
    confere(!erros.length,'sem erro na página',erros);await b.close()
  },
  async semnada(){
    // Tudo negado: guardar, som, tela cheia, copiar e compartilhar.
    const antes=()=>{
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('negado','SecurityError')}})
      AudioContext.prototype.createStereoPanner=()=>{throw Error('sem som')}
      Element.prototype.requestFullscreen=()=>Promise.reject(TypeError('negado'));screen.orientation.lock=()=>Promise.reject(Error('negado'))
      Object.defineProperty(navigator,'clipboard',{value:undefined});Object.defineProperty(navigator,'share',{value:()=>Promise.reject(new DOMException('negado','NotAllowedError'))});document.execCommand=()=>false
    }
    const {b,p,erros}=await abre({antes})
    await p.tap('#painel .forte');await p.waitForTimeout(900);confere(await p.evaluate(()=>app.menu.page)===null,'larga sem nenhuma permissão')
    await p.evaluate(()=>{for(let i=0;i<600;i++)state.tick({throttle:1,brake:0,turn:0,hand:0});state.chase.hp=0;state.tick({throttle:1,brake:0,turn:0,hand:0})});await p.waitForTimeout(1700)
    await p.tap('[data-a=desafiar]');await p.waitForTimeout(400);const t=await p.evaluate(()=>document.querySelector('.copia textarea')?.value);confere(/EVASIO/.test(t||''),'desafio mostra o texto para copiar à mão',t)
    await p.evaluate(()=>app.fuga.act('som'));await p.evaluate(()=>app.fuga.act('denovo'));await p.waitForTimeout(700);confere(await p.evaluate(()=>app.menu.page)===null,'e recomeça')
    confere(!erros.length,'sem erro na página',erros);await b.close()
  },
  async rede(){
    const ruim=new Set(),ja=new Set();let pisca=false
    const rota=p=>p.route('**/*',r=>{const u=r.request().url();if([...ruim].some(q=>u.includes(q)))return r.abort();if(pisca&&/\/(surface|pacote|carros)\//.test(u)&&!ja.has(u)){ja.add(u);return r.abort()}return r.continue()})
    ruim.add('/surface/')
    const {b,p}=await abre({rota,cru:true,cel:false,largura:640,altura:360})
    await p.waitForSelector('#load .denovo:not([hidden])',{timeout:40000});confere(/internet/.test(await p.textContent('#loadMessage')),'sem textura: recado claro e botão')
    ruim.clear();pisca=true;await p.click('#load .denovo');await p.waitForFunction(()=>window.ready&&document.querySelector('#painel:not([hidden])'),null,{timeout:60000});confere(ja.size>5,'cada arquivo falhou uma vez e o jogo abriu',ja.size);pisca=false
    await p.evaluate(()=>{game.draw=()=>{};game.refine=()=>{}})
    const vai=(mapa,carro='s')=>p.evaluate(([m,c])=>{app.fuga.guardado.d.mapa=m;app.fuga.guardado.d.carro=c;document.getElementById('aviso').textContent='';return app.fuga.larga()},[mapa,carro]).then(()=>p.waitForTimeout(600)).then(()=>p.evaluate(()=>({mapa:mapa().id,mundo:!!game.mundo,coberto:!document.getElementById('load').hidden,pag:app.menu.page,aviso:document.getElementById('aviso').textContent,carro:game.vestido})))
    const casa=await p.evaluate(()=>mapa().id);let r;ruim.add('/mapas/outback/index.js');r=await vai('outback');confere(r.mapa===casa&&r.mundo&&!r.coberto&&r.pag==='inicio'&&r.aviso,'mapa que não chega: avisa e fica onde estava',r)
    ruim.clear();ruim.add('/mapas/novayork/mundo.js');r=await vai('novayork');confere(r.mapa===casa&&r.mundo&&!r.coberto&&r.aviso,'mapa que chega pela metade: devolve o anterior',r)
    ruim.clear();ruim.add('/carros/');r=await vai(casa,'touge');confere(r.carro==='s'&&r.aviso,'carro que não chega: avisa',r)
    ruim.clear();r=await vai('outback','touge');confere(r.mapa==='outback'&&r.carro==='touge'&&r.pag===null,'com a rede de volta, mapa e carro entram',r)
    await b.close()
  },
  async memoria(){
    // Conta texturas e buffers criados e não apagados. Volta ao mesmo mapa e ao mesmo carro tem que dar o mesmo número.
    const antes=()=>{const P=WebGL2RenderingContext.prototype;window.vivo={tex:0,buf:0};for(const [c,d,k] of [['createTexture','deleteTexture','tex'],['createBuffer','deleteBuffer','buf']]){const a=P[c],z=P[d];P[c]=function(){vivo[k]++;return a.call(this)};P[d]=function(o){if(o)vivo[k]--;return z.call(this,o)}}}
    const {b,p,erros}=await abre({antes,cel:false,largura:320,altura:180,q:'&test=1&mapa=campo',cru:true})
    await p.waitForFunction('window.ready',null,{timeout:90000});await p.addScriptTag({path:__dirname+'/piloto.js'})
    const mede=()=>p.evaluate(()=>{fotografa({seg:9});return {...vivo}})
    const passos=(process.argv[3]||'campo,teste,campo,toquio,campo,=touge,=perua,=s').split(','),ja={}
    for(const q of passos){
      if(q[0]==='=')await p.evaluate(id=>{app.fuga.guardado.d.carro=id;return app.veste(id)},q.slice(1));else await p.evaluate(id=>app.trocaMapa(id),q)
      const r=await mede();console.log('        ',q,JSON.stringify(r));(ja[q]??=[]).push(r)
    }
    // A primeira volta cria o que é do jogo inteiro (viatura, carros de reserva); dali em diante não pode crescer.
    for(const q in ja)if(ja[q].length>1){const l=ja[q],u=l.at(-1),a=l.at(-2);confere(u.tex-a.tex<=2&&u.buf-a.buf<=60,q+': volta com o mesmo peso',l)}
    confere(!erros.length,'sem erro na página',erros);await b.close()
  }
}
partes[parte]().then(()=>{console.log(ruins?ruins+' falha(s)':'Tudo certo');process.exit(ruins?1:0)}).catch(e=>{console.log('FALHOU',e.message.slice(0,600));process.exit(1)})
