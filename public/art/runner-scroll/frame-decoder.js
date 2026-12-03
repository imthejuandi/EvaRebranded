// Prepare small, fully rasterized cells outside the presentation thread.
self.onmessage = async ({data}) => {
  const {id, path, count, width, height} = data;
  const frames = [];
  let decoded;
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error('Frame sheet request failed with ' + response.status);
    decoded = await createImageBitmap(await response.blob());
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d', {alpha: false, willReadFrequently: true});
    if (!context) throw new Error('Frame raster context unavailable');
    for (let index = 0; index < count; index++) {
      const x = index % 6 * width;
      const y = Math.floor(index / 6) * height;
      context.drawImage(decoded, x, y, width, height, 0, 0, width, height);
      // Raw pixels ensure the transferred frame contains no lazy WebP work.
      const pixels = context.getImageData(0, 0, width, height);
      frames.push(await createImageBitmap(pixels));
    }
    self.postMessage({id, frames}, frames);
  } catch (error) {
    for (const frame of frames) frame.close();
    self.postMessage({id, error: error instanceof Error ? error.message : 'Frame preparation failed'});
  } finally {
    decoded?.close();
  }
};
