// Mostra o nível Leve como o celular vê: tela de 844x390, dirigindo. Uma foto por ponto da estrada.
// node testes/leve.cjs <pasta> [qualidade] [metros]
const {chromium}=require(process.env.NODE_PATH&&require('fs').existsSync(process.env.NODE_PATH+'/playwright')?process.env.NODE_PATH+'/playwright':'playwright')
;(async()=>{
  const pasta=process.argv[2],Q=+(process.argv[3]??1);require('fs').mkdirSync(pasta,{recursive:true})
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  const ctx=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2});await ctx.addInitScript(q=>{localStorage.setItem('fuga-2',JSON.stringify({quality:q}));localStorage.setItem('fuga-garagem',JSON.stringify({carro:'s'}))},Q)
  const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERRO',(e.stack||e.message).slice(0,400)))
  await p.goto('http://127.0.0.1:'+(process.env.PORTA||5305)+(process.env.RAIZ||'')+'/?diagnostics=1&mapa='+(process.env.MAPA||'campo'),{waitUntil:'domcontentloaded'})
  await p.waitForFunction('window.ready',null,{timeout:80000});await p.addScriptTag({path:__dirname+'/piloto.js'})
  await p.evaluate(()=>{app.saving=true;try{app.menu.close()}catch{};app.still=false;if(app.nivel)app.nivel.lento=false;app.quality();if(app.prefs.quality===1)app.autoScale=app.plan.initial;app.quality();state.seed=1111;state.reset(0,'chase');app.fuga.begin()})
  for(const d of (process.argv[4]||'60,900,2230,4800').split(',').map(Number)){
    const r=await p.evaluate(d=>{const g=game,dr=g.draw;g.draw=()=>{};fotografa({segue:1,ate:d});for(let i=0;i<30;i++)fotografa({segue:1,seg:1/60,filme:1});g.draw=dr
      const gl=g.r.getContext(),fim=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      for(let i=0;i<4;i++)fotografa({segue:1,seg:1/60,filme:1});fim()
      const t=performance.now();for(let i=0;i<8;i++)fotografa({segue:1,seg:1/60,filme:1});fim()
      return {ms:Math.round((performance.now()-t)/8),tela:[g.mainTarget.width,g.mainTarget.height],escala:app.autoScale}},d)
    await p.screenshot({path:`${pasta}/${d}.png`,timeout:60000});console.log(d,JSON.stringify(r))
  }
  await b.close()
})()
