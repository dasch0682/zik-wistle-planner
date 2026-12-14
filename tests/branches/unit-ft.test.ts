// Branch case "unit-ft": see fixtures/java/branches/unit-ft.json (`case.modifications` and
// `case.javaBranches` say what was changed and which Java code it reaches).
// Engine under test: Instrument.updateComponents, WhistleCalculator, LinearV and Simple tuners.

import { describe, expect, it } from 'vitest';
import { branchTests, loadBranch, maxFrequencyGap } from '../support/branches.ts';
import { loadInstrument } from '../support/inputs.ts';

branchTests('unit-ft');

describe('unit-ft', () => {
  it('reads <lengthType>ft</lengthType>', () => {
    expect(loadInstrument(loadBranch('unit-ft').instrument).getLengthType()).toBe('FT');
  });

  // Java against Java: the instrument is SamplePVC up to the rounding of the conversion.
  it('is SamplePVC up to rounding', () => {
    expect(maxFrequencyGap(loadBranch('unit-ft'), 'tuning/samplepvc.json')).toBeLessThan(1e-9);
  });
});
