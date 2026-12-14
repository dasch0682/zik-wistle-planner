// Editable dimensions of a cylindrical whistle, each with its origin, in mm.
// SPDX-License-Identifier: GPL-3.0-or-later

import type { Design, TargetNote } from './design.ts';
import { PROVISIONAL_DIMENSIONS as provisional } from './provisional.ts';

/**
 * Where a value comes from: published plan, assumption, user input, computation, or
 * calibration (computed from measured frequencies).
 */
export type Origin = 'plan' | 'hypothese' | 'saisie' | 'calcul' | 'calibration';

/** A value that rests on our reading of the plan. */
export type Caveat = 'windowLengthReading' | 'windowWidthReading';

export interface Dim {
  value: number;
  origin: Origin;
  caveat?: Caveat;
}

export const DIMENSION_KEYS = [
  'innerDiameter',
  'length',
  'wallThickness',
  'outerDiameter',
  'windowLength',
  'windowWidth',
  'windowHeight',
  'windwayHeight',
  'windwayLength',
  'plugRecess',
  'beta',
] as const;

export type DimensionKey = (typeof DIMENSION_KEYS)[number];

export type WhistleDimensions = Record<DimensionKey, Dim> & {
  /** From the blade to the foot. `length` above is blade to foot. */
  holes: { position: Dim; diameter: Dim }[];
};

const plan = (value: number, caveat?: Caveat): Dim =>
  caveat === undefined ? { value, origin: 'plan' } : { value, origin: 'plan', caveat };
const assumed = (value: number): Dim => ({ value, origin: 'hypothese' });

/**
 * Low D whistle: dimensions published by Guido Gonzato, "The Low-Tech Whistle",
 * p. 14, as recorded in docs/plan.md. The plan gives the window as "8 x 12 to 14":
 * reading it as length 8, width 12 (lower bound) is our interpretation.
 */
export function gonzatoLowD(): WhistleDimensions {
  return gonzato(544, [
    [245, 9],
    [282, 10],
    [322, 9],
    [375, 8],
    [406, 12],
    [450, 9],
  ]);
}

/** Low C whistle: same source, p. 15, as recorded in docs/plan.md. Same window reading. */
export function gonzatoLowC(): WhistleDimensions {
  return gonzato(614, [
    [284, 9],
    [325, 10],
    [367, 9],
    [427, 9],
    [463, 13],
    [511, 9],
  ]);
}

function gonzato(length: number, holes: [position: number, diameter: number][]): WhistleDimensions {
  return {
    innerDiameter: plan(22),
    length: plan(length),
    wallThickness: assumed(provisional.wallThickness),
    outerDiameter: assumed(provisional.outerDiameter),
    windowLength: plan(8, 'windowLengthReading'),
    windowWidth: plan(12, 'windowWidthReading'),
    windowHeight: assumed(provisional.windowHeight),
    windwayHeight: assumed(provisional.windwayHeight),
    windwayLength: assumed(provisional.windwayLength),
    plugRecess: assumed(provisional.plugRecess),
    beta: assumed(provisional.beta),
    holes: holes.map(([position, diameter]) => ({ position: plan(position), diameter: plan(diameter) })),
  };
}

/** Position of the plug face, from the blade (negative: upstream). */
export function plugPosition(w: WhistleDimensions): Dim {
  return { value: -(w.windowLength.value + w.plugRecess.value), origin: 'calcul' };
}

/** Length of the modelled tube, from the plug face to the foot (beak excluded). */
export function modelledLength(w: WhistleDimensions): Dim {
  return { value: w.length.value - plugPosition(w).value, origin: 'calcul' };
}

export function toDesign(w: WhistleDimensions, tuning: readonly TargetNote[]): Design {
  return {
    window: { length: w.windowLength.value, width: w.windowWidth.value, height: w.windowHeight.value },
    windway: { height: w.windwayHeight.value, length: w.windwayLength.value },
    beta: w.beta.value,
    bore: [
      { position: plugPosition(w).value, diameter: w.innerDiameter.value },
      { position: w.length.value, diameter: w.innerDiameter.value },
    ],
    flangeDiameter: w.outerDiameter.value,
    holes: w.holes.map((h) => ({
      position: h.position.value,
      diameter: h.diameter.value,
      height: w.wallThickness.value,
    })),
    tuning,
  };
}
