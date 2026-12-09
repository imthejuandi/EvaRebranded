import {livingLamp,lampSeed} from './living-lamp.ts';
import {halftoneMaskAt,HALFTONE_COLS,HALFTONE_ROWS} from './halftone-motion.ts';
import {signalLabels} from './analog-motion.ts';
import {panelMarkLight,panelVisualReveal,type PanelVisual} from './panel-choice-art.ts';
import {forkBranchProfile,lampStroke} from './lamp-path.ts';
import {questionLampField} from './panel-lamp-handoff.ts';
import {forkToPanels} from './fork-to-panels.ts';
export const BODY_RESOLVE_START=165,BODY_RESOLVE_END=390;
// Hold each complete reading longer while the same field clock keeps moving.
export const BODY_NUMBER_DURATION=831;
export const BODY_SIGNAL_DURATION=BODY_RESOLVE_END+BODY_NUMBER_DURATION;
export const bodySignalStops=[0,BODY_RESOLVE_END,BODY_RESOLVE_END+420,BODY_RESOLVE_END+750];
export function bodyNumberPhase(frame:number){
 const f=Math.max(0,frame-BODY_RESOLVE_END);
 return f<540?Math.max(0,Math.min(1,(f-200)/110)):1+Math.max(0,Math.min(1,(f-540)/110));
}
export const bodySignalLabels=['Tu cuerpo',...signalLabels];
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t)};
const quietSpot=(x:number,y:number,cx:number,cy:number,sx:number,sy:number)=>smooth((Math.hypot((x-cx)/sx,(y-cy)/sy)-.9)/.65);
export const bodyTitleTravel=(frame:number)=>smooth((frame-(BODY_RESOLVE_END-100))/100);
export function bodySignalChapter(frame:number){const phase=bodyNumberPhase(frame);return frame<BODY_RESOLVE_END?0:phase<.5?1:phase<1.5?2:3}
export function bodySignalLayout(width:number,height:number){
 const mobile=width<700,availableWidth=width*(mobile?.91:.54);
 const fieldHeight=mobile?Math.min(height*.33,height-216-height*.34):height*.73;
 const pitch=Math.min(availableWidth/(HALFTONE_COLS+2),fieldHeight/(HALFTONE_ROWS+2));
 const left=(mobile?width*.045:width*.45)+(availableWidth-HALFTONE_COLS*pitch)/2;
 const top=height*(mobile?.34:.15)+(fieldHeight-HALFTONE_ROWS*pitch)/2;
 return {width,height,mobile,pitch,left,top};
}
export function bodyLampGuidance(progress:number,col:number,row:number){
 const delay=.12*clamp(row/(HALFTONE_ROWS-1))+.06*lampSeed(col,row);
 return smooth((progress-delay)/(1-delay));
}
type Site={x:number;y:number;col:number;row:number;maskIndex:number;quiet:number;seed:number;delay:number;orbLight:number};
const cache=new Map<string,{layout:ReturnType<typeof bodySignalLayout>;sites:Site[]}>();
function screen(width:number,height:number,panelSequence:boolean,extentHeight=height){
 const key=`${width}/${height}/${panelSequence}/${extentHeight}`,cached=cache.get(key);if(cached)return cached;
 const layout=bodySignalLayout(width,height),{mobile,pitch,left,top}=layout,sites:Site[]=[];
 // Sample the original glyphs into the clear space between headline and caption.
 // The underlying physical lamp grid never changes, including during a fork.
 const captionLimit=height-288;
 const compact=panelSequence && mobile && height>width && top+(HALFTONE_ROWS-1)*pitch>captionLimit;
 const titleLimit=height*.15+2.06*Math.min(width*.117,height*.065)+12;
 const glyphPitch=compact?Math.max(1,Math.min(pitch,(captionLimit-titleLimit)/(HALFTONE_ROWS-1))):pitch;
 const glyphTop=compact?captionLimit-(HALFTONE_ROWS-1)*glyphPitch:top;
 const midCol=(HALFTONE_COLS-1)/2;
 const orbRadius=compact?Math.max(12,(captionLimit-titleLimit)*.48):Math.min(width*(mobile?.49:.27),height*.3);
 const orbCenterY=compact?(captionLimit+titleLimit)/2:height*.48;
 for(let row=Math.floor(-top/pitch)-1;row<=Math.ceil((extentHeight-top)/pitch)+1;row++)for(let col=Math.floor(-left/pitch)-1;col<=Math.ceil((width-left)/pitch)+1;col++){
  const x=left+col*pitch,y=top+row*pitch;
  const introFont=mobile?Math.min(width*.109,height*.059):width*.047;
  const titleHeight=introFont*3.18;
  const title=quietSpot(x,y,mobile?width*.5:48+width*.215,height*(mobile?.15:.26)+titleHeight/2,width*(mobile?.75:.36),titleHeight*.9);
  const caption=quietSpot(x,y,mobile?width*.5:210,mobile?height-155:height*.7,width*(mobile?.8:.3),mobile?95:120);
  const kicker=quietSpot(x,y,width*.5,mobile?55:70,width*.85,26);
  const controls=quietSpot(x,y,width*.5,height-38,width*.9,35);
  const quiet=title*caption*kicker*controls;
  const seed=lampSeed(col,row),delay=.12*clamp(row/(HALFTONE_ROWS-1))+.06*seed;
  const distance=Math.hypot((x-width*(mobile?.5:.73))/orbRadius,(y-orbCenterY)/orbRadius);
  const orbLight=smooth((1.12-distance)/.4)*Math.sqrt(Math.max(0,1-Math.min(1,distance*.82)**2));
  const maskCol=compact?Math.round(midCol+(col-midCol)*pitch/glyphPitch):col;
  const maskRow=compact?Math.round((y-glyphTop)/glyphPitch):row;
  const maskIndex=maskCol>=0&&maskCol<HALFTONE_COLS&&maskRow>=0&&maskRow<HALFTONE_ROWS?maskRow*HALFTONE_COLS+maskCol:-1;
  sites.push({x,y,col,row,seed,delay,maskIndex,quiet,orbLight});
 }
 if(cache.size>5)cache.clear();const result={layout:extentHeight===height?layout:{...layout,height:extentHeight},sites};cache.set(key,result);return result;
}
type SignalFork = {mix:number;spread:number;startX:number;endX:number;centerY:number;halfGap:number};

/** Two arms share the same origin, lamp grid and material clock. */
function forkLight(x:number,y:number,pitch:number,fork:SignalFork){
 const u=(x-fork.startX)/(fork.endX-fork.startX);
 const offset=fork.halfGap*fork.spread*forkBranchProfile(u);
 const dx=Math.max(fork.startX-x,0,x-fork.endX);
 const dy=Math.abs(y-fork.centerY)-offset;
 return lampStroke(Math.hypot(dx,dy),pitch);
}

/** Gradual light guidance reveals numerals inside the continuous living field. */
export function bodySignalState(frame:number,width=1440,height=900,options:{materialFrame?:number;orb?:number;language?:'es'|'en';fork?:SignalFork;panelVisual?:PanelVisual;panelUnderlay?:PanelVisual;extentHeight?:number}={}){
 const f=Math.max(0,Math.min(BODY_SIGNAL_DURATION-1,frame));
 const materialFrame=options.materialFrame??f,orb=clamp(options.orb??0);
 const progress=clamp((f-BODY_RESOLVE_START)/(BODY_RESOLVE_END-BODY_RESOLVE_START)),resolve=smooth(progress);
 const {sites,layout}=screen(width,height,!!options.fork,options.extentHeight),{pitch}=layout;
 const phase=bodyNumberPhase(f);
 const source=options.panelUnderlay;
 const scene=source??(options.panelVisual?.stage===1?options.panelVisual:undefined);
 const mark=options.panelVisual?.stage===1?undefined:options.panelVisual;
 const closing=mark?.stage===3 && mark.frame>418 && mark.frame<454
   ? mark : undefined;
 const handoff=closing&&options.fork?forkToPanels(closing,pitch,options.fork):scene&&options.fork?questionLampField(scene,pitch,options.fork):undefined;
 const stemMaterial=closing?1-smooth((closing.frame-418)/36):source?.stage===1?smooth((source.frame-200)/24):0;
 const points=sites.map(p=>{
  const lamp=livingLamp(p.col,p.row,materialFrame,p.seed);
  if(handoff){
   const veil=.2+.8*p.quiet,floor=layout.mobile?.14:.10;
   const base=(lamp.light*(.12+.11*stemMaterial)+.025+.01*stemMaterial)*veil;
   const ink=.94+.06*lamp.light+stemMaterial*(.06*lamp.light-.06);
   const energy=base+(1-base)*ink*handoff(p.x,p.y);
   return {x:p.x,y:p.y,r:pitch*lamp.radius,opacity:floor+(1-floor)*energy,on:false};
  }
  const on=p.maskIndex>=0&&halftoneMaskAt(phase,p.maskIndex,options.language);
  // A soft downward drift with fine lamp variation; one easing curve per lamp.
  const local=smooth((progress-p.delay)/(1-p.delay));
  // Glyphs are an energy bias inside this field, not a second image or radius target.
  const bias=on?.84:(.035-.77*lamp.light);
  // The text veil dims light instead of removing lamps, including behind mobile letters.
  const veil=.2+.8*p.quiet;
  const glyphEnergy=clamp(lamp.light*veil+local*bias*(on?1:veil));
  const orbEnergy=clamp((lamp.light*(.08+.92*p.orbLight)+.16*p.orbLight)*veil);
  let energy=glyphEnergy*(1-orb)+orbEnergy*orb;
  if(options.fork && options.fork.mix>0){
   const fork=options.fork,light=forkLight(p.x,p.y,pitch,fork);
   const background=clamp(lamp.light*.23+.035)*veil;
   const pathEnergy=background+(1-background)*light*(.88+.12*lamp.light);
   energy+=(pathEnergy-energy)*fork.mix;
  }
  if(mark){
   const light=panelMarkLight(p.x,p.y,pitch,mark);
   const background=clamp(lamp.light*.12+.025)*veil;
   const target=background+(1-background)*light*(.94+.06*lamp.light);
   const reveal=panelVisualReveal(mark);
   energy+=(target-energy)*reveal;
  }
  const floor=layout.mobile?.14:.10;
  const opacity=floor+(1-floor)*energy;
  return {x:p.x,y:p.y,r:pitch*lamp.radius,opacity,on};
 });
 return {frame:f,materialFrame,orb,resolve,fork:options.fork,panelVisual:options.panelVisual,fieldHeight:height,chapter:bodySignalChapter(f),phase:f<BODY_RESOLVE_START?'body' as const:f<BODY_RESOLVE_END?'interpret' as const:'data' as const,points,layout};
}
