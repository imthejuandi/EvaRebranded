// Every element already has its own entrance easing. Reverse its authored clock at the original rate.
export function signalTravelMs(startSeconds:number,firstVisibleAt:number,entranceRate:number){
  return Math.max(0,startSeconds-firstVisibleAt)*1000/entranceRate;
}
export function signalVisualEnd(startFrame:number,letterCount:number){
  return (startFrame+Math.max(23,20+Math.max(0,letterCount-1)*.18))/24;
}
export function signalRevealAt(entranceSeconds:number,freezeAt:number|null,progress:number|null,firstVisibleAt:number){
  if(progress===null || freezeAt===null)return entranceSeconds;
  const floor=Math.min(freezeAt,firstVisibleAt);
  return floor+(freezeAt-floor)*(1-Math.max(0,Math.min(1,progress)));
}
