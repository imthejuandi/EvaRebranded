/** Camera for the only permitted clear actor: raw79bc94ca, frames0..112.
 * Uniform affine projection only. No anatomical deformation or post-stop move. */
export type RawPose={scale:number;x:number;y:number};
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease5=(v:number)=>{const t=clamp(v);return t*t*t*(10+t*(-15+6*t));};
export function rawDesktopEnd(width:number,height:number):RawPose{
 const scale=Math.max(width/1920,.912*height/1080);
 return {scale,x:0,y:Math.max(0,height-1080*scale)};
}
/** Measured first0..10 native optical trend. During first4 source frames the
 * inverse keeps apparent size fixed while native gait continues at1x.
 * The cancellation releases smoothly4..10; full stage framing lands by60,
 * before the original source trail reaches its left edge at63. */
export function rawDesktopCamera(frame:number,width:number,height:number,start:RawPose):RawPose{
 const f=Math.max(0,Math.min(112,frame)),end=rawDesktopEnd(width,height);
 if(f>=60)return end;
 const u=clamp((f-4)/6),counterFrame=f<=4?f:f<10?4+6*(u-u*u*u+.5*u*u*u*u):7;
 const optics=(n:number)=>{
  const g=Math.exp(.0165723393390569*n-.000181747944531687*n*n);
  return {g,qx:970-.81289341577695*n-.0490065474891454*n*n,qy:184-5.83265311633553*n+.938000090586177*n*n};
 };
 const c=optics(counterFrame),k=1/c.g,tx=970-c.qx*k,ty=184-c.qy*k;
 const terminal=optics(7),ik=1/terminal.g,itx=970-terminal.qx*ik,ity=184-terminal.qy*ik;
 const baseEnd={scale:end.scale/ik,x:end.x-(end.scale/ik)*itx,y:end.y-(end.scale/ik)*ity};
 const move=ease5((f-10)/50),base={scale:start.scale+(baseEnd.scale-start.scale)*move,x:start.x+(baseEnd.x-start.x)*move,y:start.y+(baseEnd.y-start.y)*move};
 return {scale:base.scale*k,x:base.x+base.scale*tx,y:base.y+base.scale*ty};
}
