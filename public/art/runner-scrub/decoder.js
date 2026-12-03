/** Seek-free AVC decoder for the EVA runner. This module is also a dedicated
 * worker entry point; WebCodecs-only main-thread fallback imports it unchanged. */
const DIR = '/art/runner-scrub';
const fail = (kind, message) => Object.assign(new Error(message), {kind});
const messageOf = error => String(error?.message ?? error);
function hexBytes(hex) {
  if (typeof hex !== 'string' || (hex.length & 1) || !/^[0-9a-f]+$/i.test(hex)) {
    throw fail('decode', 'Invalid AVC description');
  }
  return Uint8Array.from(hex.match(/../g), octet => parseInt(octet, 16));
}

export function createRunnerDecoder(format) {
  if (typeof VideoDecoder === 'undefined' || typeof EncodedVideoChunk === 'undefined') {
    throw fail('unsupported', 'VideoDecoder is unavailable');
  }
  const controller = new AbortController();
  const tracks = new Map();
  let active, waiting;
  let closed = false;

  function warm(clip) {
    if (closed) return Promise.reject(fail('disposed', 'Decoder disposed'));
    if (clip !== 'approach' && clip !== 'light') return Promise.reject(fail('decode', 'Unknown clip'));
    if (tracks.has(clip)) return tracks.get(clip);
    const base = `${DIR}/${format}/${clip}`;
    const get = async (ext, method) => {
      const result = await fetch(`${base}.${ext}`, {signal: controller.signal});
      if (!result.ok) throw fail('network', `Runner ${ext} ${result.status}`);
      return result[method]();
    };
    const load = Promise.all([get('json', 'json'), get('mp4', 'arrayBuffer')])
      .then(async ([index, bytes]) => {
        if (closed) throw fail('disposed', 'Decoder disposed');
        if (index.size !== bytes.byteLength || index.fps !== 24 || !Array.isArray(index.samples) || !index.samples.length) {
          throw fail('decode', 'Invalid indexed AVC track');
        }
        const config = {
          ...index.config,
          description: hexBytes(index.description),
          optimizeForLatency: true,
          hardwareAcceleration: 'no-preference',
        };
        let supported;
        try {supported = await VideoDecoder.isConfigSupported(config);}
        catch(error) {throw fail('unsupported', messageOf(error));}
        if (!supported.supported) throw fail('unsupported', `${config.codec} unavailable`);
        return {index, config, bytes};
      })
      .catch(error => {
        tracks.delete(clip);
        throw error?.kind ? error : fail('network', messageOf(error));
      });
    tracks.set(clip, load);
    return load;
  }

  function cancelWait(turn, error) {
    if (waiting !== turn) return;
    waiting = undefined;
    clearTimeout(turn.timer);
    clearTimeout(turn.watchdog);
    turn.reject(error);
  }
  function stopDecoder() {
    if (active?.decoder.state !== 'closed') active?.decoder.close();
    active = undefined;
  }
  function setDecoder(clip, config) {
    if (active?.clip === clip && active.decoder.state === 'configured') return active.decoder;
    stopDecoder();
    const decoder = new VideoDecoder({
      output(frame) {
        const turn = waiting;
        if (!turn || turn.timestamp !== frame.timestamp || closed) {frame.close();return;}
        waiting = undefined;
        clearTimeout(turn.timer);
        clearTimeout(turn.watchdog);
        if (turn.flush) turn.flush.then(() => turn.resolve(frame), error => {
          frame.close();
          turn.reject(fail('decode', messageOf(error)));
        });
        else turn.resolve(frame);
      },
      error(error) {
        if (waiting) cancelWait(waiting, fail('decode', messageOf(error)));
      },
    });
    try {decoder.configure(config);}
    catch(error) {decoder.close();throw fail('unsupported', messageOf(error));}
    active = {clip, decoder};
    return decoder;
  }

  return {
    warm,
    async decode(clip, frameIndex) {
      const {index, config, bytes} = await warm(clip);
      if (closed) throw fail('disposed', 'Decoder disposed');
      if (waiting) throw fail('decode', 'Already decoding one runner frame');
      const decoder = setDecoder(clip, config);
      const sample = index.samples[frameIndex];
      if (!sample || sample[0] < 0 || sample[1] < 1 || sample[0] + sample[1] > bytes.byteLength) {
        throw fail('decode', 'Invalid runner sample');
      }
      const timestamp = Math.round(frameIndex * 1_000_000 / index.fps);
      return new Promise((resolve, reject) => {
        const turn = {resolve, reject, timestamp, flush: null, timer: 0, watchdog: 0};
        waiting = turn;
        try {
          decoder.decode(new EncodedVideoChunk({
            type: 'key', timestamp,
            duration: Math.round(1_000_000 / index.fps),
            data: new Uint8Array(bytes, sample[0], sample[1]),
          }));
        } catch(error) {
          cancelWait(turn, fail('decode', messageOf(error)));
          return;
        }
        if (waiting !== turn) return;
        // Decoders honoring optimizeForLatency can output directly. Other
        // hardware may buffer one frame; drain only after that short grace.
        turn.timer = setTimeout(() => {
          if (waiting !== turn) return;
          try {
            turn.flush = decoder.flush();
            void turn.flush.then(
              () => cancelWait(turn, fail('decode', 'No frame after AVC flush')),
              error => cancelWait(turn, fail('decode', messageOf(error))),
            );
          } catch(error) {cancelWait(turn, fail('decode', messageOf(error)));}
        }, 12);
        turn.watchdog = setTimeout(() => cancelWait(turn, fail('decode', 'AVC decoder timed out')), 1500);
      });
    },
    dispose() {
      closed = true;
      controller.abort();
      if (waiting) cancelWait(waiting, fail('disposed', 'Decoder disposed'));
      stopDecoder();
      tracks.clear();
    },
  };
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let bridge;
  self.postMessage({type: 'hello', codec: typeof VideoDecoder !== 'undefined' && typeof EncodedVideoChunk !== 'undefined'});
  self.addEventListener('message', async event => {
    const {type, format, clip, number, id} = event.data;
    const failure = (error, override) => self.postMessage({
      type: 'error', id, clip, kind: override ?? error?.kind ?? 'decode', message: messageOf(error),
    });
    try {
      if (type === 'setup') bridge = createRunnerDecoder(format);
      else if (bridge && type === 'warm') {
        await bridge.warm(clip);
        self.postMessage({type: 'warm', clip});
      } else if (bridge && type === 'decode') {
        const frame = await bridge.decode(clip, number);
        try {self.postMessage({type: 'frame', id, clip, number, frame}, [frame]);}
        catch(error) {frame.close();failure(error, 'transfer');}
      }
    } catch(error) {failure(error);}
  });
}
