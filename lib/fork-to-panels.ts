import {clamp, smooth, mix, forkBranchProfile, lampStroke} from './lamp-path.ts';
import {panelPairRadius, ring, segment, type PanelVisual} from './panel-choice-art.ts';

type Fork = {startX:number; endX:number; centerY:number; halfGap:number; spread:number};
type Point = {x:number; y:number};
const turn=2*Math.PI;
const during=(t:number,start:number,end:number)=>smooth((t-start)/(end-start));

// The fork's horizontal tip turns back into the first outline. Sample only
// the lit length of this temporary curve, once per frame, in canvas coordinates.
function bentTip(start:Point, end:Point, reach:number, tail:number, head:number){
  const pieces=[];
  const at=(u:number)=>{
    const v=1-u;
    return {
      x:v*v*v*start.x+3*v*v*u*(start.x+reach)+3*v*u*u*(end.x+reach)+u*u*u*end.x,
      y:mix(start.y,end.y,u*u*(3-2*u)),
    };
  };
  let a=at(tail);
  for(let i=1;i<=16 && head>tail;i++){
    const b=at(mix(tail,head,i/16));
    const dx=b.x-a.x,dy=b.y-a.y;
    pieces.push({x:a.x,y:a.y,dx,dy,inv:1/(dx*dx+dy*dy||1)});
    a=b;
  }
  return pieces;
}

// Both rows have the same writing clock. Each lights its right outline from
// the incoming branch, then feeds its left outline at the shared inner edge.
export function forkToPanels(visual:PanelVisual,pitch:number,fork:Fork){
  const t=clamp((visual.frame-418)/36);
  const b=visual.box,r=panelPairRadius(b,pitch),left=b.x+.12*b.width,right=b.x+.36*b.width;
  const forkTail=forkBranchProfile(t/.47), bridgeHead=during(t,0,.36), bridgeTail=during(t,.40,.63);
  const rightTurn=during(t,.31,.91), leftTurn=during(t,.60,1);
  const feed=during(t,.50,.65), forkX=mix(fork.startX,fork.endX,forkTail);
  const rows=[-1,1].map(sign=>{
    const y=b.y+b.height*(sign<0?.28:.74), tipY=fork.centerY+sign*fork.halfGap;
    const diamond=sign>0, rightRadius=diamond?r*Math.PI/(2*Math.SQRT2):r;
    const phase0=-sign*Math.PI/2, dir=-sign;
    const edge=phase0+dir*turn*rightTurn;
    const reach=diamond?rightRadius/(Math.abs(Math.cos(edge))+Math.abs(Math.sin(edge))):r;
    const leftEdge=-dir*turn*leftTurn;
    const frontX=mix(right-rightRadius,left+r,feed);
    return {sign,y,diamond,phase0,dir,frontX,
      bridge:bentTip({x:fork.endX,y:tipY},{x:right,y:y-sign*rightRadius},
        Math.min(3*pitch,r*.72),bridgeTail,bridgeHead),
      rightHead:{x:right+reach*Math.cos(edge),y:y+reach*Math.sin(edge)},
      leftHead:{x:left+r*Math.cos(leftEdge),y:y+r*Math.sin(leftEdge)}};
  });

  function writeRing(x:number,y:number,cx:number,cy:number,angle:number,dir:number,
                     amount:number,head:Point,diamond:boolean){
    if(amount<=0)return 0;
    const ink=ring(x,y,cx,cy,r,pitch,diamond);
    if(amount>=1)return ink;
    const phase=(dir*(Math.atan2(y-cy,x-cx)-angle)/turn+2)%1;
    const cap=lampStroke(Math.hypot(x-head.x,y-head.y),pitch,.98+.43*Math.sin(Math.PI*amount),.8);
    return Math.max(phase<=amount?ink:0,cap);
  }

  return (x:number,y:number)=>{
    let light=0;
    if(forkTail<1){
      const sx=Math.min(fork.endX,Math.max(forkX,x));
      const offset=fork.halfGap*fork.spread*forkBranchProfile((sx-fork.startX)/(fork.endX-fork.startX));
      light=lampStroke(Math.hypot(x-sx,Math.abs(y-fork.centerY)-offset),pitch);
    }
    for(const row of rows){
      const {y:cy,dir,phase0,diamond}=row;
      if(Math.abs(y-cy)<=r*1.12+2.1*pitch){
        light=Math.max(light,writeRing(x,y,right,cy,phase0,dir,rightTurn,row.rightHead,diamond),
          writeRing(x,y,left,cy,0,-dir,leftTurn,row.leftHead,false));
        if(feed>0 && x>=row.frontX-pitch){
          const connector=.24*segment(x,y,left+r+2*pitch,cy,right-r-2*pitch,cy,pitch);
          light=Math.max(light,connector);
        }
        if(feed>0 && feed<1){
          const pen=lampStroke(Math.hypot(x-row.frontX,y-cy),pitch,1.3,.8);
          light=Math.max(light,pen*Math.sin(Math.PI*feed));
        }
      }
      for(const s of row.bridge){
        if(Math.min(s.x,s.x+s.dx)-x>2.1*pitch || x-Math.max(s.x,s.x+s.dx)>2.1*pitch
          || Math.min(s.y,s.y+s.dy)-y>2.1*pitch || y-Math.max(s.y,s.y+s.dy)>2.1*pitch)continue;
        const u=clamp(((x-s.x)*s.dx+(y-s.y)*s.dy)*s.inv);
        const radius=mix(2.1,.98,bridgeTail);
        light=Math.max(light,lampStroke(Math.hypot(x-s.x-u*s.dx,y-s.y-u*s.dy),pitch,radius,Math.min(1.2,radius)));
      }
    }
    return light;
  };
}
