// BoreLengthAdjuster, PRESERVE_TAPER and MOVE_BOTTOM, and
// BorePoint.getInterpolatedExtrapolatedBoreDiameter. The Java fixtures exercise the
// extension case only (holeObjectiveFunctions.test.ts); the squeeze, the shortening
// and the extrapolations here have no Java output. Expected values are computed by hand
// from BoreLengthAdjusterPreserveTaper.java l. 42-68 and BorePoint.java l. 105-169.

import { describe, expect, it } from 'vitest';
import { BorePoint } from '../../src/engine/geometry/BorePoint.ts';
import { CentDeviationEvaluator } from '../../src/engine/modelling/CentDeviationEvaluator.ts';
import { WhistleCalculator } from '../../src/engine/modelling/WhistleCalculator.ts';
import { HolePositionObjectiveFunction } from '../../src/engine/optimization/HolePositionObjectiveFunction.ts';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { expectClose } from '../support/fixtures.ts';
import { loadCase } from '../support/inputs.ts';

describe('BorePoint.getInterpolatedExtrapolatedBoreDiameter', () => {
  const points = [new BorePoint(0, 10), new BorePoint(10, 20), new BorePoint(30, 40)];

  it('interpolates between the surrounding points', () => {
    expectClose(BorePoint.getInterpolatedExtrapolatedBoreDiameter(points, 5), 15, 'between 1 and 2');
    expectClose(BorePoint.getInterpolatedExtrapolatedBoreDiameter(points, 20), 30, 'between 2 and 3');
  });
  it('gives the diameter of a point at its position', () => {
    expect(BorePoint.getInterpolatedExtrapolatedBoreDiameter(points, 10)).toBe(20);
  });
  it('extrapolates from the last two points below the end, and from the first two above the start', () => {
    expectClose(BorePoint.getInterpolatedExtrapolatedBoreDiameter(points, 40), 50, 'past the end');
    expectClose(BorePoint.getInterpolatedExtrapolatedBoreDiameter(points, -10), 0, 'before the start');
  });
  it('does not need a sorted input', () => {
    const shuffled = [points[2]!, points[0]!, points[1]!];
    expectClose(BorePoint.getInterpolatedExtrapolatedBoreDiameter(shuffled, 20), 30, 'unsorted');
  });
});

function adjustable(mode: 'PRESERVE_TAPER' | 'MOVE_BOTTOM') {
  const { instrument, tuning } = loadCase('samplepvc');
  const calculator = new WhistleCalculator();
  calculator.setPhysicalParameters(new PhysicalParameters(27, 'C', 98.4, 100, 0.04));
  calculator.setInstrument(instrument);
  const objective = new HolePositionObjectiveFunction(calculator, tuning, new CentDeviationEvaluator(calculator), mode);
  return { instrument, objective };
}

describe('BoreLengthAdjuster', () => {
  // SamplePVC (metres): bore points at -0.0054 (d 0.01), 0.0196 (d 0.0119), 0.2675 (d 0.0119).
  it('PRESERVE_TAPER lengthening: end point moves, its diameter follows the last segment', () => {
    const { instrument, objective } = adjustable('PRESERVE_TAPER');
    const point = objective.getGeometryPoint();
    point[0] = 0.3;
    objective.setBore(point);
    const end = instrument.getBorePoint()[2]!;
    expect(end.getBorePosition()).toBe(0.3);
    // The last segment is cylindrical (0.0119 to 0.0119).
    expectClose(end.getBoreDiameter(), 0.0119, 'diameter');
  });

  it('MOVE_BOTTOM lengthening: only the position changes', () => {
    const { instrument, objective } = adjustable('MOVE_BOTTOM');
    const point = objective.getGeometryPoint();
    point[0] = 0.3;
    objective.setBore(point);
    expect(instrument.getBorePoint()[2]!.getBorePosition()).toBe(0.3);
    expect(instrument.getBorePoint()[2]!.getBoreDiameter()).toBe(0.0119);
  });

  it('squeezes the points that the new end would pass, in steps of 1e-5, and never undoes it', () => {
    for (const mode of ['PRESERVE_TAPER', 'MOVE_BOTTOM'] as const) {
      const { instrument, objective } = adjustable(mode);
      const point = objective.getGeometryPoint();
      point[0] = 0.0196; // At the second bore point: it is moved to 0.0196 - 1e-5, then the first one is below it.
      objective.setBore(point);
      const bore = instrument.getBorePoint();
      expectClose(bore[1]!.getBorePosition(), 0.0196 - 0.00001, `${mode} second point`);
      expect(bore[0]!.getBorePosition()).toBe(-0.0054);
      expect(bore[2]!.getBorePosition()).toBe(0.0196);
    }
  });

  it('rejects a point of the wrong length', () => {
    const { objective } = adjustable('PRESERVE_TAPER');
    expect(() => objective.setBore([0.3])).toThrow(/dimension mismatch/);
  });
});
