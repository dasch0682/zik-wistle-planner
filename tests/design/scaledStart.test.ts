// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { defaultHoleBounds, optimizeHoles } from '../../src/engine/design/optimize.ts';
import { boundsForStart, scaledStart, scaleRatio } from '../../src/engine/design/scaledStart.ts';
import { diatonicTuning } from '../../src/engine/design/targetTuning.ts';
import { gonzatoLowD, toDesign } from '../../src/engine/design/whistle.ts';

const D4 = 62;
const G3 = 55;
const D5 = 74;

describe('scaled starting dimensions', () => {
  it('scales length and hole positions of the plan, and nothing else', () => {
    const current = gonzatoLowD();
    current.innerDiameter = { value: 20, origin: 'saisie' };
    current.length = { value: 500, origin: 'saisie' };
    current.holes[0]!.diameter = { value: 7, origin: 'saisie' };
    const next = scaledStart(current, gonzatoLowD(), D4, D5);
    expect(scaleRatio(D4, D5)).toBeCloseTo(0.5, 12);
    expect(next.length).toEqual({ value: 272, origin: 'calcul' });
    expect(next.holes[0]!.position).toEqual({ value: 122.5, origin: 'calcul' });
    expect(next.holes[0]!.diameter).toEqual({ value: 7, origin: 'saisie' });
    expect(next.innerDiameter).toEqual({ value: 20, origin: 'saisie' });
    expect(next.windowLength).toEqual(current.windowLength);
    expect(current.length.value).toBe(500);
    expect(scaledStart(next, gonzatoLowD(), D4, D5)).toEqual(next);
  });

  it('raises only the length and gap bounds that the start exceeds', () => {
    const bounds = defaultHoleBounds('both', 6);
    const low = scaledStart(gonzatoLowD(), gonzatoLowD(), D4, G3);
    const raised = boundsForStart(bounds, 'both', low);
    expect(raised.lowerBound).toEqual(bounds.lowerBound);
    expect(raised.upperBound[0]).toBe(Math.ceil(low.length.value * 1.25));
    // Holes 5-6 are 66 mm apart at G3, above the 60 mm of the profile.
    expect(raised.upperBound[5]).toBeGreaterThan(bounds.upperBound[5]!);
    expect(raised.upperBound.slice(7)).toEqual(bounds.upperBound.slice(7));
    expect(boundsForStart(bounds, 'both', gonzatoLowD())).toEqual(bounds);
    const size = defaultHoleBounds('size', 6);
    expect(boundsForStart(size, 'size', low)).toEqual(size);
  });

  it('gives the optimizer a far better start for D5 than the plan itself', () => {
    const tuning = diatonicTuning({ midi: D5 }, 'just');
    const fromPlan = optimizeHoles(toDesign(gonzatoLowD(), tuning), { mode: 'both' });
    const fromScaled = optimizeHoles(toDesign(scaledStart(gonzatoLowD(), gonzatoLowD(), D4, D5), tuning), { mode: 'both' });
    expect(fromScaled.finalNorm).toBeLessThan(fromPlan.finalNorm / 4);
  }, 60_000);
});
