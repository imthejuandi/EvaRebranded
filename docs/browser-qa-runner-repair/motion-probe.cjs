const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs');
const origin=process.argv[2]||'http://127.0.0.1:4302',tag=process.argv[3]||'baseline',capture=process.argv[4]==='capture';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 try{
 for(const mode of (process.env.EVA_SCENARIOS||'warm,cold').split(',')){
  const out=`/tmp/eva92-${tag}-${mode}${capture?'-capture':''}`;fs.mkdirSync(out+'/frames',{recursive:true});
  const mobile=mode!=='desktop'&&mode!=='edge721';
  const page=await browser.newPage({viewport:mode==='edge721'?{width:721,height:844}:mobile?{width:390,height:844}:{width:1366,height:840},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  const blocked=[];if(mode==='fallback')await page.context().route(/approach-paced-60-mobile\.mp4/,route=>{blocked.push(route.request().url());return route.fulfill({status:404,body:''})});if(process.env.EVA_BLOCK_FIRST)await page.context().route(/focus-mobile\/00\.webp/,route=>{blocked.push(route.request().url());return route.abort('failed')});
  if(process.env.EVA_FAULT==='delay')await page.context().route(/focus-mobile\/0[34]\.webp/,async route=>{await new Promise(resolve=>setTimeout(resolve,1400));return route.continue()});
  const input=await page.context().newCDPSession(page),paints=[],errors=[],network=[];
  if(mode==='throttle')await input.send('Emulation.setCPUThrottlingRate',{rate:4});
  page.context().on('response',response=>{if(/frame-decoder\.js|focus-(mobile|desktop)/.test(response.url()))network.push({url:response.url(),status:response.status()});});
  page.on('pageerror',e=>errors.push(e.message));
  input.on('Page.screencastFrame',evt=>{input.send('Page.screencastFrameAck',{sessionId:evt.sessionId}).catch(()=>{});paints.push({time:evt.metadata.timestamp,data:evt.data});});
  await page.addInitScript(value=>{window.evaFaultMode=value;},process.env.EVA_FAULT||'');
  await page.addInitScript(()=>{
   const d=window.handoff={raf:[],media:[],draw:[],touch:[],events:[],workers:[],fault:[]};const observed=new WeakSet(),latest={};let active=true;
   window.stopHandoff=()=>{active=false};
   if(window.Worker){const NativeWorker=window.Worker;window.Worker=class extends NativeWorker{constructor(url,options){super(url,options);d.workers.push({t:performance.now(),event:'created',url:String(url)});const originalPost=this.postMessage;this.postMessage=function(message,...args){d.workers.push({t:performance.now(),event:'request',id:message?.id,path:message?.path,count:message?.count});return originalPost.call(this,message,...args);};this.addEventListener('message',event=>{const x=event.data||{};d.workers.push({t:performance.now(),event:'message',id:x.id,frames:x.frames?.length,error:x.error});});this.addEventListener('error',event=>d.workers.push({t:performance.now(),event:'error',message:event.message}));}};}try{new PerformanceObserver(list=>d.events.push(...list.getEntries().map(e=>({role:'main',event:'longtask',t:e.startTime,duration:e.duration})))).observe({entryTypes:['longtask']});}catch{}
   for(const ev of ['touchstart','touchmove','touchend'])window.addEventListener(ev,e=>d.touch.push({t:performance.now(),event:ev,y:e.touches?.[0]?.clientY}),{passive:true,capture:true});
   const truePlay=HTMLMediaElement.prototype.play,truePause=HTMLMediaElement.prototype.pause,timeDescriptor=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'currentTime');let faultFired=false;
   function injectFault(video,meta){if(faultFired||!window.evaFaultMode)return;faultFired=true;const start=performance.now(),duration=window.evaFaultMode==='delay'?200:350,held=meta.mediaTime;truePause.call(video);d.fault.push({event:'start',t:start,frame:Math.round(held*60),nativeTime:timeDescriptor.get.call(video),duration});Object.defineProperty(video,'currentTime',{configurable:true,get(){return held+(performance.now()-start)/1000*1.2;},set(value){timeDescriptor.set.call(video,value);}});video.play=function(){d.fault.push({event:'play-blocked',t:performance.now()});return Promise.resolve();};setTimeout(()=>{delete video.currentTime;delete video.play;const arc=document.querySelector('.runner-arc');d.fault.push({event:'end',t:performance.now(),source:arc.dataset.approachSource,nativeTime:timeDescriptor.get.call(video)});if(arc.dataset.approachSource==='video')void truePlay.call(video).catch(()=>{});},duration);}
   for(const method of ['play','pause']){const originalMedia=HTMLMediaElement.prototype[method];HTMLMediaElement.prototype[method]=function(...args){if(active&&this.closest('.opening-runner'))d.events.push({t:performance.now(),event:'call-'+method,role:this.closest('[data-tracked-runner]')?'n':this.classList.contains('runner-arc-approach-return')?'reverse':this.dataset.lightTrack||'a',time:this.currentTime,ready:this.readyState,paused:this.paused,seeking:this.seeking,stack:new Error().stack?.split('\n').slice(1,5).join(' | ')});return originalMedia.apply(this,args);};}
   const bitmapSources=new WeakMap();const originalBitmap=window.createImageBitmap;
   if(originalBitmap)window.createImageBitmap=function(source,...args){if(active)d.events.push({t:performance.now(),event:'main-bitmap-create',role:'bitmap',kind:source.constructor?.name,args:args.slice(0,4)});const meta=bitmapSources.get(source)||{src:String(source.currentSrc||source.src||source.tagName||source.constructor?.name||'unknown')};return originalBitmap.call(this,source,...args).then(bitmap=>{bitmapSources.set(bitmap,{src:meta.src,sx:args.length>=4?args[0]:(meta.sx||0),sy:args.length>=4?args[1]:(meta.sy||0),sw:args.length>=4?args[2]:source.width,sh:args.length>=4?args[3]:source.height});return bitmap;});};
   const original=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
    const before=performance.now();const result=original.call(this,source,...args);const cost=performance.now()-before;
    if(active&&this.canvas.classList.contains('runner-arc-focus-frames')){
     const bitmap=bitmapSources.get(source);const sx=bitmap?.sx??args[0],sy=bitmap?.sy??args[1];
     let row={t:performance.now(),cost,args,bitmap:!!bitmap,src:bitmap?.src||String(source.currentSrc||source.src||source.tagName||source.constructor?.name||'unknown')};
     const cw=row.src.includes('/focus-desktop/')?640:366,ch=row.src.includes('/focus-desktop/')?360:405;
     if(row.src.includes('native-preroll')){row.kind='preroll';row.cell=Math.round(sy/ch)*6+Math.round(sx/cw);row.gate=Math.floor(row.cell/11);row.frame=row.cell%11;row.source=([3,111,207][row.gate]-10+row.frame+300)%300;}
     else if(row.src.includes('native-release')){row.kind='release';row.cell=Math.round(sy/ch)*6+Math.round(sx/cw);row.gate=Math.floor(row.cell/9);row.frame=row.cell%9;}
     else{row.kind='atlas';row.cell=Math.round(sy/ch)*6+Math.round(sx/cw);row.frame=Number(row.src.match(/(\d+)\.webp/)?.[1])*30+row.cell;}
     this.canvas.__draw=row;d.draw.push(row);
    }
    return result;
   };
   function raf(t){if(!active)return;const arc=document.querySelector('.runner-arc'),track=document.querySelector('[data-tracked-runner]');
    if(arc&&track){const n=track.querySelector('video'),a=arc.querySelector('.runner-arc-approach video'),canvas=arc.querySelector('.runner-arc-focus-frames'),stage=arc.closest('.stage'),visual=arc.querySelector('.runner-arc-visual');
     for(const v of document.querySelectorAll('.opening-runner video')){const role=v===n?'n':v===a?'a':v.classList.contains('runner-arc-approach-return')?'reverse':v.dataset.lightTrack||'other';if(v&&!observed.has(v)){
      observed.add(v);for(const event of ['play','playing','pause','waiting','stalled','seeking','seeked','loadeddata','canplay','canplaythrough','ended','error','suspend','emptied','loadstart','loadedmetadata','resize'])v.addEventListener(event,()=>d.events.push({t:performance.now(),role,event,time:v.currentTime,ready:v.readyState,paused:v.paused,seeking:v.seeking,network:v.networkState,src:v.currentSrc}));
      if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(function rec(now,meta){const row={t:now,role,mediaTime:meta.mediaTime,frame:Math.round(meta.mediaTime*60),presented:meta.presentedFrames,expected:meta.expectedDisplayTime,processing:meta.processingDuration};d.media.push(row);latest[role]=row;if(role==='a'&&row.frame>=104&&document.querySelector('.runner-arc')?.dataset.approachSource==='video')injectFault(v,meta);if(active)v.requestVideoFrameCallback(rec)});
     }
     }
     const draw=canvas?.__draw;
     let display=arc.dataset.arcCut!=='live'?'native':canvas&&!canvas.hidden?(draw?.kind||'canvas'):'video';
     const authored=canvas&&!canvas.hidden&&canvas.dataset.focusSource;if(arc.dataset.arcCut==='live'&&authored)display=authored==='camera'?'atlas':authored;
     const shownFrame=authored?(display==='atlas'?Number(canvas.dataset.focusFrame):Number(canvas.dataset.focusOffset)):draw?.frame;const shownGate=authored&&canvas.dataset.focusGate!==undefined?Number(canvas.dataset.focusGate):draw?.gate;const shownSource=display==='preroll'?([3,111,207][shownGate]-10+shownFrame+300)%300:draw?.source;
     const box=el=>{if(!el)return null;const b=el.getBoundingClientRect();return [b.x,b.y,b.width,b.height];};const visualStyle=getComputedStyle(visual),videoStyle=getComputedStyle(a),approach=arc.querySelector('.runner-arc-approach');
     d.raf.push({firstOpacity:Number(arc.style.getPropertyValue('--arc-title-first')||0),secondOpacity:Number(arc.style.getPropertyValue('--arc-title-second')||0),emOpacity:Number(arc.style.getPropertyValue('--arc-title-em')||0),paintedCut:arc.dataset.paintedCut,arcOpacity:Number(getComputedStyle(arc).opacity),geometry:{film:box(arc.querySelector('.runner-arc-lit-portrait')),reference:box(arc.querySelector('.runner-arc-settle')),question:box(arc.querySelector('.runner-arc-question')),firstLine:box(arc.querySelector('[data-question-line=first]')),mediaWidth:arc.style.getPropertyValue('--arc-media-width'),mediaLeft:arc.style.getPropertyValue('--arc-media-left'),questionHeight:arc.style.getPropertyValue('--arc-question-height'),plane:box(visual),approach:box(approach),video:box(a),canvas:box(canvas),fit:videoStyle.objectFit,position:videoStyle.objectPosition,mask:visualStyle.maskImage,planeHeight:arc.style.getPropertyValue('--arc-portrait-height'),mobileHeight:arc.style.getPropertyValue('--arc-mobile-height'),shiftX:arc.style.getPropertyValue('--arc-shift-x'),shiftY:arc.style.getPropertyValue('--arc-shift-y'),scale:arc.style.getPropertyValue('--arc-scale'),matte:arc.style.getPropertyValue('--arc-aperture-solid')+'/'+arc.style.getPropertyValue('--arc-aperture-end'),opacity:visualStyle.opacity,intrinsic:[a.videoWidth,a.videoHeight]},aSeeking:a.seeking,aRate:a.playbackRate,nSeeking:n.seeking,nRate:n.playbackRate,t,now:performance.now(),y:scrollY,phase:arc.dataset.arcBeat,cut:arc.dataset.arcCut,focus:arc.dataset.focusStage,approachSource:arc.dataset.approachSource,p:Number(arc.dataset.arcProgress),display,
      frame:display==='native'?latest.n?.frame:display==='video'?latest.a?.frame:shownFrame,gate:shownGate,source:shownSource,drawT:draw?.t,canvasHidden:canvas?.hidden,
      n:n?.currentTime,nr:n?.readyState,np:n?.paused,ar:a?.readyState,a:a?.currentTime,ap:a?.paused,ns:latest.n?.frame,as:latest.a?.frame,nat:latest.n?.t,aat:latest.a?.t,
      transform:track.style.transform,visualTransform:visual?.style.transform,foreground:Number(stage.style.getPropertyValue('--run-foreground')||1),aperture:Number(arc.style.getPropertyValue('--run-aperture')||1),sig:Number(track.dataset.signalReveal),sigEnd:Number(track.dataset.signalEnd),labelOpacities:[...track.querySelectorAll('[data-runner-signal]')].map(el=>Number(el.style.opacity)),entrance:document.querySelector('main')?.dataset.heroEntrance});
    }requestAnimationFrame(raf);
   }requestAnimationFrame(raf);
  });
  await page.goto(origin+'/en',{waitUntil:'domcontentloaded'});
  if(['warm','desktop','edge721','throttle','fallback'].includes(mode))await page.waitForFunction(()=>window.handoff.raf.at(-1)?.sig>3.7&&window.handoff.raf.at(-1)?.entrance!=='watching');
  else await page.waitForFunction(()=>window.handoff.raf.at(-1)?.nr>=2&&window.handoff.raf.at(-1)?.ns>=0);
  if(capture)await input.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:390,maxHeight:844,everyNthFrame:1});
  if(mobile){await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:153,y:490}]});
  for(const y of [482,474,466,458]){await page.waitForTimeout(24);await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:153,y}]});}
  await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{await page.mouse.move(400,400);await page.mouse.wheel(0,32);}
  let error='';try{await page.waitForFunction(()=>window.handoff.raf.at(-1)?.phase==='question',null,{timeout:18000})}catch(e){error=e.message;}
  await page.screenshot({path:out+'/question.png'});
  if(process.env.EVA_BACKLIGHT){await page.waitForTimeout(320);await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:153,y:490}]});for(const y of [466,442,418,394]){await page.waitForTimeout(24);await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:153,y}]});}await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});try{await page.waitForFunction(()=>window.handoff.raf.at(-1)?.phase==='evidence',null,{timeout:16000})}catch(e){error+=' '+e.message;}}
  if(process.env.EVA_REPLAY){await page.evaluate(()=>{handoff.events.push({t:performance.now(),role:'test',event:'top-jump'});scrollTo({top:0,behavior:'instant'});});await page.waitForFunction(()=>document.querySelector('.runner-arc')?.dataset.arcBeat==='hero'&&document.querySelector('.runner-arc')?.dataset.arcCut==='original',null,{timeout:5000});await page.evaluate(()=>{const a=document.querySelector('.runner-arc'),n=document.querySelector('[data-tracked-runner] video'),s=a.closest('.stage');handoff.events.push({t:performance.now(),role:'test',event:'reset-state',phase:a.dataset.arcBeat,cut:a.dataset.arcCut,foreground:s.style.getPropertyValue('--run-foreground'),paused:n.paused,rate:n.playbackRate});});await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:153,y:490}]});for(const y of [482,474,466,458]){await page.waitForTimeout(24);await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:153,y}]});}await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForFunction(()=>document.querySelector('.runner-arc')?.dataset.arcBeat==='question',null,{timeout:16000});}
  await page.waitForTimeout(220);
  if(capture)await input.send('Page.stopScreencast');
  const data=await page.evaluate(()=>{window.stopHandoff();return {...window.handoff,origin:performance.timeOrigin}});data.errors=errors;data.error=error;data.network=network;data.blocked=blocked;data.paint=paints.map(p=>p.time);fs.writeFileSync(out+'/trace.json',JSON.stringify(data));
  await page.screenshot({path:out+'/end.png'});
  for(let i=0;i<paints.length;i++)fs.writeFileSync(out+'/frames/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(paints[i].data,'base64'));
  const start=data.touch[0]?.t||data.raf.find(r=>r.y>0)?.t,post=data.raf.filter(r=>r.t>=start),cut=post.find(r=>r.cut==='live'),seq=post.filter(r=>cut&&r.t>=cut.t-50&&r.t<=cut.t+500);
  console.log(JSON.stringify({out,capture,start,cut:cut?.t-start,paints:paints.length,errors,error,rows:data.raf.length,media:data.media.length,workerRequests:data.workers.filter(r=>r.event==='request').length,fault:data.fault}));
  await page.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
