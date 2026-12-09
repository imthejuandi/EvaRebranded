'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {bodySignalState} from '@/lib/body-signal';
import {type PanelVisual} from '@/lib/panel-choice-art';
import {panelChoiceCopy} from '@/lib/site-content/signal-story-copy';
import {BodySignalCanvas} from './BodySignalCanvas';
import {PanelMarkLabels} from './PanelMarkLabels';

/** Motion-free use of the same lamps and energy targets, not a bitmap substitute. */
export function PanelChoiceStill({chapter,locale}:{chapter:number;locale:'es'|'en'}){
  const root=useRef<HTMLDivElement>(null),[scale,setScale]=useState(1);
  useEffect(()=>{const el=root.current;if(!el)return;const resize=new ResizeObserver(()=>setScale(el.clientWidth/640));resize.observe(el);setScale(el.clientWidth/640);return()=>resize.disconnect()},[]);
  const frames=[80,150,300,500],frame=frames[chapter];
  const visual:PanelVisual|undefined=chapter===2?undefined:{stage:chapter as 0|1|3,frame,numberPitch:chapter===0?230/35:undefined,box:{x:40,y:62,width:560,height:230}};
  const fork={mix:chapter===2?1:0,spread:1,startX:64,endX:340,centerY:180,halfGap:66};
  const state=bodySignalState(390,640,960,{materialFrame:0,orb:0,language:locale,fork,panelVisual:visual,extentHeight:360});
  return <div ref={root} className="signal-panel-still" style={{'--signal-still-choice-size':`${Math.max(28,14/Math.max(.1,scale))}px`} as CSSProperties} data-panel-still={chapter+1} aria-hidden="true"><div style={{position:'absolute',width:640,height:360,transform:`scale(${scale})`,transformOrigin:'top left'}}>
    <BodySignalCanvas state={state} active={false} language={locale}/><PanelMarkLabels visual={visual} locale={locale}/>
    {chapter===2&&<div className="signal-still-fork-labels">{panelChoiceCopy[locale].paths.map((path,i)=><p key={path} style={{left:360,top:180+(i===0?-66:66)}}>{path}</p>)}</div>}
  </div></div>;
}
