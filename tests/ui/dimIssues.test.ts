// What step 1 signals about the folded dimensions, and the hole table marks.
// SPDX-License-Identifier: GPL-3.0-or-later
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { validateDesign } from '../../src/engine/design/design.ts';
import { DIMENSION_KEYS, gonzatoLowD, toDesign, type WhistleDimensions } from '../../src/engine/design/whistle.ts';
import { badDimensions, mouthSigns } from '../../src/ui/dimIssues.ts';
import HoleTable from '../../src/ui/HoleTable.svelte';
import { MESSAGES } from '../../src/ui/i18n.ts';

const t = MESSAGES.fr;

describe('folded window and beak group', () => {
  it('signals assumptions and readings, no error on a plan', () => {
    expect(mouthSigns(gonzatoLowD())).toEqual({ error: false, assumed: 5, readings: 2 });
  });

  it('signals a refused value it hides', () => {
    for (const [key, value] of [
      ['windowHeight', 0],
      ['windwayLength', Number.NaN],
      ['beta', Number.NaN],
      ['plugRecess', -20],
    ] as const) {
      const w = gonzatoLowD();
      w[key].value = value;
      expect(mouthSigns(w).error, key).toBe(true);
    }
  });

  it('accepts a zero set-back and leaves visible fields out', () => {
    const w = gonzatoLowD();
    w.innerDiameter.value = 0;
    expect([...badDimensions(w)]).toEqual(['innerDiameter']);
    expect(mouthSigns(w).error).toBe(false);
  });
});

describe('dimension errors', () => {
  const engineRefuses = (w: WhistleDimensions): boolean =>
    validateDesign(toDesign(w, [])).some((i) => i.code === 'notPositive' || i.code === 'boreOrder');

  // Each value on each dimension, with and without holes: the wall only counts with holes.
  it.each([6, 0])('are signalled exactly when the engine refuses them (%i holes)', (holes) => {
    for (const key of DIMENSION_KEYS) {
      for (const value of [Number.NaN, Number.POSITIVE_INFINITY, -1000, -8, -1, 0, 1, 1000]) {
        const w = gonzatoLowD();
        w.holes.length = holes;
        w[key].value = value;
        // A valid bore length may leave holes outside the tube: that is a hole error.
        expect(badDimensions(w).size > 0, `${key} = ${value}`).toBe(engineRefuses(w));
      }
    }
  });
});

describe('hole table', () => {
  it('keeps marks, their legend and reservations', () => {
    const { holes } = gonzatoLowD();
    holes[0]!.position.origin = 'hypothese';
    holes[1]!.diameter.origin = 'calibration';
    holes[2]!.position.caveat = 'windowWidthReading';
    const { body } = render(HoleTable, { props: { holes, t } });
    expect(body).toContain(`aria-label="${t.hole} 1 · ${t.position} · ${t.origin.hypothese}"`);
    expect(body).toContain(`aria-label="${t.hole} 2 · ${t.diameter} · ${t.origin.calibration}"`);
    expect(body).toContain(`${t.originMark.hypothese} ${t.origin.hypothese}`);
    expect(body).toContain(t.caveats.windowWidthReading);
  });

  it('flags a refused hole', () => {
    const { holes } = gonzatoLowD();
    const { body } = render(HoleTable, { props: { holes, t, misplaced: [3] } });
    expect(body.match(/aria-invalid="true"/g)).toHaveLength(1);
  });
});
