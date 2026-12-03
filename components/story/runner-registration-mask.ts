export type RunnerRegistrationMask={left:number;top:number;width:number;height:number;field:string;sides:boolean};

/** Prepare the existing native feather in source-cell space, once per layout. */
export function runnerRegistrationOverlay(width:number,height:number,mask:RunnerRegistrationMask) {
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d');
  if(!context)return null;
  context.fillStyle=mask.field;context.fillRect(0,0,width,height);
  context.save();context.translate(mask.left,mask.top);context.scale(mask.width,mask.height);
  context.globalCompositeOperation='destination-out';
  const hole=context.createRadialGradient(.5,.5,0,.5,.5,Math.SQRT1_2);
  hole.addColorStop(0,'#000');hole.addColorStop(.36,'#000');hole.addColorStop(.73,'transparent');hole.addColorStop(1,'transparent');
  context.fillStyle=hole;context.fillRect(0,0,1,1);
  if(mask.sides){
    context.globalCompositeOperation='source-over';
    const clear=mask.field.startsWith('#')?mask.field+'00':mask.field.replace(')',' / 0)');
    const sides=context.createLinearGradient(0,0,1,0);
    sides.addColorStop(0,mask.field);sides.addColorStop(.14,clear);sides.addColorStop(.86,clear);sides.addColorStop(1,mask.field);
    context.fillStyle=sides;context.fillRect(0,0,1,1);
  }
  context.restore();return canvas;
}
