// Codes of the engine errors and their translation by the interface (describeEngineError).
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { calibrate } from '../../src/engine/design/calibrate.ts';
import { optimizeHoles } from '../../src/engine/design/optimize.ts';
import { D4_JUST } from '../../src/engine/design/d4Just.ts';
import { DesignError } from '../../src/engine/design/predictTuning.ts';
import { RunError } from '../../src/engine/design/study.ts';
import { gonzatoLowD, toDesign } from '../../src/engine/design/whistle.ts';
import { describeEngineError, MESSAGES } from '../../src/ui/i18n.ts';

const caught = (f: () => unknown): unknown => {
  try {
    f();
  } catch (e) {
    return e;
  }
  throw new Error('no error thrown');
};

describe('engine error codes', () => {
  const design = toDesign(gonzatoLowD(), D4_JUST);
  const code = (f: () => unknown): string | undefined => (caught(f) as RunError).code;

  it('carries a code and stays a RangeError', () => {
    const e = caught(() => optimizeHoles(design, { mode: 'size', blowingLevel: 11 }));
    expect(e).toBeInstanceOf(RangeError);
    expect(e).toBeInstanceOf(RunError);
    expect(code(() => optimizeHoles(design, { mode: 'size', blowingLevel: 11 }))).toBe('blowingLevel');
    expect(code(() => optimizeHoles(design, { mode: 'size', bounds: { lowerBound: [4], upperBound: [9] } }))).toBe('bounds');
    expect(code(() => calibrate(design, { mode: 'beta', measured: [] }))).toBe('measures');
    expect(code(() => calibrate(design, { mode: 'beta', measured: [{ fmin: null, fmax: null }], blowingLevel: -1 }))).toBe('blowingLevel');
  });

  for (const lang of ['fr', 'en'] as const) {
    const t = MESSAGES[lang];
    it(`translates by code (${lang})`, () => {
      expect(describeEngineError({ message: 'x', code: 'blowingLevel' }, t)).toBe(t.engineBlowingLevel);
      expect(describeEngineError({ message: 'x', code: 'bounds' }, t)).toBe(t.engineBounds);
      expect(describeEngineError({ message: 'x', code: 'measures' }, t)).toBe(t.engineMeasures);
      const bad = { ...design, window: { ...design.window, height: -1 } };
      const e = caught(() => optimizeHoles(bad, { mode: 'size' })) as DesignError;
      const text = describeEngineError({ message: e.message, issues: e.issues.map((i) => i.code) }, t);
      expect(text).not.toContain('Invalid design');
      expect(text.length).toBeGreaterThan(0);
    });
    it(`does not repeat an issue and gives the hole number (${lang})`, () => {
      const one = describeEngineError({ message: 'x', issues: [{ code: 'holeOutside', hole: 2 }] }, t);
      expect(one).toContain(`${t.hole} 2`);
      const twice = describeEngineError({ message: 'x', issues: ['notPositive', 'notPositive'] }, t);
      expect(twice).toBe(t.issues.notPositive);
    });
    it(`falls back to the English message (${lang})`, () => {
      expect(describeEngineError({ message: 'boom' }, t)).toBe(`${t.engineUnexpected} boom`);
    });
  }
});
