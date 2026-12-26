// Fotografa as mesmas cenas para comparar imagem antes e depois, e mede o custo de cada quadro.
// node testes/render.cjs prefixo '[{"nome":"a","ate":900,"tras":0}, ...]' [cel]
// Campos: ate (metro) ou seg (segundos), cam, tras, orb, weather, style, q (qualidade 0 a 5), adapt (1 = como no jogo), n (quadros finais), giro (1 espera o vermelho no pico, -1 o azul), mede (quantos quadros cronometrar), js (código antes da foto)
const {chromium}=require(process.env.PW||'playwright');(async()=>{const cel=process.argv[4]==='cel'
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const ctx=await b.newContext(cel?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1}:{viewport:{width:960,height:540}})
const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERRO',(e.stack||e.message).slice(0,500)))
let n=0;p.on('console',m=>{if(['error','warning'].includes(m.type())&&n++<5&&!/ReadPixels|GPU stall/.test(m.text()))console.log('C',m.text().slice(0,1500))})
// CARRO=shibuya COR=#c2410c : troca o carro do jogador por um de carros/
const CARRO=process.env.CARRO
if(CARRO){
  await p.route(u=>u.pathname==='/',async r=>{const a=await r.fetch();let h=await a.text();h=h.replace(/(<script type="application\/json" id="evasio-packs">)(.*?)(<\/script>)/s,(_,i,j,f)=>{const o=JSON.parse(j);for(const k of ['','-lite'])if(o.files['models/escala'+k+'.car']){delete o.files['models/escala'+k+'.car'];o.groups[0][2]--}return i+JSON.stringify(o)+f});await r.fulfill({response:a,body:h})})
  await p.route('**/models/escala*.car',r=>r.fulfill({path:__dirname+'/../carros/'+CARRO+(/lite/.test(r.request().url())?'-lite':'')+'.car',contentType:'application/octet-stream'}))
}
const t0=Date.now();await p.goto('http://127.0.0.1:'+(process.env.PORTA||5199)+'/?test=1',{timeout:60000,waitUntil:'domcontentloaded'})
await p.waitForFunction('window.ready',null,{timeout:90000});console.log('carregou',Date.now()-t0)
await p.addScriptTag({path:__dirname+'/piloto.js'})
for(const c of JSON.parse(process.argv[3])){const t=Date.now()
  const r=await p.evaluate(async c=>{const g=game,s=state
    if(c.q!=null||c.adapt!=null){app.prefs.quality=c.q||0;app.plan=null;app.still=!c.adapt;app.quality()}
    const dr=g.draw;g.draw=()=>{};if(c.cor)g.car.setPaint(c.cor),g.reflector.setPaint(c.cor);const base=fotografa({...c,cam:c.cam||0,seg:c.seg||(c.ate?0:0)});g.draw=dr
    if(c.giro)for(let i=0;i<120;i++){const x=(s.time*1.2)%1,k=Math.sin(Math.PI*(x*2%1))**2;if(k>.95&&(c.giro>0?x<.5:x>=.5))break;g.draw=()=>{};fotografa({segue:1,seg:1/120,filme:1,style:c.style});g.draw=dr}
    if(c.js)await (0,eval)('(async()=>{'+c.js+'})()')
    g.camIndex=c.cam||0;g.look.rear=!!c.tras;g.look.angle=c.tras?Math.PI*c.tras:0;g.look.enabled=!!c.tras;g.force=true
    let info
    if(c.orb){g.draw(s,s.time,c.orb,true);for(let i=1;i<(c.n||3);i++)g.refine(s,i)}
    else for(let i=0;i<(c.n||4);i++){fotografa({segue:1,seg:1/60,filme:1,cam:c.cam,tras:c.tras,style:c.style,weather:c.weather})}
    let ms=0
    if(c.mede){const gl=g.r.getContext(),px=new Uint8Array(4),v=[];for(let i=0;i<c.mede;i++){fotografa({segue:1,seg:1/120,filme:1,cam:c.cam,tras:c.tras,style:c.style});const t=performance.now();g.draw(s,s.time,null,false);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);v.push(performance.now()-t)}ms=Math.round(v.sort((a,b)=>a-b)[v.length>>1])}
    info={ms,calls:g.r.info.render.calls,tri:g.r.info.render.triangles,geo:g.r.info.memory.geometries,tex:g.r.info.memory.textures,prog:g.r.info.programs.length,buf:[g.mainTarget.width,g.mainTarget.height,g.canvas.width,g.canvas.height]}
    return {...base,...info}},c)
  await p.screenshot({path:`${__dirname}/${process.argv[2]}-${c.nome}.png`,timeout:60000});console.log(c.nome,Date.now()-t,JSON.stringify(r))}
await b.close()})()
