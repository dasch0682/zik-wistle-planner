// Branch case "open-end-false": see fixtures/java/branches/open-end-false.json (`case.modifications` and
// `case.javaBranches` say what was changed and which Java code it reaches).
// Engine under test: Instrument.updateComponents, WhistleCalculator, LinearV and Simple tuners.

import { describe, expect, it } from 'vitest';
import { branchTests, loadBranch } from '../support/branches.ts';
import { loadTuning } from '../support/inputs.ts';

branchTests('open-end-false');

describe('open-end-false', () => {
  it('reads openEnd false, true and absent from the derived tuning', () => {
    const f = loadTuning(loadBranch('open-end-false').tuning).getFingering();
    expect([f[0]!.getOpenEnd(), f[1]!.getOpenEnd(), f[2]!.getOpenEnd(), f[3]!.getOpenEnd()]).toEqual([
      false,
      true,
      null,
      false,
    ]);
  });
});
