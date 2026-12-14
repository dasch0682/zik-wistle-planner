// Decision A3 (docs/questions.md): the 'lowWhistle' bound profile must hold the two
// low whistles of docs/plan.md (Gonzato, D p. 14 and C p. 15), which the Java bounds
// exclude. The 'java' profile must stay the Java values.
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { getWhistleDefaultBounds } from '../../src/engine/optimization/whistleDefaults.ts';

// Positions from the blade and diameters, mm (docs/plan.md, "Cas d'essai").
const EXAMPLES = {
  D: { foot: 544, holes: [[245, 9], [282, 10], [322, 9], [375, 8], [406, 12], [450, 9]] },
  C: { foot: 614, holes: [[284, 9], [325, 10], [367, 9], [427, 9], [463, 13], [511, 9]] },
} as const;

/** HoleObjectiveFunction variables, in metres: bore end, gaps, last gap, then diameters. */
function variables(ex: (typeof EXAMPLES)[keyof typeof EXAMPLES]): number[] {
  const pos = ex.holes.map((h) => h[0]);
  const gaps = pos.slice(1).map((p, i) => p - pos[i]!);
  return [ex.foot, ...gaps, ex.foot - pos[pos.length - 1]!, ...ex.holes.map((h) => h[1])].map(
    (v) => v / 1000,
  );
}

function inside(x: number[], profile: 'java' | 'lowWhistle'): boolean {
  const { lowerBound, upperBound } = getWhistleDefaultBounds('HoleObjectiveFunction', 6, profile);
  return x.every((v, i) => v >= lowerBound[i]! && v <= upperBound[i]!);
}

describe('low whistle bounds (decision A3)', () => {
  for (const [name, ex] of Object.entries(EXAMPLES)) {
    it(`${name}: outside the Java bounds, inside the low whistle bounds`, () => {
      expect(inside(variables(ex), 'java')).toBe(false);
      expect(inside(variables(ex), 'lowWhistle')).toBe(true);
    });
  }

  it('java profile is the default and keeps the Java values', () => {
    const b = getWhistleDefaultBounds('HoleObjectiveFunction', 6);
    expect(b.upperBound).toEqual([0.6, 0.04, 0.04, 0.1, 0.04, 0.04, 0.2, 0.0091, 0.0091, 0.0091, 0.0091, 0.0091, 0.0091]);
    expect(b.lowerBound).toEqual([0.2, 0.012, 0.012, 0.012, 0.012, 0.012, 0.012, 0.004, 0.004, 0.004, 0.004, 0.004, 0.004]);
  });

  it('size and position functions use the same profile', () => {
    expect(getWhistleDefaultBounds('HoleSizeObjectiveFunction', 6, 'lowWhistle').upperBound).toEqual(
      new Array(6).fill(0.016),
    );
    expect(getWhistleDefaultBounds('HolePositionObjectiveFunction', 6, 'lowWhistle').upperBound).toEqual([
      0.8, 0.06, 0.06, 0.1, 0.06, 0.06, 0.2,
    ]);
  });
});
