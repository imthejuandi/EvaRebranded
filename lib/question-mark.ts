import type {ArtBox} from './panel-choice-art.ts';
import {clamp, forkBranchProfile, lampStroke, mix, smooth} from './lamp-path.ts';

type Fork = {startX:number; endX:number; centerY:number};
type Point = {x:number; y:number};
type Segment = {a:Point; b:Point; from:number; length:number};

// Flatten each cubic once per field. Distances along the resulting stroke
// control which neighboring lamps the pen has reached.
function cubic(points:Point[], c1:Point, c2:Point, end:Point) {
  const start=points[points.length-1];
  for(let i=1;i<=10;i++){
    const t=i/10, s=1-t;
    points.push({
      x:s*s*s*start.x+3*s*s*t*c1.x+3*s*t*t*c2.x+t*t*t*end.x,
      y:s*s*s*start.y+3*s*s*t*c1.y+3*s*t*t*c2.y+t*t*t*end.y,
    });
  }
}

function segments(points:Point[], from=0) {
  const parts:Segment[]=[];
  for(let i=1;i<points.length;i++){
    const a=points[i-1], b=points[i], length=Math.hypot(b.x-a.x,b.y-a.y);
    if(length>0)parts.push({a,b,from,length});
    from+=length;
  }
  return {parts,end:from};
}

// Trim the stroke at its two writing fronts. The round caps illuminate
// successive sites, and even a partially written stroke keeps its full ink.
function trim(parts:Segment[], start:number, end:number, margin:number) {
  return parts.flatMap(({a,b,from,length})=>{
    const low=clamp((start-from)/length), high=clamp((end-from)/length);
    if(low>=high)return [];
    const x=mix(a.x,b.x,low), y=mix(a.y,b.y,low);
    const x2=mix(a.x,b.x,high), y2=mix(a.y,b.y,high);
    const dx=x2-x, dy=y2-y;
    const length2=dx*dx+dy*dy;
    if(length2<1e-12)return [];
    return [{x,y,dx,dy,inv:1/length2,left:Math.min(x,x2)-margin,right:Math.max(x,x2)+margin,
      top:Math.min(y,y2)-margin,bottom:Math.max(y,y2)+margin}];
  });
}

export function questionMarkField(box:ArtBox,pitch:number,frame:number,fork:Fork):(x:number,y:number)=>number {
  if(frame<=100)return ()=>0;
  if(frame>=224)return (x,y)=>lampStroke(Math.hypot(Math.max(fork.startX-x,0,x-fork.endX),y-fork.centerY),pitch);

  const size=Math.min(box.height*.82,box.width*1.3);
  const point=(x:number,y:number):Point=>({x:box.x+box.width/2+x*size,y:box.y+box.height/2+y*size});
  const hook=[point(-.25,-.206)];
  cubic(hook,point(-.247,-.353),point(-.124,-.443),point(.021,-.443));
  cubic(hook,point(.161,-.443),point(.247,-.371),point(.247,-.242));
  cubic(hook,point(.247,-.130),point(.189,-.078),point(.115,-.025));
  cubic(hook,point(.032,.034),point(0,.076),point(0,.180));
  hook.push(point(0,.197));

  const dot=point(0,.425), ink=Math.max(1.22,Math.min(2.1,size*.054/pitch));
  const body=segments(hook);
  const entry=clamp((frame-100)/26), exit=clamp((frame-200)/24);
  let start=0, end=body.end*smooth(entry/.88), parts=body.parts;
  let dotGrowth=smooth((entry-.74)/.26);
  if(exit>0){
    // The lower tip writes through the detached dot and bends left into the
    // original fork. The upper hook unwrites from its free end behind it.
    const bridge=[hook[hook.length-1],dot];
    cubic(bridge,point(0,.455),{x:mix(dot.x,fork.endX,.38),y:fork.centerY},{x:fork.endX,y:fork.centerY});
    const turn=segments(bridge,body.end);
    const stem=segments([{x:fork.endX,y:fork.centerY},{x:fork.startX,y:fork.centerY}],turn.end);
    parts=[...parts,...turn.parts,...stem.parts];
    start=turn.end*forkBranchProfile(exit);
    end=mix(body.end,stem.end,smooth(exit));
    const dotContact=body.end+Math.hypot(bridge[0].x-dot.x,bridge[0].y-dot.y);
    dotGrowth=1-smooth((end-dotContact)/(2*pitch));
  }
  const radius=mix(ink,2.1,smooth(exit))*clamp(end/pitch);
  const active=trim(parts,start,end,radius*pitch);
  const darkDistance2=(radius*pitch)**2;
  const dotRadius=Math.max(1.85,ink*1.22)*dotGrowth;
  const area={
    left:Math.min(...active.map(s=>s.left),dot.x-dotRadius*pitch),
    right:Math.max(...active.map(s=>s.right),dot.x+dotRadius*pitch),
    top:Math.min(...active.map(s=>s.top),dot.y-dotRadius*pitch),
    bottom:Math.max(...active.map(s=>s.bottom),dot.y+dotRadius*pitch),
  };
  return (x,y)=>{
    if(x<area.left||x>area.right||y<area.top||y>area.bottom)return 0;
    let distance2=darkDistance2;
    for(const s of active){
      if(x<s.left||x>s.right||y<s.top||y>s.bottom)continue;
      const t=clamp(((x-s.x)*s.dx+(y-s.y)*s.dy)*s.inv);
      const dx=x-s.x-t*s.dx, dy=y-s.y-t*s.dy;
      distance2=Math.min(distance2,dx*dx+dy*dy);
    }
    const stroke=distance2<darkDistance2?lampStroke(Math.sqrt(distance2),pitch,radius,Math.min(1.2,radius)):0;
    const pointLight=dotRadius>0?lampStroke(Math.hypot(x-dot.x,y-dot.y),pitch,dotRadius,1.2):0;
    return Math.max(stroke,pointLight);
  };
}
