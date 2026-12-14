// Branch case "unit-in": see fixtures/java/branches/unit-in.json (`case.modifications` and
// `case.javaBranches` say what was changed and which Java code it reaches).
// Engine under test: Instrument.updateComponents, WhistleCalculator, LinearV and Simple tuners.

import { describe, expect, it } from 'vitest';
import { branchTests, loadBranch, maxFrequencyGap } from '../support/branches.ts';
import { loadInstrument } from '../support/inputs.ts';

branchTests('unit-in');

describe('unit-in', () => {
  it('reads <lengthType>in</lengthType>', () => {
    expect(loadInstrument(loadBranch('unit-in').instrument).getLengthType()).toBe('IN');
  });

  // Java against Java: the instrument is SamplePVC up to the rounding of the conversion.
  it('is SamplePVC up to rounding', () => {
    expect(maxFrequencyGap(loadBranch('unit-in'), 'tuning/samplepvc.json')).toBeLessThan(1e-9);
  });
});
