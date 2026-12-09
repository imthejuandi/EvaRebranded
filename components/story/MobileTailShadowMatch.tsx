/** Register only dark code values at the two photographic joins. The source
 * and authentic backlight retain the runner's actual detail and geometry.
 * SVG transfers avoid a synchronous two-megapixel readback per moving frame.
 */
const terminalLift = [4, 16, 12];
const openingLift = [11, 16, 16];
const smooth = (t: number) => t * t * t * (10 + t * (-15 + 6 * t));
const opening = (f: number) => f < 12;
const id = (f: number) => 'eva-mobile-shadow-match-' + f;
export function tailShadowFilter(sourceFrame: number) {
  const frame = Math.max(0, Math.min(111, Math.round(sourceFrame)));
  return opening(frame) || frame > 100 ? 'url(#' + id(frame) + ')' : '';
}

function transfer(f: number, delta: number) {
  const weight = opening(f) ? 1 - smooth(Math.max(0, (f - 4) / 8)) : smooth((f - 100) / 11);
  return Array.from({length: 65}, (_, index) => {
    const v = index * 255 / 64;
    const x = Math.min(v / 48, 1);
    return ((v + weight * delta * (1 - x * x * (3 - 2 * x))) / 255).toFixed(6);
  }).join(' ');
}

export function MobileTailShadowMatch() {
  const frames = [...Array.from({length: 12}, (_, i) => i), ...Array.from({length: 11}, (_, i) => i + 101)];
  return <svg width="0" height="0" aria-hidden="true" style={{position: 'absolute', pointerEvents: 'none'}}>
    <defs>{frames.map(frame => {
      const lift = opening(frame) ? openingLift : terminalLift;
      return <filter key={frame} id={id(frame)} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
        <feComponentTransfer>
          <feFuncR type="table" tableValues={transfer(frame, lift[0])} />
          <feFuncG type="table" tableValues={transfer(frame, lift[1])} />
          <feFuncB type="table" tableValues={transfer(frame, lift[2])} />
        </feComponentTransfer>
      </filter>;
    })}</defs>
  </svg>;
}
