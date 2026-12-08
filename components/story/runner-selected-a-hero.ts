import source from './runner-original-source.json' with {type: 'json'};

export type SelectedAHeroFit = {scale: number; x: number; y: number};
export type SelectedAHeroProjection = {scale: number; x: number; y: number};

export const SELECTED_A_HERO_GATES = [97, 195, 292] as const;
export const SELECTED_A_HERO_BASE_FIT: SelectedAHeroFit = source.ownerHeroFits['97'];
const CYCLE = 300;
const fits = SELECTED_A_HERO_GATES.map(frame => ({frame, ...source.ownerHeroFits[String(frame) as keyof typeof source.ownerHeroFits]}));

function coordinate(index: number, key: 'scale' | 'x' | 'y') {
  const value = fits[(index + fits.length) % fits.length][key];
  return key === 'scale' ? Math.log(value) : value;
}

function tangent(index: number, key: 'scale' | 'x' | 'y') {
  const previous = (index + fits.length - 1) % fits.length;
  const next = (index + 1) % fits.length;
  const previousFrame = fits[previous].frame - (previous > index ? CYCLE : 0);
  const nextFrame = fits[next].frame + (next < index ? CYCLE : 0);
  return (coordinate(next, key) - coordinate(previous, key)) / (nextFrame - previousFrame);
}

/** One periodic C1 uniform fit; all three independently verified gates are
 * exact. The interpolated scale is logarithmic and cannot become negative.
 * Source gait and cadence are untouched: only its existing camera drift is
 * registered, with no mesh, separate axis scaling, held picture or seeking.
 */
export function selectedAHeroFitAt(frame: number): SelectedAHeroFit {
  let f = Number.isFinite(frame) ? ((frame % CYCLE) + CYCLE) % CYCLE : 0;
  for (const entry of fits) if (f === entry.frame) return {scale: entry.scale, x: entry.x, y: entry.y};
  if (f < fits[0].frame) f += CYCLE;
  let index = fits.length - 1;
  for (let i = 0; i < fits.length - 1; i++) {
    if (f >= fits[i].frame && f < fits[i + 1].frame) {index = i; break;}
  }
  const next = (index + 1) % fits.length;
  const start = fits[index].frame;
  const end = fits[next].frame + (next === 0 ? CYCLE : 0);
  const duration = end - start, t = (f - start) / duration;
  const h00 = 2 * t ** 3 - 3 * t ** 2 + 1;
  const h10 = t ** 3 - 2 * t ** 2 + t;
  const h01 = -2 * t ** 3 + 3 * t ** 2;
  const h11 = t ** 3 - t ** 2;
  const at = (key: 'scale' | 'x' | 'y') => h00 * coordinate(index, key) +
    h10 * duration * tangent(index, key) + h01 * coordinate(next, key) +
    h11 * duration * tangent(next, key);
  return {scale: Math.exp(at('scale')), x: at('x'), y: at('y')};
}

/** The outer EvaFilm plane is already H97→A0. This local uniform matrix
 * changes it into H(frame)→A0 without moving that outer plane late in entry.
 */
export function selectedAHeroProjectionAt(frame: number, a0Scale: number): SelectedAHeroProjection {
  const fit = selectedAHeroFitAt(frame), base = SELECTED_A_HERO_BASE_FIT;
  return {scale: fit.scale / base.scale, x: a0Scale * (fit.x - base.x), y: a0Scale * (fit.y - base.y)};
}

export function selectedAHeroMatrix(projection: SelectedAHeroProjection) {
  return `matrix(${projection.scale},0,0,${projection.scale},${projection.x},${projection.y})`;
}
