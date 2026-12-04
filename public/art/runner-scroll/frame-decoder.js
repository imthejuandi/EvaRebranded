// Prepare small, fully rasterized cells outside the presentation thread.
self.onmessage = async ({data}) => {
  const {id, path, count, width, height, alpha = false, trim = false, bounds} = data;
  const frames = [], offsets = [];
  let decoded;
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error('Frame sheet request failed with ' + response.status);
    decoded = await createImageBitmap(await response.blob());
    // Bounds come from the exact lossless alpha in each runtime sheet.
    // Invalid/missing metadata retains the original full-cell decoder.
    const useBounds=alpha&&trim&&Array.isArray(bounds)&&bounds.length===count&&bounds.every(box=>
      Array.isArray(box)&&box.length===4&&box.every(Number.isInteger)&&
      box[0]>=0&&box[1]>=0&&box[2]>box[0]&&box[3]>box[1]&&box[2]<=width&&box[3]<=height);
    const canvas = new OffscreenCanvas(useBounds?1:width, useBounds?1:height);
    const context = canvas.getContext('2d', {alpha, willReadFrequently: true});
    if (!context) throw new Error('Frame raster context unavailable');
    for (let index = 0; index < count; index++) {
      const x = index % 6 * width;
      const y = Math.floor(index / 6) * height;
      if(useBounds){
        const [left,top,right,bottom]=bounds[index], w=right-left, h=bottom-top;
        if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
        else context.clearRect(0,0,w,h);
        context.drawImage(decoded,x+left,y+top,w,h,0,0,w,h);
        // Force a small, independent pixel raster in the worker. This keeps
        // all photographic alpha/RGB exact without lazy main-thread decoding,
        // a full-cell readback, or a full-cell JavaScript alpha scan.
        frames.push(await createImageBitmap(context.getImageData(0,0,w,h)));
        offsets.push({x:left,y:top});
        continue;
      }
      if (alpha) context.clearRect(0, 0, width, height);
      context.drawImage(decoded, x, y, width, height, 0, 0, width, height);
      // Raw pixels ensure the transferred frame contains no lazy WebP work.
      const pixels = context.getImageData(0, 0, width, height);
      if (alpha && trim) {
        // Retain every nonzero-alpha pixel, including the photographic fringe.
        // The tall support plane is mostly empty: transfer only its occupied
        // rectangle and its exact original offset instead of 30 full planes.
        let left=width, top=height, right=-1, bottom=-1;
        for (let py=0;py<height;py++) for (let px=0;px<width;px++) {
          if (pixels.data[(py*width+px)*4+3]===0) continue;
          if(px<left)left=px;if(px>right)right=px;
          if(py<top)top=py;if(py>bottom)bottom=py;
        }
        if(right<left) {left=0;top=0;right=0;bottom=0;}
        frames.push(await createImageBitmap(pixels,left,top,right-left+1,bottom-top+1));
        offsets.push({x:left,y:top});
      } else frames.push(await createImageBitmap(pixels));
    }
    self.postMessage({id, frames, ...(alpha && trim ? {offsets} : {})}, frames);
  } catch (error) {
    for (const frame of frames) frame.close();
    self.postMessage({id, error: error instanceof Error ? error.message : 'Frame preparation failed'});
  } finally {
    decoded?.close();
  }
};
