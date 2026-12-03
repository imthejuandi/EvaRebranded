const start=67/24,stop=106/24,edge=.18,full=119/24;
const saved=(stop-start)*(1-1/1.30);

// Inverse of the authored MP4 retime, so the typography still lands on the
// same runner poses rather than moving earlier in the shot by percentage.
const playTime = (source: number) => {
  if(source<=start)return source;
  if(source>=stop)return source-saved;
  const x=(source-start)/(stop-start);
  const mid=(u: number)=>u*u*u*(1-.5*u);
  const s=x<edge?edge*mid(x/edge):x<1-edge?x-edge/2:1-edge-edge*mid((1-x)/edge);
  return source-saved*s/(1-edge);
};
export function pacedApproachSourceProgress(p: number) {
  if(p<=0)return 0;
  if(p>=1)return 1;
  const t=p*(full-saved);
  if(t<=start)return t/full;
  if(t>=stop-saved)return (t+saved)/full;
  let lo=start,hi=stop;
  for(let n=0;n<16;n++){const m=(lo+hi)/2;if(playTime(m)<t)lo=m;else hi=m;}
  return (lo+hi)/(2*full);
}
