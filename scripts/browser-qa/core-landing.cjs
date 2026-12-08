const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const version=process.env.EVA_REVIEW_VERSION||'70',base=process.env.EVA_REVIEW_ORIGIN||'https://eva-content-review.jdlagop.chatgpt.site',out='/workspace/eva-in-place-qa';
const cases=[{locale:'en',width:1440,height:900},{locale:'es',width:375,height:812}];
const report={version:Number(version),scope:'Actual hero, Tasso, kit reveal, range proof, explanation preference, signal and trend',cases:[],pageErrors:[],viewportEmulation:true,physicalDevice:false};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function scroll(loc){await loc.evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+window.scrollY-20,behavior:'instant'}));}
async function settle(page){await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));}
async function target(loc){const r=await loc.boundingBox();assert(r&&r.width>=43.5&&r.height>=43.5,JSON.stringify({message:'44px target',rect:r}));return r;}
async function clock(page,loc,raw){await loc.evaluate((e,raw)=>{const h=e.querySelector('.stage').clientHeight;scrollTo({top:e.getBoundingClientRect().top+scrollY+(e.offsetHeight-h)*raw/240,behavior:'instant'});},raw);await page.waitForFunction(({raw})=>Math.abs(Number(document.querySelector('#kit-inicial').dataset.kitScrollClock)-raw)<2,{raw},{timeout:10000});}
async function test(name,page,result,fn){process.stdout.write(name+'\n');try{const x=await fn();result.checks.push({name,passed:true,...x});}catch(e){result.checks.push({name,passed:false,error:e.stack});try{await page.screenshot({path:`${out}/core-v${version}-${result.locale}-${result.width}-${name}-failure.png`});}catch{}process.stdout.write('FAIL '+e.message+'\n');}}
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage'],...(/^https:/.test(base)?{proxy:{server:process.env.HTTPS_PROXY||process.env.HTTP_PROXY}}:{})});try{for(const c of cases){const page=await browser.newPage({viewport:{width:c.width,height:c.height}});const result={...c,checks:[]};report.cases.push(result);page.setDefaultTimeout(20000);page.on('pageerror',e=>report.pageErrors.push({...c,message:e.message}));try{assert.equal((await page.goto(`${base}/${c.locale}?review=${version}`,{waitUntil:'domcontentloaded',timeout:45000})).status(),200);await page.locator('.hero-kit-cta').waitFor({state:'visible'});await settle(page);await page.locator('.hero-kit-cta').focus();await page.waitForFunction(()=>document.querySelector('.hero-entrance')?.dataset.heroEntrance==='skip');await settle(page);
await test('opening',page,result,async()=>{
 const heroFree=page.locator('.hero-kit-cta'),heroKit=page.locator('.hero-kit-secondary');
 const chapter=page.locator('[data-problem-chapter]');
 const chapterFree=chapter.locator('[data-statement-free]');
 await target(heroFree);await target(heroKit);
 assert.equal((await heroFree.locator('.hero-action-label').innerText()).replace(/\s+/g,' ').trim(),c.locale==='en'?'Start for free':'Empieza gratis');
 assert.equal((await heroKit.locator('.hero-action-label').innerText()).replace(/\s+/g,' ').trim(),c.locale==='en'?'Subscribe quarterly':'Suscripción trimestral');
 for(const action of [heroFree,heroKit]){
  assert((await action.locator('.hero-action-label').innerText()).trim().split(/\s+/).length<=4,'Hero action has a short label');
  assert(await action.locator('.hero-action-detail').count()>0,'Hero action contains its supporting detail');
  assert(await action.evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('[data-problem-chapter]')) & Node.DOCUMENT_POSITION_FOLLOWING)));
 }
 const freeHref=new URL(await heroFree.getAttribute('href'),base);
 assert.equal(freeHref.pathname,`/${c.locale}/signup`);
 assert.equal(freeHref.searchParams.get('plan'),'free');assert.equal(freeHref.searchParams.get('redirect'),'/es/upload');
 assert.equal(new URL(await heroKit.getAttribute('href'),base).searchParams.get('plan'),'quarterly');
 const terms=await heroKit.innerText();
 assert.equal(await page.locator('.hero-start-terms').count(),0,'No separate hero terms line');
 assert.match(await heroFree.innerText(),c.locale==='en'?/Upload labs/:/Sube analíticas/);
 assert.match(terms,/13\s+(?:biomarkers|biomarcadores|markers|marcadores)/i);
 assert.match(terms,/(99\s*€|€\s*99)\s*\+\s*(IVA|VAT)/i);
 assert.match(terms,/quarterly|trimestral|per quarter|por trimestre|\/\s*(quarter|trimestre)/i);
 const explore=page.locator('.masthead .join');
 assert.equal(await explore.getAttribute('href'),'#entender-tus-analisis');
 await explore.click();await target(chapterFree);
 assert.equal(await chapter.locator('a[href*="/signup"]').count(),1,'The statement chapter has one signup action');
 assert.equal(await chapterFree.getAttribute('href'),await heroFree.getAttribute('href'));
 assert.equal((await chapterFree.innerText()).trim(),c.locale==='en'?'Start for free':'Empieza gratis');
 const heading=(await chapter.locator('h2').innerText()).replace(/\s+/g,' ').trim();
 assert.equal(heading,c.locale==='en'?'What does “healthy” really mean?':'¿Qué significa estar «sano» de verdad?');
 const chapterText=await chapter.innerText();
 const framing=(await chapter.locator('.report-lead').innerText()).replace(/\s+/g,' ').trim();
 assert.match(framing,c.locale==='en'?/adults who rated their health as good or very good/i:/adultos que valoraron su salud como buena o muy buena/i);
 const facts=chapter.locator('[data-statement-fact]');
 assert.equal(await facts.count(),2,'Two evidence statements');
 const firstFact=(await facts.nth(0).innerText()).replace(/\s+/g,' ').trim();
 const secondFact=(await facts.nth(1).innerText()).replace(/\s+/g,' ').trim();
 assert.match(firstFact,/10\s*%/);assert.match(firstFact,/prediabetes/i);
 assert.match(secondFact,/46\s*%/);
 assert.match(secondFact,c.locale==='en'?/of those with type 2 diabetes were undiagnosed/i:/de quienes tenían diabetes tipo 2 no estaban diagnosticados/i,'46% keeps its diabetes subgroup denominator');
 assert.match(await chapter.locator('.report-source-context').innerText(),/2013\s*[–-]\s*2019/);
 assert.equal(await chapter.locator('[data-statement-source]').count(),2,'Each statistic has an evidence link');
 for(const source of await chapter.locator('[data-statement-source]').all()){
  const sourceUrl=new URL(await source.getAttribute('href'));
  assert.equal(sourceUrl.hostname,'www.ons.gov.uk');
  assert.match(sourceUrl.pathname,/riskfactorsforprediabetesandundiagnosedtype2diabetesinengland/);
  await target(source);
 }
 assert.equal((await chapter.locator('.report-explanation').innerText()).replace(/\s+/g,' ').trim(),c.locale==='en'?'Understand what your body’s data means—and follow how it changes.':'Entiende qué significan los datos de tu cuerpo y sigue su evolución.');
 assert.equal(await chapter.locator('[data-report-specimen], [data-value]').count(),0);
 assert.doesNotMatch(chapterText,/\b95\s?%|hs-CRP|\bAlex\b/);
 assert(await chapter.evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('#recogida-en-casa')) & Node.DOCUMENT_POSITION_FOLLOWING)));
 return {heroActionsRestored:true,shortLabels:true,detailsInsideActions:true,healthQuestion:true,twoSourcedNationalStatistics:true,diabetesSubgroupQualified:true,approvedBridge:true,singleStatementFreeAction:true};
});
await test('tasso',page,result,async()=>{await page.locator('.chapter-nav button').nth(1).click();const section=page.locator('#recogida-en-casa [data-tasso-video-process]');await page.waitForFunction(()=>{const v=document.querySelector('#recogida-en-casa video');return v&&v.readyState>=2&&!v.paused},{},{timeout:25000});const actions=section.locator('.tasso-video-actions button'),middle=actions.nth(1);assert.equal(await section.locator('video').evaluate(v=>v.playbackRate),1);await middle.click();await page.waitForFunction(()=>document.querySelector('#recogida-en-casa video').paused);const steps=section.locator('.tasso-video-steps button');await steps.nth(0).click();await page.waitForFunction(()=>document.querySelector('#recogida-en-casa [data-tasso-video-process]').dataset.step==='1');await actions.nth(2).click();await page.waitForFunction(()=>document.querySelector('#recogida-en-casa [data-tasso-video-process]').dataset.step==='2');await actions.nth(0).click();await page.waitForFunction(()=>document.querySelector('#recogida-en-casa [data-tasso-video-process]').dataset.step==='1');await steps.nth(2).click();await page.waitForFunction(()=>document.querySelector('#recogida-en-casa [data-tasso-video-process]').dataset.step==='3');await page.waitForFunction(()=>!document.querySelector('#recogida-en-casa video').paused);const before=await section.locator('video').evaluate(v=>v.currentTime);await wait(700);const after=await section.locator('video').evaluate(v=>v.currentTime);assert(after>before+.1,'Native film time advances');await middle.click();await page.waitForFunction(()=>document.querySelector('#recogida-en-casa video').paused);await middle.focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>!document.querySelector('#recogida-en-casa video').paused);await middle.click();await page.waitForFunction(()=>document.querySelector('#recogida-en-casa video').paused);await section.screenshot({path:`${out}/core-v${version}-tasso-${c.locale}.png`});return {nativeRate:1,previousNextAndDirectSteps:true,pausePlayKeyboard:true};});
await test('kit',page,result,async()=>{const kit=page.locator('#kit-inicial');assert.equal(await kit.getAttribute('data-kit-transition-duration-ms'),'500');await clock(page,kit,100);assert.equal(await kit.locator('.stage .kit-marker-name').count(),13);const nodes=await kit.locator('.stage .kit-marker-name').allTextContents();const start=Date.now();await clock(page,kit,145);await page.waitForFunction(()=>{const d=document.querySelector('#kit-inicial').dataset;return d.kitRevealState==='complete'&&Number(d.kitPresentationClock)>299},{},{timeout:4000});const elapsed=Date.now()-start;assert(elapsed<1700,'500ms reveal plus browser scheduling tolerance');assert.deepEqual(await kit.locator('.stage .kit-marker-name').allTextContents(),nodes);const meanings=await kit.locator('.stage [data-kit-meaning]').evaluateAll(es=>es.map(e=>Number(getComputedStyle(e).opacity)));assert.equal(meanings.length,13);assert(meanings.every(x=>x>.98));await clock(page,kit,100);await page.waitForFunction(()=>Number(document.querySelector('#kit-inicial').dataset.kitPresentationClock)<141,{},{timeout:2500});assert.deepEqual(await kit.locator('.stage .kit-marker-name').allTextContents(),nodes);return {actualMarkers:13,forwardRevealElapsedMs:elapsed,reverse:true,sameMarkerNames:true};});
await test('range',page,result,async()=>{const s=page.locator('#otra-lectura');await scroll(s);await settle(page);assert.equal(await s.locator('[data-range-value="2.9"]').count(),1);const content=await s.innerText();assert(/<\s*3\s*mg\/L/.test(content));assert.equal(await s.locator('figcaption').count(),0);assert.equal(await s.locator('[data-range-source]').count(),3);assert.equal(await s.locator('[data-range-dot-field]').count(),2);assert.equal(await s.locator('[data-range-marker]').count(),1);return {same2_9Value:true,recommendationRemoved:true,sources:3,alignedLevelBands:true};});
await test('explanation',page,result,async()=>{
 const story=page.locator('#alex-story'), level=story.getByRole('combobox');
 await scroll(story); await settle(page);
 assert.deepEqual(await level.locator('option').evaluateAll(options=>options.map(option=>option.value)),['simple','advanced']);
 await level.focus();
 const states=[];
 for(const [key,expected] of [['End','advanced'],['Home','simple']]){
  await page.keyboard.press(key);
  await page.waitForFunction(depth=>document.querySelector('#alex-story').dataset.depth===depth,expected);
  assert(await level.evaluate(el=>el===document.activeElement));
  assert.equal(await story.locator('[data-value="2.1"]').count(),1);
  assert.match(await story.locator('.guided-prior').innerText(),/0[.,]9/);
  states.push(expected);
 }
 await story.locator('details > summary').click();
 assert.equal(await story.locator('.guided-history circle').count(),3);
 await story.locator('details > summary').click();
 return {keyboardLevels:states,historyStopsAtThird:true};
});
await test('signal',page,result,async()=>{const s=page.locator('#una-senal');await scroll(s);await page.waitForFunction(()=>document.querySelector('#una-senal').dataset.signalPlayback==='playing',{},{timeout:20000});const controls=s.locator('[data-signal-chapter]');assert.equal(await controls.count(),4);const pause=s.locator('.signal-playback-actions button');await pause.click();await page.waitForFunction(()=>document.querySelector('#una-senal').dataset.signalPlayback==='paused');for(let i=0;i<4;i++){await controls.nth(i).click();assert.equal(await controls.nth(i).getAttribute('aria-current'),'step');}await pause.focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelector('#una-senal').dataset.signalPlayback==='playing');return {fourChapters:true,pauseResumeKeyboard:true};});
await test('trend',page,result,async()=>{
 const story=page.locator('#por-que-eva'), history=story.locator('[data-trend-control="history"]'), action=story.locator('.trend-history-control');
 await scroll(story); await settle(page);
 assert.equal(await story.locator('.trend-view-controls').count(),0);
 assert.equal(await history.getAttribute('type'),'checkbox');
 assert(!(await history.isChecked()));
 await target(action);
 const actionGap=await action.evaluate(el=>el.getBoundingClientRect().top-document.querySelector('[data-trend-interpretation="focus"]').getBoundingClientRect().bottom);
 assert(actionGap>=23.5&&actionGap<=24.5,'History action has a distinct gap after its explanation');
 const currentURL=page.url();
 const rows=story.locator('[data-trend-reading]:visible'), marker=story.locator('[data-trend-focus-point]');
 assert.deepEqual(await rows.evaluateAll(items=>items.map(el=>el.dataset.trendReading)),['3']);
 const markerPosition=await marker.evaluate(el=>el.offsetLeft);
 await history.focus(); await page.keyboard.press('Space');
 assert(await history.isChecked());
 assert.deepEqual(await rows.evaluateAll(items=>items.map(el=>el.dataset.trendReading)),['1','2','3','4']);
 assert.deepEqual(await story.locator('[data-trend-point-value]').evaluateAll(points=>points.map(el=>Number(el.dataset.trendPointValue))),[0.8,0.9,2.1,0.8]);
 assert.equal(await marker.evaluate(el=>el.offsetLeft),markerPosition);
 assert.equal(await marker.getAttribute('data-trend-point-value'),'2.1');
 assert(await story.locator('[data-trend-interpretation="history"]').isVisible());
 assert.equal(page.url(),currentURL);
 assert(await history.evaluate(el=>el===document.activeElement));
 await story.screenshot({path:`${out}/core-v${version}-trend-${c.locale}.png`});
 await page.keyboard.press('Space');
 assert(!(await history.isChecked()));
 assert.deepEqual(await rows.evaluateAll(items=>items.map(el=>el.dataset.trendReading)),['3']);
 return {fixedThirdReading:true,fourChronologicalReadings:true,inlineAction:true,keyboardReversal:true};
});
}catch(e){result.failure=e.stack;}finally{result.passed=!result.failure&&result.checks.every(x=>x.passed);await page.close();fs.writeFileSync(`${out}/core-browser-v${version}-report.json`,JSON.stringify(report,null,2));console.log('CASE',JSON.stringify({locale:c.locale,passed:result.passed,checks:result.checks.map(x=>({name:x.name,passed:x.passed,error:x.error?.split('\n')[0]}))}));}}
report.passed=report.cases.every(x=>x.passed)&&report.pageErrors.length===0;fs.writeFileSync(`${out}/core-browser-v${version}-report.json`,JSON.stringify(report,null,2));console.log('FINISHED',JSON.stringify({passed:report.passed,pageErrors:report.pageErrors}));}finally{await browser.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1});
