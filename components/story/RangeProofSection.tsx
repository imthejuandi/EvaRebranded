'use client';

import {useRef,useState,type CSSProperties,type PointerEvent} from 'react';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import {businessLinks} from '@/lib/landing-content';
import {flowHref} from '@/lib/preview/policy';
import {rangeProofCopy,rangeProofExample} from '@/lib/site-content/range-proof-copy';
import {Arrow} from './Arrow';
import './range-proof-section.css';

const segmentCount=50;

type RangeControl = {label:string;valueText:string};

function SegmentedRangeLevel({end,value,min,max,onChange,control,noteId}:{
  end:number; value:number; min:number; max:number;
  onChange:(value:number)=>void; control?:RangeControl; noteId:string;
}) {
  const cutoff=(end-min)/(max-min)*100;
  const samplePosition=(value-min)/(max-min)*100;
  const pointer=useRef<{id:number;x:number;y:number}|null>(null);
  const atPointer=(event:PointerEvent<HTMLDivElement>)=>{
    const rect=event.currentTarget.getBoundingClientRect();
    const relative=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
    onChange(Math.round((min+relative*(max-min))*10)/10);
  };
  return <div
    className="range-proof-track" data-range-level-end={end} data-range-pointer={control?'native':'mirrored'}
    onPointerDown={control?undefined:event=>{
      if(!event.isPrimary||event.button!==0)return;
      pointer.current={id:event.pointerId,x:event.clientX,y:event.clientY};
      event.currentTarget.setPointerCapture(event.pointerId);
      if(event.pointerType==='mouse')atPointer(event);
    }}
    onPointerMove={control?undefined:event=>{
      const start=pointer.current;
      if(start?.id===event.pointerId&&(event.pointerType==='mouse'||Math.abs(event.clientX-start.x)>Math.abs(event.clientY-start.y)))atPointer(event);
    }}
    onPointerUp={control?undefined:event=>{
      const start=pointer.current;
      if(start?.id!==event.pointerId)return;
      pointer.current=null;
      const dx=Math.abs(event.clientX-start.x),dy=Math.abs(event.clientY-start.y);
      if(dy<9||dx>=dy)atPointer(event);
    }}
    onPointerCancel={control?undefined:()=>{pointer.current=null;}}
    onLostPointerCapture={control?undefined:()=>{pointer.current=null;}}
  >
    <svg aria-hidden="true" className="range-proof-dashboard-level" viewBox="0 0 500 32" width="100%" height="32" preserveAspectRatio="none" data-range-segments>
      {Array.from({length:segmentCount},(_,index)=>{
        const inside=min+((index+.5)/segmentCount)*(max-min)<end;
        return <rect key={index} x={index*10+1} y="2" width="8" height="28" rx=".8" data-range-in-range={inside}/>;
      })}
    </svg>
    <span aria-hidden="true" className="range-proof-boundary" data-range-boundary={end} style={{left:`${cutoff}%`}}/>
    <span aria-hidden="true" className="range-proof-point" data-range-sample={value} style={{left:`${samplePosition}%`}}/>
    {control&&<input className="range-proof-slider" type="range" min={min} max={max} step={.1} value={value}
      aria-label={control.label} aria-valuetext={control.valueText} aria-describedby={noteId}
      onChange={event=>onChange(event.currentTarget.valueAsNumber)}/>}
  </div>;
}

/** The same measured level against two explicitly labelled, equally scaled intervals. */
export function RangeProofSection() {
  const {locale,href}=useSiteLanguage(), c=rangeProofCopy[locale];
  const uploadHref=flowHref(businessLinks.signup,{plan:'free',returnTo:businessLinks.upload,reportId:null,invalidPlan:false});
  const sample=rangeProofExample;
  const [value,setValue]=useState<number>(sample.value);
  const format=new Intl.NumberFormat(locale,{minimumFractionDigits:1,maximumFractionDigits:1});
  const number=format.format(value),optimal=format.format(sample.evaOptimalUpper);
  const position=(level:number)=>`${(level-sample.axisMin)/(sample.axisMax-sample.axisMin)*100}%`;
  const labMeaning=value<sample.labUpper?c.lab.within:c.lab.above;
  const evaMeaning=value<=sample.evaOptimalUpper?c.eva.within:c.eva.above;
  const valueText=`${number} ${sample.unit}. ${labMeaning} ${evaMeaning}`;
  const chartDescription=locale==='es'
    ? `Dos rangos en la misma escala de ${sample.axisMin} a ${sample.axisMax} mg/L. El laboratorio usa una referencia inferior a ${sample.labUpper} mg/L. El rango óptimo de EVA llega hasta ${optimal} mg/L, inclusive.`
    : `Two ranges on the same ${sample.axisMin} to ${sample.axisMax} mg/L scale. The lab reference is below ${sample.labUpper} mg/L. EVA’s optimal range goes up to and includes ${optimal} mg/L.`;

  return <section className="range-proof" id="otra-lectura" aria-labelledby="range-proof-title" aria-describedby="range-example-disclosure" data-range-proof data-range-entry-state="complete" data-range-entry-duration-ms="0">
    <div className="range-proof-layout">
      <div className="range-proof-story">
        <h2 id="range-proof-title">{c.heading[0]}<br/><em>{c.heading[1]}</em></h2>
        <p className="range-proof-caption">
          {c.rangeIntro.before}<strong>{c.rangeIntro.emphasis}</strong>{c.rangeIntro.after}
        </p>
      </div>
      <div className="range-proof-evidence">
        <div className="range-proof-instrument" data-range-widget="analog">
          <figure className="range-proof-plot" aria-describedby="range-proof-graphic-description" data-range-graphic="segmented-levels" data-range-marker>
            <p className="sr-only" id="range-proof-graphic-description">{chartDescription}</p>
            <header className="range-proof-readout">
              <div><h3>hs-CRP</h3><span>{c.markerLabel}</span></div>
            </header>
            <p className="range-proof-value" data-range-value={value}><span>{number}</span> <small>{sample.unit}</small></p>
            <p className="range-proof-control-hint" id="range-proof-control-hint">{c.controlHint}</p>
            <div className="range-proof-well">
              <div className="range-proof-levels" style={{'--range-sample':position(value)} as CSSProperties} data-range-axis-min={sample.axisMin} data-range-axis-max={sample.axisMax}>
                <div className="range-proof-level" data-range-reading="lab">
                  <div className="range-proof-level-label"><h4>{c.lab.label}</h4><p className="range-proof-cutoff" data-range-reference-value={sample.labUpper}>{'<'}{sample.labUpper} <small>{sample.unit}</small></p></div>
                  <SegmentedRangeLevel end={sample.labUpper} value={value} min={sample.axisMin} max={sample.axisMax} onChange={setValue}
                    control={{label:c.controlLabel,valueText}} noteId="range-proof-control-hint"/>
                  <p className="range-proof-meaning">{labMeaning}</p>
                </div>
                <div className="range-proof-level" data-range-reading="eva">
                  <div className="range-proof-level-label"><h4>{c.eva.label}</h4><p className="range-proof-cutoff" data-range-eva-optimal-value={sample.evaOptimalUpper}>≤{optimal} <small>{sample.unit}</small></p></div>
                  <SegmentedRangeLevel end={sample.evaOptimalUpper} value={value} min={sample.axisMin} max={sample.axisMax} onChange={setValue}
                    noteId="range-proof-control-hint"/>
                  <p className="range-proof-meaning">{evaMeaning}</p>
                </div>
                <div className="range-proof-scale" aria-hidden="true">
                  {Array.from({length:sample.axisMax-sample.axisMin+1},(_,index)=>index+sample.axisMin)
                    .map(tick=><span key={tick} className={Math.abs(value-tick)<.26?'range-proof-scale-near':undefined} style={{left:position(tick)}}><i/>{tick}</span>)}
                  <span className="range-proof-scale-result" style={{left:position(value)}} data-range-scale-result><i/></span>
                </div>
              </div>
            </div>
          </figure>
        </div>
        <p className="range-proof-context" id="range-example-disclosure">{c.exampleLabel}. {c.qualifier}</p>
        <details className="range-proof-details">
          <summary><span>{c.detailsLabel}</span><Arrow direction="down"/></summary>
          <div className="range-proof-detail-body">
            <p className="range-proof-lead">{c.lead}</p>
            <p>{c.lab.detail}</p>
            <p>{c.eva.detail}</p>
            <p>{c.context}</p>
            <div className="range-proof-sources"><p>{c.sourceLabel}</p>{c.sources.map(source=><a key={source.href} href={source.href} target="_blank" rel="noreferrer" data-range-source>{source.label}</a>)}</div>
            <a className="range-proof-method" href={href(businessLinks.science)} data-range-method>{c.methodLink}<Arrow/></a>
          </div>
        </details>
      </div>
      <div className="range-proof-actions">
        <a className="range-proof-primary" href={href(uploadHref)} data-range-upload><span><strong>{c.primary}</strong><small>{c.primarySubtitle}</small></span><Arrow/></a>
      </div>
    </div>
  </section>;
}
