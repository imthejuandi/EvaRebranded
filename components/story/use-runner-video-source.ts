'use client';

import {useEffect, useState} from 'react';

/** Safari seeks and loops short films through byte ranges. Some hosts return
 * the complete MP4 to the first probe. Reuse those bytes in a seekable Blob. */
export function useRunnerVideoSource(path: string | undefined, wholeFile = false) {
  const [resolved, setResolved] = useState<{path: string; url: string}>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    let localUrl: string | undefined;

    async function resolve(source: string) {
      let url = source;
      try {
        const response = await fetch(source, {
          ...(wholeFile ? {cache:'force-cache' as const, priority:'low' as const} : {headers: {Range: 'bytes=0-1'}}),
          signal: controller.signal,
        });
        if(wholeFile&&!response.ok)throw new Error('Runner film unavailable');
        if (response.status === 200) {
          const body = await response.blob();
          if (controller.signal.aborted) return;
          localUrl = URL.createObjectURL(body.type === 'video/mp4' ? body : body.slice(0, body.size, 'video/mp4'));
          url = localUrl;
        } else {
          await response.body?.cancel();
        }
      } catch {
        // Keep native playback available if this host disallows range probes.
      }
      if (!controller.signal.aborted) setResolved({path: source, url});
    }
    void resolve(path);
    return () => {
      controller.abort();
      setResolved(undefined);
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [path, wholeFile]);
  return resolved?.path === path ? resolved?.url : undefined;
}
