import {HALFTONE_COLS, HALFTONE_ROWS, halftoneMaskAt} from './halftone-motion.ts';
import {numberCell, type PanelVisual} from './panel-choice-art.ts';

import {clamp,smooth} from './lamp-path.ts';
import {questionMarkField} from './question-mark.ts';

// Distances follow the connected strokes of each approved mask, including its
// diagonals. Each digit keeps a contact lamp while its tips recede along the ink.
const distanceFromContact=new Float32Array(HALFTONE_COLS*HALFTONE_ROWS).fill(-1);
const contacts=[12,47]; // Column of the 1's upright and the middle bar of the 3.
for(const column of contacts){
  const seed=23*HALFTONE_COLS+column,queue=[seed];
  distanceFromContact[seed]=0;
  for(let i=0;i<queue.length;i++){
    const site=queue[i],x=site%HALFTONE_COLS,y=Math.floor(site/HALFTONE_COLS);
    for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
      const nx=x+dx,ny=y+dy,index=ny*HALFTONE_COLS+nx;
      if(nx<0||nx>=HALFTONE_COLS||ny<0||ny>=HALFTONE_ROWS||distanceFromContact[index]>=0||!halftoneMaskAt(0,index))continue;
      distanceFromContact[index]=distanceFromContact[site]+1;
      queue.push(index);
    }
  }
  const longest=distanceFromContact[queue[queue.length-1]];
  for(const site of queue)distanceFromContact[site]/=longest;
}

type Fork={startX:number;endX:number;centerY:number};
function withdrawingNumber(x:number,y:number,box:PanelVisual['box'],unit:number,t:number){
  const cell=numberCell(x,y,box,unit),dist=distanceFromContact[cell];
  return dist>=0?1-smooth((t-(1-dist)*.49)/.22):0;
}

export function questionLampField(visual:PanelVisual,pitch:number,fork:Fork){
  const field=questionMarkField(visual.box,pitch,visual.frame,fork);
  if(visual.stage!==0)return field;
  const progress=clamp((visual.frame-100)/26),unit=visual.numberPitch??pitch;
  return (x:number,y:number)=>Math.max(withdrawingNumber(x,y,visual.box,unit,progress),field(x,y));
}
