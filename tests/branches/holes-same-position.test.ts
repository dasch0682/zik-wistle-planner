// Branch case "holes-same-position": see fixtures/java/branches/holes-same-position.json (`case.modifications` and
// `case.javaBranches` say what was changed and which Java code it reaches).
// Engine under test: Instrument.updateComponents, WhistleCalculator, LinearV and Simple tuners.

import { describe, expect, it } from 'vitest';
import { branchTests, loadBranch, readyCalculator } from '../support/branches.ts';

branchTests('holes-same-position');

describe('holes-same-position', () => {
  it('keeps T1 before T2, separated by a section of 1e-5 m', () => {
    const data = loadBranch('holes-same-position');
    const { instrument } = readyCalculator(data);
    const components = instrument.getComponents();
    const names = components.map((c) => (c as any).getName?.() ?? null);
    const t1 = names.indexOf('T1');
    expect(names[t1 + 2]).toBe('T2');
    expect((components[t1 + 1] as any).getLength()).toBe(0.00001);
    expect((components[t1] as any).getBorePosition()).toBe((components[t1 + 2] as any).getBorePosition());
  });
});
