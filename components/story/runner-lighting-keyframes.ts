const WIDTH=1920, HEIGHT=1080;
type Raster=ImageBitmap|HTMLImageElement;
type Blend=readonly [number,number,number];
type Bank={blends:Blend[];images:Blob[]};
const BANK_URL='/art/runner-scroll/final-20261204/lighting-hd.pack';

async function readBank(blob:Blob):Promise<Bank> {
  if (blob.size<12 || blob.size>4_000_000) throw new Error('Invalid lighting bank');
  const prefix=await blob.slice(0,12).arrayBuffer();
  if (new TextDecoder().decode(new Uint8Array(prefix,0,8))!=='EVALIT01') throw new Error('Invalid lighting bank');
  const length=new DataView(prefix).getUint32(8,true), start=12+length;
  if (length>65_536 || start>=blob.size) throw new Error('Invalid lighting metadata');
  const data=JSON.parse(await blob.slice(12,start).text());
  if (data.version!==1 || data.width!==WIDTH || data.height!==HEIGHT || data.frames!==148 || data.fps!==60 || !Array.isArray(data.keys) || data.keys.length!==8 || !Array.isArray(data.blends) || data.blends.length!==148) throw new Error('Invalid lighting metadata');
  let end=0, priorFrame=-1;
  const images:Blob[]=data.keys.map((key:{frame:number;offset:number;length:number})=>{
    if (!Number.isInteger(key.frame) || key.frame<=priorFrame || key.frame>147 || key.offset!==end || !Number.isInteger(key.length) || key.length<=0 || start+end+key.length>blob.size) throw new Error('Invalid lighting photograph');
    priorFrame=key.frame;end+=key.length;
    return blob.slice(start+key.offset,start+end,'image/webp');
  });
  if (data.keys[0].frame!==0 || priorFrame!==147 || start+end!==blob.size) throw new Error('Invalid lighting endpoints');
  const blends:Blend[]=data.blends.map((row:unknown,index:number)=>{
    if (!Array.isArray(row) || row.length!==3) throw new Error('Invalid lighting blend');
    const [a,b,alpha]=row;
    if (!Number.isInteger(a) || !Number.isInteger(b) || a<0 || b<a || b>=8 || !Number.isFinite(alpha) || alpha<0 || alpha>1 || data.keys[a].frame>index || data.keys[b].frame<index) throw new Error('Invalid lighting blend');
    return [a,b,alpha];
  });
  if (!(blends[0][0]===0 && blends[0][2]===0) || !(blends[147][1]===7 && blends[147][2]===1)) throw new Error('Invalid lighting endpoints');
  return {blends,images};
}

// The photographed pose stays fixed in this shot. Full-HD source photographs
// and the measured blend for each of its148 frames retain HD detail without
// downloading or decoding a new full-frame sheet during playback.
export function createRunnerLightingKeyframes(canvas:HTMLCanvasElement, ctx:CanvasRenderingContext2D, bankURL=BANK_URL) {
  const controller=new AbortController();
  const images:Array<Raster|undefined>=new Array(8);
  const objectURLs:string[]=[];
  let prefetching:Promise<void>|undefined, warming:Promise<void>|undefined;
  let bank:Bank|undefined, warmRequested=false;
  let failed=false, ready=false, disposed=false;
  let warmSurface:HTMLCanvasElement|undefined;
  let preparationFrame:number|undefined;
  let releasePreparationTurn:((alive:boolean)=>void)|undefined;

  function preparationTurn():Promise<boolean> {
    if (disposed || failed) return Promise.resolve(false);
    return new Promise(resolve=>{
      releasePreparationTurn=resolve;
      preparationFrame=requestAnimationFrame(()=>{
        preparationFrame=undefined;releasePreparationTurn=undefined;
        resolve(!disposed && !failed);
      });
    });
  }

  function cancelPreparationTurn() {
    if (preparationFrame!==undefined) cancelAnimationFrame(preparationFrame);
    preparationFrame=undefined;
    const resolve=releasePreparationTurn;releasePreparationTurn=undefined;
    resolve?.(false);
  }

  function releaseWarmSurface() {
    if (warmSurface) {warmSurface.width=1;warmSurface.height=1;warmSurface=undefined;}
  }

  function release(image:Raster) {
    if ('close' in image) image.close();
    else image.removeAttribute('src');
  }

  function releaseImages() {
    for (const image of images) if (image) release(image);
    images.fill(undefined);
    for (const url of objectURLs) URL.revokeObjectURL(url);
    objectURLs.length=0;
  }

  function prefetch() {
    if (prefetching || disposed) return;
    prefetching=(async()=>{
      const response=await fetch(bankURL,{cache:'force-cache',priority:'low',signal:controller.signal});
      if (!response.ok) throw new Error('Lighting bank unavailable');
      const decoded=await readBank(await response.blob());
      if (!disposed && !failed) bank=decoded;
    })().catch(()=>{
      if (!disposed) {failed=true;controller.abort();bank=undefined;}
    });
    if (warmRequested) startWarm();
  }

  async function decode(blob:Blob):Promise<Raster> {
    if (typeof createImageBitmap==='function') {
      try {return await createImageBitmap(blob,{premultiplyAlpha:'premultiply',colorSpaceConversion:'none'});}
      catch { /* Older decoders can still use the same photographed frame. */ }
    }
    if (disposed || failed) throw new Error('Lighting preparation canceled');
    const image=new Image(), url=URL.createObjectURL(blob);
    objectURLs.push(url);
    image.decoding='async';image.src=url;
    await image.decode();
    return image;
  }

  function startWarm() {
    if (warming || disposed || !prefetching) return;
    warming=(async()=>{
      await prefetching;
      if (disposed || failed || !bank) return;
      const current=bank;
      let warmContext:CanvasRenderingContext2D|null=null;
      for (let index=0;index<current.images.length;index++) {
        if (!await preparationTurn() || disposed || failed) return;
        if (!warmSurface) {
          warmSurface=document.createElement('canvas');
          warmSurface.width=WIDTH;warmSurface.height=HEIGHT;
          warmContext=warmSurface.getContext('2d',{alpha:false});
        }
        const blob=current.images[index];
        if (!blob) throw new Error('Lighting frame unavailable');
        const image=await decode(blob);
        if (disposed || failed) {release(image);return;}
        if (image.width!==WIDTH || image.height!==HEIGHT) {release(image);throw new Error('Invalid lighting dimensions');}
        images[index]=image;
        if (warmContext) warmContext.drawImage(image,0,0);
      }
      current.images.length=0;
      if (!await preparationTurn() || disposed || failed) return;
      // Release the scratch allocation before the first visible frame.
      releaseWarmSurface();
      if (!disposed && !failed) {
        ready=true;
        canvas.dispatchEvent(new Event('eva-backlight-ready'));
      }
    })().catch(()=>{
      if (!disposed) failed=true;
      cancelPreparationTurn();releaseWarmSurface();
      releaseImages();if (bank) bank.images.length=0;
    });
  }

  function warm() {
    warmRequested=true;
    // The primary film owns delivery until the caller explicitly permits it.
    // Requesting preparation alone must never start a competing download.
    if (prefetching) startWarm();
  }

  function draw(frame:number) {
    if (!ready || disposed || !bank) return false;
    const row=bank.blends[Math.max(0,Math.min(147,Math.round(frame)))];
    const first=images[row[0]], second=images[row[1]], alpha=row[2];
    if (!first || !second) return false;
    if (canvas.width!==WIDTH || canvas.height!==HEIGHT) {canvas.width=WIDTH;canvas.height=HEIGHT;}
    ctx.save();
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    if (alpha===1) ctx.drawImage(second,0,0);
    else {
      ctx.drawImage(first,0,0);
      if (alpha>0) {ctx.globalAlpha=alpha;ctx.drawImage(second,0,0);}
    }
    ctx.restore();
    if (warmSurface) {warmSurface.width=1;warmSurface.height=1;warmSurface=undefined;}
    return true;
  }

  function dispose() {
    disposed=true;ready=false;cancelPreparationTurn();controller.abort();
    releaseImages();if (bank) bank.images.length=0;bank=undefined;
    releaseWarmSurface();
  }

  return {prefetch,warm,draw,dispose,get failed(){return failed;},get ready(){return ready;}};
}
