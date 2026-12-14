// Optimizer settings of BaseObjectiveFunction (read by the optimizer): optimizer type,
// maximum evaluations, interpolation points, trust region radii, standard deviations.
// No Java fixture: the expected values are computed by hand from the rules of
// docs/modele.md section 8.1-8.2 (BaseObjectiveFunction.java, HoleSizeObjectiveFunction.java
// l. 27-76 and others), with the SamplePVC whistle (6 holes) and its default bounds.
// The bound arrays are Java-exact fixtures only through holeObjectiveFunctions.test.ts.

import { describe, expect, it } from 'vitest';
import { CentDeviationEvaluator } from '../../src/engine/modelling/CentDeviationEvaluator.ts';
import { WhistleCalculator } from '../../src/engine/modelling/WhistleCalculator.ts';
import { HoleObjectiveFunction } from '../../src/engine/optimization/HoleObjectiveFunction.ts';
import { HolePositionObjectiveFunction } from '../../src/engine/optimization/HolePositionObjectiveFunction.ts';
import { HoleSizeObjectiveFunction } from '../../src/engine/optimization/HoleSizeObjectiveFunction.ts';
import { getWhistleDefaultBounds } from '../../src/engine/optimization/whistleDefaults.ts';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { expectClose } from '../support/fixtures.ts';
import { loadCase } from '../support/inputs.ts';

function parts(holesToKeep?: number) {
  const { instrument, tuning } = loadCase('samplepvc');
  if (holesToKeep !== undefined) instrument.setHole(instrument.getHole().slice(0, holesToKeep));
  const calculator = new WhistleCalculator();
  calculator.setPhysicalParameters(new PhysicalParameters(27, 'C', 98.4, 100, 0.04));
  calculator.setInstrument(instrument);
  return { calculator, tuning, evaluator: new CentDeviationEvaluator(calculator) };
}

describe('optimizer settings', () => {
  it('HoleSize with 6 holes: BOBYQA, 20000 + 5 * 5000 evaluations, 2n + 1 interpolations', () => {
    const { calculator, tuning, evaluator } = parts();
    const f = new HoleSizeObjectiveFunction(calculator, tuning, evaluator);
    expect(f.getOptimizerType()).toBe('BOBYQAOptimizer');
    expect(f.getMaxEvaluations()).toBe(45000);
    expect(f.getNrInterpolations()).toBe(13);
  });

  it('HoleSize with 1 hole: CMA-ES, 20000 evaluations, 5 interpolations, no BOBYQA', () => {
    const { calculator, tuning, evaluator } = parts(1);
    const f = new HoleSizeObjectiveFunction(calculator, tuning, evaluator);
    expect(f.getNrDimensions()).toBe(1);
    expect(f.getOptimizerType()).toBe('CMAESOptimizer');
    expect(f.getMaxEvaluations()).toBe(20000);
    expect(f.getNrInterpolations()).toBe(5);
  });

  it('HolePosition keeps the default 10000 evaluations; Hole: 20000 + 12 * 5000', () => {
    const a = parts();
    expect(new HolePositionObjectiveFunction(a.calculator, a.tuning, a.evaluator, 'MOVE_BOTTOM').getMaxEvaluations()).toBe(
      10000,
    );
    const b = parts();
    const hole = new HoleObjectiveFunction(b.calculator, b.tuning, b.evaluator);
    expect(hole.getNrDimensions()).toBe(13);
    expect(hole.getMaxEvaluations()).toBe(80000);
    expect(hole.getNrInterpolations()).toBe(27);
  });

  it('initial trust region radius and standard deviation from the default bounds of HoleSize', () => {
    const { calculator, tuning, evaluator } = parts();
    const f = new HoleSizeObjectiveFunction(calculator, tuning, evaluator);
    const b = getWhistleDefaultBounds('HoleSizeObjectiveFunction', 6);
    f.setLowerBounds(b.lowerBound);
    f.setUpperBounds(b.upperBound);
    // Spread 0.0051 m: half is 0.00255 > 1e-6, so minRadius stays 1e-6; 0.1 * spread = 0.00051 is larger.
    expectClose(f.getInitialTrustRegionRadius(), 0.1 * (0.0091 - 0.004), 'radius');
    expectClose(f.getStoppingTrustRegionRadius(), 1e-8 * 0.1 * (0.0091 - 0.004), 'stopping radius');
    for (const s of f.getStdDev()) expectClose(s, 0.2 * (0.0091 - 0.004), 'sigma');
  });

  it('equal and reversed bounds are repaired (validateBounds)', () => {
    const { calculator, tuning, evaluator } = parts(1);
    const f = new HoleSizeObjectiveFunction(calculator, tuning, evaluator);
    f.setLowerBounds([0.006]);
    f.setUpperBounds([0.006]);
    expectClose(f.getLowerBounds()![0]!, 0.006 - 1e-7, 'equal bounds, lower');
    expect(f.getUpperBounds()![0]).toBe(0.006);
    const g = new HoleSizeObjectiveFunction(calculator, tuning, evaluator);
    g.setLowerBounds([0.009]);
    g.setUpperBounds([0.004]);
    expect(g.getLowerBounds()![0]).toBe(0.004);
    expect(g.getUpperBounds()![0]).toBe(0.009);
  });
});
