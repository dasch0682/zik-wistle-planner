// Facades optimizeHoles and calibrate (src/engine/design/optimize.ts, calibrate.ts)
// against the Java fixtures optimization/<case>-<hole function>.json and
// calibration/<case>-<calibration function>.json (WhistleStudyModel wiring, 'java' bound
// profile, blown air, LinearV level 5), with the tolerances of
// tests/optimization/ObjectiveFunctionOptimizer.test.ts: Brent (one variable) exact,
// BOBYQA same optimum (norm 1e-10, point 1e-7 m = 1e-4 mm, evaluations within 25 %).
// The facade has no fixture of its own: it is the same chain as the Java, fed by a Design.
// Behaviours without a Java counterpart (default bounds, weights, progress, cancellation)
// are checked by consistency, as said in each test.
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import type { Design, TargetNote } from '../../src/engine/design/design.ts';
import { calibrate, defaultCalibrationBounds, type CalibrationMode } from '../../src/engine/design/calibrate.ts';
import { defaultHoleBounds, optimizeHoles, type HoleOptimizerMode } from '../../src/engine/design/optimize.ts';
import { DesignError } from '../../src/engine/design/predictTuning.ts';
import { getWhistleDefaultBounds } from '../../src/engine/optimization/whistleDefaults.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';
import { loadCase } from '../support/inputs.ts';

function designOf(caseId: string): Design {
  const { instrument, tuning } = loadCase(caseId);
  const mouthpiece = instrument.getMouthpiece()!;
  const fipple = mouthpiece.getFipple()!;
  const notes: TargetNote[] = tuning.getFingering().map((f) => ({
    name: f.getNote()!.getName()!,
    frequency: f.getNote()!.getFrequency(),
    frequencyMin: f.getNote()!.getFrequencyMin(),
    frequencyMax: f.getNote()!.getFrequencyMax(),
    openHole: f.getOpenHole(),
    optimizationWeight: f.getOptimizationWeight(),
  }));
  return {
    window: { length: fipple.getWindowLength(), width: fipple.getWindowWidth(), height: fipple.getWindowHeight()! },
    windway: { height: fipple.getWindwayHeight()!, length: fipple.getWindwayLength()! },
    beta: mouthpiece.getBeta()!,
    bore: instrument.getBorePoint().map((p) => ({ position: p.getBorePosition(), diameter: p.getBoreDiameter() })),
    flangeDiameter: instrument.getTermination()!.getFlangeDiameter(),
    holes: instrument
      .getHole()
      .map((h) => ({ position: h.getBorePosition(), diameter: h.getDiameter(), height: h.getHeight() })),
    tuning: notes,
  };
}

function close(actual: number, expected: number, absTol: number, label: string): void {
  expect(Math.abs(actual - expected) <= absTol, `${label}: got ${actual}, Java ${expected}`).toBe(true);
}

/** Final design (mm) against the `finalInstrument` of a fixture. */
function expectDesign(design: Design, expected: any, absTol: number, label: string): void {
  close(design.window.height, expected.windowHeight, absTol, `${label} windowHeight`);
  close(design.beta, expected.beta, absTol, `${label} beta`);
  expect(design.bore).toHaveLength(expected.borePoint.length);
  expected.borePoint.forEach((p: any, i: number) => {
    close(design.bore[i]!.position, p.borePosition, absTol, `${label} bore ${i} position`);
    close(design.bore[i]!.diameter, p.boreDiameter, absTol, `${label} bore ${i} diameter`);
  });
  expect(design.holes).toHaveLength(expected.hole.length);
  expected.hole.forEach((h: any, i: number) => {
    close(design.holes[i]!.position, h.borePosition, absTol, `${label} hole ${i} position`);
    close(design.holes[i]!.diameter, h.diameter, absTol, `${label} hole ${i} diameter`);
    close(design.holes[i]!.height, h.height, absTol, `${label} hole ${i} height`);
  });
}

const holeModes: [HoleOptimizerMode, string][] = [
  ['position', 'HolePositionObjectiveFunction'],
  ['size', 'HoleSizeObjectiveFunction'],
  ['both', 'HoleObjectiveFunction'],
];
const calibrationModes: [CalibrationMode, string][] = [
  ['window', 'WindowHeightObjectiveFunction'],
  ['beta', 'BetaObjectiveFunction'],
  ['both', 'WhistleCalibrationObjectiveFunction'],
];

describe('optimizeHoles against the Java optimization fixtures', () => {
  for (const caseId of ['optimized-d', 'samplepvc']) {
    for (const [mode, fn] of holeModes) {
      const data = loadFixture(`optimization/${caseId}-${fn}.json`);
      const air = data.header.air.find((a: any) => a.id === 'blown');
      const o = data.optimization;
      it(`${caseId} ${mode} (${fn})`, () => {
        const design = designOf(caseId);
        const result = optimizeHoles(design, { mode, air, blowingLevel: o.blowingLevel, profile: 'java' });
        const exact = o.optimizer.type === 'BrentOptimizer';
        expect(result.succeeded).toBe(o.succeeded);
        expectClose(result.initialNorm, o.initialNorm, 'initialNorm');
        expectClose(result.finalNorm, o.finalNorm, 'finalNorm', exact ? 1e-12 : 1e-10);
        if (exact) expect(result.evaluations).toBe(o.evaluations);
        else expect(Math.abs(result.evaluations - o.evaluations) / o.evaluations).toBeLessThan(0.25);
        expectDesign(result.design, o.finalInstrument, exact ? 1e-8 : 1e-4, 'final');
        // Bounds given back in mm: the Java bounds in metres, times 1000.
        expect(result.bounds.upperBound.length).toBe(o.startPoint.length);
        // The input design is not changed.
        expect(design).toEqual(designOf(caseId));
        expect(result.after).toHaveLength(design.tuning.length);
      }, 600_000);
    }
  }
});

describe('calibrate against the Java calibration fixtures', () => {
  for (const caseId of ['optimized-d', 'samplepvc']) {
    for (const [mode, fn] of calibrationModes) {
      const data = loadFixture(`calibration/${caseId}-${fn}.json`);
      const air = data.header.air.find((a: any) => a.id === 'blown');
      const o = data.optimization;
      it(`${caseId} ${mode} (${fn})`, () => {
        const design = designOf(caseId);
        // The Java reads the measures from the notes of the tuning file.
        const measured = design.tuning.map((n) => ({ fmin: n.frequencyMin ?? null, fmax: n.frequencyMax ?? null }));
        const result = calibrate(design, { mode, measured, air, blowingLevel: o.blowingLevel });
        const exact = o.optimizer.type === 'BrentOptimizer';
        expect(result.succeeded).toBe(o.succeeded);
        expectClose(result.initialNorm, o.initialNorm, 'initialNorm');
        expectClose(result.finalNorm, o.finalNorm, 'finalNorm', exact ? 1e-12 : 1e-10);
        if (exact) expect(result.evaluations).toBe(o.evaluations);
        else expect(Math.abs(result.evaluations - o.evaluations) / o.evaluations).toBeLessThan(0.25);
        expectDesign(result.design, o.finalInstrument, exact ? 1e-8 : 1e-4, 'final');
        expect(result.windowHeight).toBe(result.design.window.height);
        expect(result.beta).toBe(result.design.beta);
        // Holes are not touched by a calibration.
        result.design.holes.forEach((h, i) => {
          expectClose(h.position, design.holes[i]!.position, `hole ${i} position`, 1e-12);
          expectClose(h.diameter, design.holes[i]!.diameter, `hole ${i} diameter`, 1e-12);
        });
      }, 600_000);
    }
  }
});

describe('bounds of the facades', () => {
  it('the default profile is lowWhistle, in mm (decision A3)', () => {
    const b = defaultHoleBounds('both', 6);
    const metres = getWhistleDefaultBounds('HoleObjectiveFunction', 6, 'lowWhistle');
    b.upperBound.forEach((v, i) => expectClose(v, metres.upperBound[i]! * 1000, `upper ${i}`));
    b.lowerBound.forEach((v, i) => expectClose(v, metres.lowerBound[i]! * 1000, `lower ${i}`));
    expect(b.upperBound[0]).toBeCloseTo(800, 9); // bore length
    expect(b.upperBound[12]).toBeCloseTo(16, 9); // last hole diameter
    expect(b.upperBound[1]).toBeCloseTo(60, 9); // gap
    // Java profile unchanged.
    expect(defaultHoleBounds('both', 6, 'java').upperBound[0]).toBeCloseTo(600, 9);
    expect(defaultCalibrationBounds('both')).toEqual({ lowerBound: [0.1, 0.2], upperBound: [20, 1] });
  });

  it('optimizeHoles without bounds uses lowWhistle and gives them back', () => {
    const design = designOf('samplepvc');
    const air = loadFixture('optimization/samplepvc-HoleSizeObjectiveFunction.json').header.air[0];
    const result = optimizeHoles(design, { mode: 'size', air, maxEvaluations: 40 });
    expect(result.bounds).toEqual(defaultHoleBounds('size', 6, 'lowWhistle'));
    expect(result.bounds.upperBound).toEqual(new Array(6).fill(16));
  });

  it('refuses bounds of the wrong length or reversed', () => {
    const design = designOf('samplepvc');
    expect(() =>
      optimizeHoles(design, { mode: 'size', bounds: { lowerBound: [4], upperBound: [9] } }),
    ).toThrow(RangeError);
    expect(() =>
      optimizeHoles(design, {
        mode: 'size',
        bounds: { lowerBound: new Array(6).fill(9), upperBound: new Array(6).fill(4) },
      }),
    ).toThrow(RangeError);
  });

  it('refuses an invalid design and a bad blowing level', () => {
    const design = designOf('samplepvc');
    expect(() => optimizeHoles({ ...design, window: { ...design.window, height: -1 } }, { mode: 'size' })).toThrow(DesignError);
    expect(() => optimizeHoles(design, { mode: 'size', blowingLevel: 11 })).toThrow(RangeError);
    expect(() => calibrate(design, { mode: 'beta', measured: [] })).toThrow(RangeError);
  });
});

describe('optimization weights, progress and cancellation (no Java counterpart)', () => {
  const air = loadFixture('optimization/samplepvc-HoleSizeObjectiveFunction.json').header.air.find(
    (a: any) => a.id === 'blown',
  );

  it('the start norm is the sum of weight x squared cents, weight 0 excluded', () => {
    const base = designOf('samplepvc');
    const weights = base.tuning.map((_, i) => (i === 0 ? 3 : i === 1 ? 0 : i === 2 ? -4 : 1));
    const design: Design = { ...base, tuning: base.tuning.map((n, i) => ({ ...n, optimizationWeight: weights[i]! })) };
    const result = optimizeHoles(design, { mode: 'size', air, profile: 'java', maxEvaluations: 20 });
    // The cents of the first prediction are those of the evaluator (same Note.cents).
    const expected = result.before.reduce((sum, n, i) => {
      const w = Math.max(0, weights[i]!);
      return n.cents === null ? sum : sum + w * n.cents * n.cents;
    }, 0);
    // Valid when no note is missing a prediction (cents = 400 fallback otherwise): checked here.
    expect(result.before.every((n) => n.cents !== null)).toBe(true);
    expectClose(result.initialNorm, expected, 'initialNorm', 1e-9);
  });

  it('weights change the result', () => {
    const base = designOf('samplepvc');
    const run = (w: number) =>
      optimizeHoles(
        { ...base, tuning: base.tuning.map((n, i) => ({ ...n, optimizationWeight: i === 0 ? w : 1 })) },
        { mode: 'size', air, profile: 'java' },
      );
    expect(run(0).design.holes.map((h) => h.diameter)).not.toEqual(run(1).design.holes.map((h) => h.diameter));
  });

  it('reports progress, then stops on request and returns the design given', () => {
    const design = designOf('samplepvc');
    const seen: number[] = [];
    let polls = 0;
    const result = optimizeHoles(design, {
      mode: 'both',
      air,
      progressEvery: 5,
      onProgress: (p) => seen.push(p.evaluations),
      shouldCancel: () => ++polls > 30,
    });
    expect(result.cancelled).toBe(true);
    expect(result.succeeded).toBe(false);
    expect(result.design).toBe(design);
    expect(result.evaluations).toBeLessThanOrEqual(30);
    expect(seen).toEqual([5, 10, 15, 20, 25, 30]);
  });
});
