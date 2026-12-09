import {panelChoiceArtCopy} from '@/lib/site-content/panel-choice-art-copy';
import {panelVisualReveal,type PanelVisual} from '@/lib/panel-choice-art';

export function PanelMarkLabels({visual,locale}:{visual?:PanelVisual;locale:'es'|'en'}){
  if(visual?.stage!==3)return null;
  const copy=panelChoiceArtCopy[locale], box=visual.box;
  return <div className="signal-mark-labels" data-panel-mark-labels={4} style={{opacity:panelVisualReveal(visual)}}>
    {[copy.repeat,copy.switch].map((label,i)=><p key={label} className="signal-panel-choice-label" style={{
      left:box.x+box.width*.53,top:box.y+box.height*(i===0?.28:.74),width:box.width*.47
    }}>{label}</p>)}
  </div>;
}
