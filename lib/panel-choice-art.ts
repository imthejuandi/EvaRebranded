import {HALFTONE_COLS, HALFTONE_ROWS, halftoneMaskAt} from './halftone-motion.ts';

export type ArtBox = {x:number;y:number;width:number;height:number};
export type PanelVisual = {frame:number;box:ArtBox;numberPitch?:number} & ({stage:0}|{stage:1}|{stage:3});
type StaticMark = Exclude<PanelVisual,{stage:1}>;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t)};
export function panelVisualReveal(visual:StaticMark){
  return visual.stage===0?.76+.24*ease(visual.frame/14):ease((visual.frame-418)/36);
}

// The native phase-zero mask is sampled onto the existing physical lamp grid.
// Its optical bounds exclude empty mask rows/columns; the two digits keep their gap.
const lit=Array.from({length:HALFTONE_COLS*HALFTONE_ROWS},(_,i)=>i).filter(i=>halftoneMaskAt(0,i));
const bounds={left:Math.min(...lit.map(i=>i%HALFTONE_COLS)),right:Math.max(...lit.map(i=>i%HALFTONE_COLS)),top:Math.min(...lit.map(i=>Math.floor(i/HALFTONE_COLS))),bottom:Math.max(...lit.map(i=>Math.floor(i/HALFTONE_COLS)))};
/** Match the original responsive glyph scale, independently of its old anchor. */
export function panelNumberPitch(fieldHeight:number,layout:{width:number;mobile:boolean;top:number;pitch:number}){
  const {width,mobile,top,pitch}=layout;
  const captionLimit=fieldHeight-288;
  if(!mobile || fieldHeight<=width || top+(HALFTONE_ROWS-1)*pitch<=captionLimit)return pitch;
  const titleLimit=fieldHeight*.15+2.06*Math.min(width*.117,fieldHeight*.065)+12;
  return Math.max(1,Math.min(pitch,(captionLimit-titleLimit)/(HALFTONE_ROWS-1)));
}
export function numberCell(x:number,y:number,box:ArtBox,unit:number){
  const col=Math.floor((x-(box.x+box.width/2))/unit+(bounds.left+bounds.right+1)/2);
  const row=Math.floor((y-(box.y+box.height/2))/unit+(bounds.top+bounds.bottom+1)/2);
  return col>=0&&col<HALFTONE_COLS&&row>=0&&row<HALFTONE_ROWS?row*HALFTONE_COLS+col:-1;
}
export function segment(x:number,y:number,ax:number,ay:number,bx:number,by:number,pitch:number){
  const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1));
  return ease((pitch*.95-Math.hypot(x-ax-t*dx,y-ay-t*dy))/(pitch*.8));
}
export function ring(x:number,y:number,cx:number,cy:number,r:number,pitch:number,diamond=false){
  const distance=diamond?(Math.abs(x-cx)+Math.abs(y-cy))/Math.SQRT2:Math.hypot(x-cx,y-cy);
  const target=diamond?r*Math.PI/4:r; // Equal outline length and lamp energy, rather than a lighter diamond.
  return ease((pitch*.98-Math.abs(distance-target))/(pitch*.8));
}
export function panelPairRadius(box:ArtBox,pitch:number){
  return Math.max(pitch*1.65,Math.min(box.height*.13,box.width*.065));
}
type ConnectorRow={y:number;first:number;last:number};
type ConnectorGrid={pitch:number;x:number;y:number;rows:ConnectorRow[]};
const connectorGrids=new WeakMap<ArtBox,ConnectorGrid>();

// Anchor a single straight row to illuminated edge lamps at both ends.
// The central row can border a near-dark antialias sample on narrow screens.
function chooseRow(x:number,y:number,left:number,right:number,cy:number,r:number,pitch:number,diamond:boolean){
  const center=y+Math.round((cy-y)/pitch)*pitch;
  const towardCenter=center>cy?-pitch:pitch;
  let best={y:center,first:left+r,last:right-r},bestContact=-1;
  for(const step of [0,1,-1,2,-2,3,-3]){
    const rowY=center+step*towardCenter,dy=Math.abs(rowY-cy);
    if(dy>r*.78)continue;
    const circleReach=Math.sqrt((r+.98*pitch)**2-dy**2);
    const targetReach=diamond?Math.SQRT2*(r*Math.PI/4+.98*pitch)-dy:circleReach;
    const first=x+Math.ceil((left+circleReach-x)/pitch)*pitch;
    const last=x+Math.floor((right-targetReach-x)/pitch)*pitch;
    if(last-first<pitch*.99)continue;
    let leftContact=0,rightContact=0;
    for(const offset of [-pitch,0,pitch]){
      const sy=rowY+offset;
      leftContact=Math.max(leftContact,ring(first-pitch,sy,left,cy,r,pitch),ring(first,sy,left,cy,r,pitch));
      rightContact=Math.max(rightContact,ring(last+pitch,sy,right,cy,r,pitch,diamond),ring(last,sy,right,cy,r,pitch,diamond));
    }
    const contact=Math.min(leftContact,rightContact);
    if(contact>bestContact){best={y:rowY,first,last};bestContact=contact}
    if(contact>=.23)break;
  }
  return best;
}
function connectorRows(box:ArtBox,r:number,pitch:number,x:number,y:number){
  const cached=connectorGrids.get(box);
  if(cached&&cached.pitch===pitch){
    const col=(x-cached.x)/pitch,row=(y-cached.y)/pitch;
    if(Math.abs(col-Math.round(col))<1e-6&&Math.abs(row-Math.round(row))<1e-6)return cached.rows;
  }
  const left=box.x+box.width*.12,right=box.x+box.width*.36;
  const rows=[.28,.74].map(v=>chooseRow(x,y,left,right,box.y+v*box.height,r,pitch,v>.5));
  connectorGrids.set(box,{pitch,x,y,rows});
  return rows;
}
function panelConnector(x:number,y:number,row:ConnectorRow,pitch:number,frame:number,guide:number){
  const span=row.last-row.first;
  const write=clamp((frame-454)/14);
  const tip=row.first-pitch/2+(span+pitch)*write;
  const ink=write===1?1:ease((tip-x)/pitch+.5);
  const oldGuide=guide*(1-ink);
  if(span<=0||Math.abs(y-row.y)>pitch*.25||x<row.first-pitch*.25||x>row.last+pitch*.25)return oldGuide;
  const u=clamp((x-row.first)/span);
  const rail=Math.max(oldGuide,(.43+.09*u)*ink);
  if(frame<=468 || frame>=500)return rail;
  const head=row.first+span*clamp((frame-469)/30);
  const passage=ease((1.22-Math.abs(x-head)/pitch)/1.08);
  const arrival=Math.min(ease((frame-468)/3),ease((500-frame)/3));
  return rail+(.98-rail)*passage*arrival;
}
/** Energy targets only: no new lamps, radius, color, renderer or independent clock. */
export function panelMarkLight(x:number,y:number,pitch:number,visual:StaticMark){
  const b=visual.box,px=(u:number)=>b.x+u*b.width,py=(v:number)=>b.y+v*b.height;
  if(visual.stage===0){
    const cell=numberCell(x,y,b,visual.numberPitch??pitch);
    return cell>=0&&halftoneMaskAt(0,cell)?1:0;
  }
  const radius=panelPairRadius(b,pitch);
  let light=0;
  for(const v of [.28,.74]){
    const cy=py(v),left=px(.12),right=px(.36),diamond=v>.5;
    const outline=Math.max(ring(x,y,left,cy,radius,pitch),ring(x,y,right,cy,radius,pitch,diamond));
    const guide=segment(x,y,left+radius+pitch*2,cy,right-radius-pitch*2,cy,pitch)*.24;
    let connector=guide;
    if(visual.frame>454&&outline===0&&Math.abs(y-cy)<=radius&&x>left&&x<right){
      const rows=connectorRows(b,radius,pitch,x,y);
      connector=panelConnector(x,y,rows[diamond?1:0],pitch,visual.frame,guide);
    }
    light=Math.max(light,outline,connector);
  }
  return light;
}

export function panelReadingLayout(width:number,height:number,fieldHeight:number,titleHeight:number,bodyHeight:number){
  const mobile=width<700,pad=mobile?24:48,titleTop=fieldHeight*(mobile?.15:.26);
  const bodyTop=mobile?height-158-bodyHeight:Math.min(height*.64,height-158-bodyHeight);
  const box=mobile?{x:pad,y:titleTop+titleHeight+32,width:width-pad*2,height:bodyTop-52-(titleTop+titleHeight+32)}:{x:width*.48,y:Math.max(110,fieldHeight*.16),width:width*.52-pad,height:height-150-Math.max(110,fieldHeight*.16)};
  return {pad,titleTop,bodyTop,box};
}
export function panelRequiredHeight(width:number,fieldHeight:number,titleHeight:number,bodyHeight:number){
  const titleTop=fieldHeight*(width<700?.15:.26);
  return Math.ceil(Math.max(fieldHeight,650,width<700?titleTop+titleHeight+32+112+52+bodyHeight+158:titleTop+titleHeight+24+bodyHeight+158));
}
