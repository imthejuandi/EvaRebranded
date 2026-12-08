'use client';

import {useCallback,useLayoutEffect,useRef} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {businessLinks} from '@/lib/landing-content';
import {flowHref} from '@/lib/preview/policy';
import {reportUnderstanding} from '@/lib/site-content/report-understanding';
import {uploadAllowance} from '@/lib/site-content/upload-allowance';
import {runnerSceneEndpoint} from './runner-camera';
import {RUNNER_REFERENCE_PORTRAIT,useRunnerSceneReview} from './runner-scene-review';
import {useRunnerOriginalReview} from './runner-original-review';
import originalSource from './runner-original-source.json';
import mobileSource from './mobile-approved-source.json';
import './mobile-approved-runner.css';
import './report-understanding.css';

export const reportChapterId = 'entender-tus-analisis';

function DotImpression({percent}: {percent: number}) {
  return <svg className="report-impression" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    {Array.from({length: 100}, (_, index) => (
      <circle key={index} cx={5 + (index % 10) * 10} cy={5 + Math.floor(index / 10) * 10}
        r={index < percent ? 3.7 : 2.2} className={index < percent ? 'report-marked-dot' : undefined}/>
    ))}
  </svg>;
}

export function ReportUnderstanding({calm, cinematic = false, fallbackAnchor = false, mobileApproved=false}: {calm: boolean; cinematic?: boolean; fallbackAnchor?:boolean;mobileApproved?:boolean}) {
  const {locale, href} = useSiteLanguage();
  const {scenePosition}=useRunnerSceneReview();
  const originalReview=useRunnerOriginalReview();
  const ownerSource=originalSource as typeof originalSource&{ownerNativeZoom?:boolean;ownerLighting?:{endpoint:string}};
  const portraitSource=originalReview&&ownerSource.ownerNativeZoom?ownerSource.ownerLighting?.endpoint??`${originalSource.assetBase}hold-native.png`:RUNNER_REFERENCE_PORTRAIT;
  const section=useRef<HTMLElement>(null);
  const portrait=useRef<HTMLElement>(null);
  const poster=useRef<HTMLDivElement>(null);
  const originalWall=useRef<HTMLCanvasElement>(null);
  const Portrait=originalReview?'div':'picture';
  const setPortrait=useCallback((node:HTMLElement|null)=>{portrait.current=node;},[]);
  const copy = reportUnderstanding[locale];
  const uploadHref = flowHref(businessLinks.signup, {plan: 'free', returnTo: businessLinks.upload, reportId: null, invalidPlan: false});

  useLayoutEffect(()=>{
    if(cinematic||!section.current||!portrait.current||!poster.current)return;
    let active=true;
    const measure=()=>{
      if(!active||!section.current||!portrait.current||!poster.current)return;
      if(mobileApproved&&section.current.clientWidth<=700){
        const width=section.current.clientWidth,artHeight=Math.max(220,Math.min(innerHeight*.4,360));
        const scale=Math.min((width-32)/700,(artHeight-84)/620);
        const image=portrait.current.querySelector('img');
        if(image){image.style.width=(1080*scale)+'px';image.style.left=(width/2-540*scale)+'px';image.style.top=(64-809*scale)+'px';}
        if(originalWall.current)originalWall.current.hidden=true;
        portrait.current.style.maskImage='linear-gradient(to bottom,#000 '+(artHeight-32)+'px,transparent '+(artHeight+24)+'px)';
        return;
      }
      if(mobileApproved){
        const image=portrait.current.querySelector('img');
        for(const property of ['width','left','top'])image?.style.removeProperty(property);
      }
      if(originalReview){
        // Measure the value's intrinsic box, including the percent sign,
        // rather than the currently selected grid column. Large type can
        // then stack once without toggling when the row height changes.
        const stack=[...section.current.querySelectorAll<HTMLElement>('.report-finding')].some(finding=>{
          const value=finding.querySelector<HTMLElement>('.report-value');
          const description=finding.querySelector<HTMLElement>('.report-description');
          if(!value||!description)return false;
          const gap=parseFloat(getComputedStyle(finding).columnGap)||0;
          const descriptionSize=parseFloat(getComputedStyle(description).fontSize)||16;
          return value.getBoundingClientRect().width+gap+6*descriptionSize>finding.getBoundingClientRect().width;
        });
        const next=stack?'stack':'columns';
        if(section.current.dataset.reportStatLayout!==next)section.current.dataset.reportStatLayout=next;
      }
      const box=section.current.getBoundingClientRect(),picture=portrait.current.getBoundingClientRect();
      const width=box.width,height=picture.height,mobile=width<=720;
      const artTop=mobile&&height<=660?52:64;
      const copyTop=poster.current.getBoundingClientRect().top-box.top;
      const artBottom=mobile?Math.min(height-32,copyTop-(height<=660?40:52)):height-32;
      // Static/Skip/reduced motion has its own available art aperture. The
      // moving original's full-bleed endpoint intentionally ignores copy;
      // reusing it here puts the nose and mouth underneath the poster.
      const endpoint=runnerSceneEndpoint({width,height,mobile,artTop,artBottom,copyLeft:width*.517,scenePosition});
      portrait.current.style.setProperty('--report-scene-width',`${1920*endpoint.scale}px`);
      portrait.current.style.setProperty('--report-scene-left',`${endpoint.x}px`);
      portrait.current.style.setProperty('--report-scene-top',`${endpoint.y}px`);
      portrait.current.style.setProperty('--report-scene-bottom',`${endpoint.y+1080*endpoint.scale}px`);
      const wall=originalWall.current,image=portrait.current.querySelector('img');
      if(originalReview&&wall&&image?.complete&&image.naturalWidth){
        // Keep the complete photographed face and neck above the reading
        // field. Only the shoulders recede with the already-present words;
        // no authored arm edge can become a floating photo boundary.
        const fadeStart=endpoint.y+700*endpoint.scale;
        const fadeEnd=endpoint.y+840*endpoint.scale;
        portrait.current.style.maskImage=`linear-gradient(to bottom,#000 ${fadeStart}px,transparent ${fadeEnd}px)`;
        // A short landscape fit can leave the bright wall's original left
        // edge inside the screen. Extend its genuine background column, never
        // a person/limb, so the small portrait still belongs to the full field.
        wall.hidden=endpoint.x<=0;
        const ratio=Math.min(devicePixelRatio||1,2);
        wall.width=Math.max(1,Math.ceil(picture.width*ratio));
        wall.height=Math.max(1,Math.ceil(height*ratio));
        Object.assign(wall.style,{position:'absolute',inset:'0',width:'100%',height:'100%',zIndex:'0',pointerEvents:'none'});
        const context=wall.getContext('2d');
        if(context&&endpoint.x>0){
          context.setTransform(ratio,0,0,ratio,0,0);
          context.drawImage(image,0,0,1,800,0,endpoint.y,endpoint.x+1,800*endpoint.scale);
          context.drawImage(image,0,799,1,1,0,endpoint.y+800*endpoint.scale,endpoint.x+1,40*endpoint.scale);
        }
      }
    };
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(section.current);observer.observe(portrait.current);observer.observe(poster.current);
    window.addEventListener('resize',measure);
    void document.fonts.ready.then(measure);
    const image=originalReview?portrait.current.querySelector('img'):null;
    image?.addEventListener('load',measure);
    return ()=>{active=false;observer.disconnect();window.removeEventListener('resize',measure);image?.removeEventListener('load',measure);};
  },[cinematic,locale,scenePosition,originalReview,mobileApproved]);

  return <section ref={section} id={reportChapterId} className="report-understanding" data-problem-chapter data-calm={calm} data-cinematic-evidence={cinematic} data-runner-scene={scenePosition} data-original-runner-review={originalReview||undefined} data-mobile-approved-static={mobileApproved||undefined}
    aria-labelledby={cinematic ? undefined : "report-understanding-title"} tabIndex={-1}>
    {fallbackAnchor&&<div id="runner-motion-static" className="runner-motion-static-anchor" tabIndex={-1}/>}
    {!cinematic && <Portrait ref={setPortrait} className="report-runner-portrait" data-report-portrait="approved-B02-backlight" aria-hidden="true">
      {originalReview&&<canvas ref={originalWall} aria-hidden="true"/>}
      {mobileApproved?<picture><source media="(max-width: 700px)" srcSet={mobileSource.backlight} width="1080" height="1920"/><img src={portraitSource} width="1920" height="1080" alt="" loading="lazy"/></picture>:<img src={portraitSource} width="1920" height="1080" alt="" loading="lazy"/>}
    </Portrait>}
    <div ref={poster} className="report-poster">
      {!cinematic && <>
        <h2 id="report-understanding-title">{copy.heading[0]} <em>{copy.heading[1]}</em></h2>
        <div className="report-evidence">
          <p className="report-lead">{copy.lead}</p>
          <ul className="report-findings">
            {copy.statistics.map(stat => <li key={stat.value} data-statement-fact>
              <p className="report-finding">
                <span className="report-value">{stat.value.slice(0, -1)}<span>%</span></span>{' '}
                <span className="report-description">{stat.text}{' '}
                  <a href={stat.sourceHref} aria-label={stat.sourceDescription} data-statement-source>{stat.sourceLabel}</a>
                </span>
              </p>
              <DotImpression percent={parseInt(stat.value, 10)}/>
            </li>)}
          </ul>
          <p className="report-source-context">{copy.sourceContext}</p>
        </div>
      </>}
      <div className="report-close" data-problem-choices>
        <p className="report-explanation">{copy.explanation}</p>
        <div className="report-action-group">
          <a className="report-free-action" data-problem-free data-statement-free href={href(uploadHref)} aria-describedby="report-free-allowance">
            {copy.action}
          </a>
          <p id="report-free-allowance" className="report-free-allowance">{uploadAllowance[locale].freeShort}</p>
        </div>
      </div>
    </div>
  </section>;
}
