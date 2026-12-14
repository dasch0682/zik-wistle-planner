// Where a dimension error comes from, so that step 1 can show it next to the input and the folded
// group can signal it. Mirrors the checks of validateDesign (src/engine/design/design.ts).
// SPDX-License-Identifier: GPL-3.0-or-later

import { DIMENSION_KEYS, type Dim, type DimensionKey, type WhistleDimensions } from '../engine/design/whistle.ts';

/** Window and beak dimensions, folded by default in step 1. */
export const MOUTH_KEYS = [
  'windowLength',
  'windowWidth',
  'windowHeight',
  'windwayHeight',
  'windwayLength',
  'plugRecess',
  'beta',
] as const satisfies readonly DimensionKey[];

/** Any finite value is accepted for these; the others must be positive. */
const ANY_SIGN: readonly DimensionKey[] = ['beta', 'plugRecess'];

export const positive = (d: Dim): boolean => Number.isFinite(d.value) && d.value > 0;

export function badDimensions(w: WhistleDimensions): Set<DimensionKey> {
  const bad = new Set<DimensionKey>(
    DIMENSION_KEYS.filter((k) => (ANY_SIGN.includes(k) ? !Number.isFinite(w[k].value) : !positive(w[k]))),
  );
  // The wall thickness only reaches the calculation as the height of the holes.
  if (w.holes.length === 0) bad.delete('wallThickness');
  // A plug face downstream of the blade breaks the bore order.
  if (w.windowLength.value + w.plugRecess.value < 0) bad.add('plugRecess');
  return bad;
}

/** What the folded window and beak group hides and the user has to know about. */
export function mouthSigns(w: WhistleDimensions): { error: boolean; assumed: number; readings: number } {
  const bad = badDimensions(w);
  return {
    error: MOUTH_KEYS.some((k) => bad.has(k)),
    assumed: MOUTH_KEYS.filter((k) => w[k].origin === 'hypothese').length,
    readings: MOUTH_KEYS.filter((k) => w[k].caveat !== undefined).length,
  };
}
