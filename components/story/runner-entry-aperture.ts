// The incoming wide shot shares the narrow native runner’s feather on its first frame.
export function drawEntryAperture(canvas:HTMLCanvasElement,stage:DOMRect,runner:DOMRect,ink:string,mobile:boolean){
  const w=Math.round(stage.width), h=Math.round(stage.height);
  if(!w||!h||!runner.width||!runner.height)return;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.fillStyle=ink;
  ctx.fillRect(0,0,w,h);
  ctx.save();
  ctx.translate(runner.left-stage.left,runner.top-stage.top);
  ctx.scale(runner.width,runner.height);
  ctx.globalCompositeOperation='destination-out';
  const hole=ctx.createRadialGradient(.5,.5,0,.5,.5,Math.SQRT1_2);
  hole.addColorStop(0,'#000');hole.addColorStop(.36,'#000');hole.addColorStop(.73,'transparent');hole.addColorStop(1,'transparent');
  ctx.fillStyle=hole;
  ctx.fillRect(0,0,1,1);
  if(!mobile){
    ctx.globalCompositeOperation='source-over';
    const sides=ctx.createLinearGradient(0,0,1,0);
    // Canvas interpolates the color channels as well as alpha. Preserve ink RGB
    // at zero alpha to avoid two darker bands in otherwise uniform negative space.
    const clearInk=ink.startsWith('#')?ink+'00':ink.replace(')',' / 0)');
    sides.addColorStop(0,ink);sides.addColorStop(.14,clearInk);sides.addColorStop(.86,clearInk);sides.addColorStop(1,ink);
    ctx.fillStyle=sides;ctx.fillRect(0,0,1,1);
  }
  ctx.restore();
}
