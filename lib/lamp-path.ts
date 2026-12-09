export const clamp=(n:number)=>Math.max(0,Math.min(1,n));
export const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t)};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;

// The formed fork and both handoffs use this same spatial light profile.
// Radius and edge softness are in lamp pitches, independent of viewport.
export const forkBranchProfile=(u:number)=>smooth((u-.12)/.77);
export const lampStroke=(distance:number,pitch:number,radius=2.1,softness=1.2)=>
  smooth((radius-distance/pitch)/softness);
