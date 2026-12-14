// Starting dimensions for a key far from the plan: the length and the hole positions of a
// published plan, multiplied by the ratio of the lowest-note frequencies.
// This rule is NOT in WIDesigner: it has no starting instrument and no scaling by key
// (docs/taches/point-de-depart.md). It only gives the optimizer a better place to start.
// Written for zik-wistle-planner, created 2026-12-14. License: GPL-3.0-or-later.

import type { WhistleBounds } from '../optimization/whistleDefaults.ts';
import type { HoleOptimizerMode } from './optimize.ts';
import { referenceFrequency } from './targetTuning.ts';
import type { Dim, WhistleDimensions } from './whistle.ts';

const ROUND = 100; // 0.01 mm, as the applied results of the optimization
/** Room left above a start value that exceeds its bound: the margin of the 'lowWhistle' profile (A3). */
const MARGIN = 1.25;

/** Length ratio from the key of the plan to the target key (MIDI note numbers). */
export function scaleRatio(planMidi: number, midi: number): number {
  return referenceFrequency({ midi: planMidi }) / referenceFrequency({ midi });
}

/**
 * `whistle` with the length and hole positions of `plan` scaled to the key `midi`. Always
 * computed from the plan, so applying it twice changes nothing. Tube, window and hole
 * diameters are those of `whistle`. Both must have the same number of holes.
 */
export function scaledStart(
  whistle: WhistleDimensions,
  plan: WhistleDimensions,
  planMidi: number,
  midi: number,
): WhistleDimensions {
  if (whistle.holes.length !== plan.holes.length) throw new RangeError('The plan has another number of holes');
  const ratio = scaleRatio(planMidi, midi);
  const scaled = (d: Dim): Dim => ({ value: Math.round(d.value * ratio * ROUND) / ROUND, origin: 'calcul' });
  return {
    ...whistle,
    length: scaled(plan.length),
    holes: whistle.holes.map((h, i) => ({ ...h, position: scaled(plan.holes[i]!.position) })),
  };
}

/**
 * Raises the upper bounds of the bore length and of the hole gaps that the dimensions
 * exceed, so that the optimizer does not pull the start point back. Other bounds, and
 * bounds that already hold the value, are unchanged. 'size' mode has no such bound.
 */
export function boundsForStart(bounds: WhistleBounds, mode: HoleOptimizerMode, whistle: WhistleDimensions): WhistleBounds {
  if (mode === 'size') return bounds;
  const end = whistle.length.value;
  const positions = whistle.holes.map((h) => h.position.value);
  // Layout of the Java position variables: bore length, then each hole to the next one or to the foot.
  const values = [end, ...positions.map((p, i) => (positions[i + 1] ?? end) - p)];
  return {
    lowerBound: [...bounds.lowerBound],
    upperBound: bounds.upperBound.map((upper, i) => {
      const v = values[i];
      return v !== undefined && v > upper ? Math.ceil(v * MARGIN) : upper;
    }),
  };
}
