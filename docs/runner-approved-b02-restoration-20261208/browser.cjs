// Existing project browser harness + local build fixture; no preview relay required.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const H=require('../runner-continuation-20261208/judge/common.cjs');
const root='/workspace/eva-runner-final/hd-runner-completion',dist=path.join(root,'dist/client');
const out=process.env.RESTORED_QA_OUT||__dirname,baseline=process.env.BASELINE==='1',live=process.env.LIVE==='1';
const cfgs=JSON.parse(process.env.PROFILES||'[{"w":393,"h":844,"l":"en"},{"w":1440,"h":900,"l":"en"}]');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.mp4':'video/mp4','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.rsc':'text/x-component'};
const artifact=name=>path.join(out,name);
async function fixture(page){
 if(live)return;
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());if(!['GET','HEAD'].includes(request.method()))return route.abort();
  let rel;
  if(url.hostname==='eva-content-review.jdlagop.chatgpt.site')rel=decodeURIComponent(url.pathname).replace(/^\//,'');
  else if(url.hostname==='raw.githubusercontent.com'&&url.pathname.includes('/public/'))rel=url.pathname.split('/public/')[1];
  else return route.continue();
  let file=path.resolve(dist,rel);if(!file.startsWith(dist+'/'))return route.abort();
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())file=file.replace(/\/$/,'')+'.html';
  if(!fs.existsSync(file))return route.continue();
  const stat=fs.statSync(file),headers={'access-control-allow-origin':'*','cache-control':'no-store','accept-ranges':'bytes'};
  const range=request.headers().range;
  if(range&&file.endsWith('.mp4')){
   const m=/bytes=(\d+)-(\d*)/.exec(range);if(m){const start=+m[1],end=Math.min(stat.size-1,m[2]?+m[2]:stat.size-1),data=fs.readFileSync(file).subarray(start,end+1);return route.fulfill({status:206,contentType:'video/mp4',headers:{...headers,'content-range':`bytes ${start}-${end}/${stat.size}`,'content-length':String(data.length)},body:data});}
  }
  return route.fulfill({status:200,path:file,contentType:MIME[path.extname(file)]||'application/octet-stream',headers});
 });
}
async function meter(page){
 await page.evaluate(()=>{
  window.__motionQA={frames:[],raf:[],prewordInk:[],active:true};
  const q=window.__motionQA;
  for(const [kind,sel]of [['A','video.runner-arc-a-surface'],['B','video[data-light-track="forward"]']]){
   const v=document.querySelector(sel);if(!v)continue;
   const cb=(now,m)=>{if(!q.active)return;const arc=document.querySelector('.runner-arc');q.frames.push({kind,t:now,media:m.mediaTime,expected:m.expectedDisplayTime,presented:m.presentedFrames,phase:arc?.dataset.arcBeat});if(kind==='A'&&m.mediaTime>.1&&m.mediaTime<4.9&&Math.round(m.mediaTime*60)%30===0){const ink=document.querySelector('.runner-arc-ink');q.prewordInk.push({media:m.mediaTime,opacity:ink?Number(getComputedStyle(ink).opacity):0});}v.requestVideoFrameCallback(cb);};
   v.requestVideoFrameCallback(cb);
  }
  let before=performance.now();const tick=now=>{if(!q.active)return;const a=document.querySelector('.runner-arc');if(a?.dataset.arcBeat==='approach'||a?.dataset.arcBeat==='backlight')q.raf.push(now-before);before=now;requestAnimationFrame(tick);};requestAnimationFrame(tick);
 });
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await H.launch(),rows=[];
 try{for(const cfg of cfgs){
  const row={cfg,baseline,live,errors:[],checks:[],stages:[]};let c,recording=false;const casts=[];
  const check=(name,pass,data)=>row.checks.push({name,pass:!!pass,data});
  try{
   c=await H.open(browser,cfg);const {page,gesture,phase,heroReady,step,snapshot}=c;await fixture(page);page.on('pageerror',e=>row.errors.push(e.message));
   await page.goto(H.route(cfg),{waitUntil:'domcontentloaded'});await heroReady();
   await page.waitForFunction(()=>{const v=document.querySelector('video.runner-arc-a-surface');return v?.readyState>=2;},null,{timeout:20000});
   await page.evaluate(()=>{window.__heroMediaEvents=[];const v=document.querySelector('[data-tracked-runner] video');if(!v)return;for(const type of['seeking','seeked','pause','play','waiting','loadeddata'])v.addEventListener(type,e=>{const a=document.querySelector('.runner-arc');window.__heroMediaEvents.push({event:type,eventStamp:e.timeStamp,at:performance.now(),currentTime:v.currentTime,seeking:v.seeking,paused:v.paused,readyState:v.readyState,returnStatus:a?.dataset.nativeHeroReturnStatus,seekCount:a?.dataset.ownerHeroCanonicalSeeks});});});
   await meter(page);await gesture();await phase('question');await page.waitForTimeout(450);
   const Q=await snapshot();row.stages.push({stage:'Q',...Q});await page.screenshot({path:artifact(`browser-${cfg.w}-Q.jpg`),type:'jpeg',quality:93});
   check('Actual video reaches299 without fallback',Q.arc.cameraFrame==='299'&&Q.arc.approachSource==='video'&&!Q.arc.arcEntryRecovery,Q.arc);
   check('Lower source edge outside viewport',Number(Q.arc.originalSourceBottom)>=cfg.h,Q.arc.originalSourceBottom);
   await step();await phase('evidence');await page.waitForTimeout(350);
   const E=await snapshot();row.stages.push({stage:'E',...E});await page.screenshot({path:artifact(`browser-${cfg.w}-E.jpg`),type:'jpeg',quality:93});
   check('Same Q/E camera',Q.camera===E.camera,{Q:Q.camera,E:E.camera});
   check('EXACT approved B02 endpoint configured',await page.locator('[data-runner-endpoint]').getAttribute('data-runner-endpoint')==='/art/runner-scroll/review-b02/hold-native.png');
   row.metrics=await page.evaluate(()=>{
    window.__motionQA.active=false;const qa=window.__motionQA,v=document.querySelector('video.runner-arc-a-surface'),quality=v.getVideoPlaybackQuality();
    const frames=qa.frames.filter(f=>f.kind==='A'&&f.media>.05&&f.media<4.95),gaps=frames.slice(1).map((f,i)=>({wall:f.t-frames[i].t,media:(f.media-frames[i].media)*1000}));
    return{video:{total:quality.totalVideoFrames,dropped:quality.droppedVideoFrames,time:v.currentTime,playbackRate:v.playbackRate},presentations:frames.length,gaps,raf:qa.raf,prewordInk:qa.prewordInk,rawFrames:qa.frames};
   });
   check('Native1x playback',row.metrics.video.playbackRate===1);
   check('No reading shade before words',row.metrics.prewordInk.length>0&&row.metrics.prewordInk.every(x=>x.opacity===0),row.metrics.prewordInk);
   check('No sustained compositor stalls',row.metrics.gaps.filter(g=>g.wall>100).length===0,{over100MS:row.metrics.gaps.filter(g=>g.wall>100),presentations:row.metrics.presentations});
   await step();await phase('question');await gesture(-1);await phase('hero');
   // A late-loop captured gate can already exceed the old label-clock ready
   // threshold while the real 80ms cover/600ms projection return still runs.
   // Wait for the actual visible moving hero, rather than a cosmetic phase.
   await page.waitForFunction(()=>{const a=document.querySelector('.runner-arc'),v=document.querySelector('[data-tracked-runner] video');return a?.dataset.nativeHeroReturnCover!=='true'&&a?.dataset.ownerHeroPrelude!=='returning'&&v&&!v.paused;},null,{timeout:5000});
   await heroReady();
   const hero=await snapshot();row.returnProof=hero.arc;check('Reverse returns moving hero',hero.hero.paused===false&&hero.phase==='hero',hero.hero);
   if(process.env.RESTORED_CAPTURE==='1'){
    c.cdp.on('Page.screencastFrame',e=>{casts.push({image:e.data,t:e.metadata.timestamp});void c.cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});});
    await c.cdp.send('Page.startScreencast',{format:'jpeg',quality:86,everyNthFrame:2});recording=true;
   }
   await gesture();await phase('question');await page.waitForTimeout(200);check('Replay reaches endpoint',(await snapshot()).arc.cameraFrame==='299');
   await step();await phase('evidence');await page.waitForTimeout(200);
   if(recording){await c.cdp.send('Page.stopScreencast');recording=false;}
   for(let i=0;i<20;i++){await gesture();await page.waitForTimeout(100);if((await snapshot()).openingBottom<0)break;}
   const exit=await snapshot();check('Scroll continues into next chapter',exit.openingBottom<0,{y:exit.y,openingBottom:exit.openingBottom});
   await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForTimeout(200);check('System top restores hero',(await snapshot()).phase==='hero');
   await heroReady();await gesture();await phase('question');await c.skip();await page.waitForTimeout(300);
   const skipped=await page.evaluate(()=>({source:document.querySelector('.report-runner-portrait img')?.getAttribute('src'),y:scrollY,cut:document.querySelector('.runner-arc')?.dataset.arcCut}));
   check('Skip keeps exact approved B02 portrait',skipped.source==='/art/runner-scroll/review-b02/hold-native.png',skipped);
  }catch(e){row.failure=String(e.stack||e);if(c){row.failureState=await c.snapshot().catch(()=>null);row.failureHeroMedia=await c.page.evaluate(()=>{const v=document.querySelector('[data-tracked-runner] video');return{time:v?.currentTime,seeking:v?.seeking,paused:v?.paused,readyState:v?.readyState,networkState:v?.networkState,width:v?.videoWidth,height:v?.videoHeight,events:window.__heroMediaEvents};}).catch(()=>null);await c.page.screenshot({path:artifact(`browser-${cfg.w}-failure.jpg`),type:'jpeg',quality:88}).catch(()=>{});}}
  finally{if(recording)await c?.cdp.send('Page.stopScreencast').catch(()=>{});await c?.context.close();
   if(casts.length){const folder=artifact(`rendered-${cfg.w}x${cfg.h}-${cfg.l}`);fs.mkdirSync(folder,{recursive:true});const index=[];for(let i=0;i<casts.length;i++){const name=`${String(i).padStart(4,'0')}.jpg`;fs.writeFileSync(path.join(folder,name),Buffer.from(casts[i].image,'base64'));index.push({name,t:casts[i].t});}fs.writeFileSync(path.join(folder,'INDEX.json'),JSON.stringify(index)+'\n');row.renderedCaptureFrames=casts.length;}
   row.pass=!row.failure&&!row.errors.length&&row.checks.every(x=>x.pass);rows.push(row);fs.writeFileSync(artifact('BROWSER.json'),JSON.stringify({scope:live?'Actualpublishedbrowser':'ActualChromium on exactstaticbuild via projectfixture, no relay',physicalSafari:false,rows},null,2)+'\n');console.log(JSON.stringify({cfg,pass:row.pass,failure:row.failure,checks:row.checks,quality:row.metrics?.video}));}
 }}finally{await browser.close();}
 if(rows.some(r=>!r.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
