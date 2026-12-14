// Branch case "hole-on-bore-point": see fixtures/java/branches/hole-on-bore-point.json (`case.modifications` and
// `case.javaBranches` say what was changed and which Java code it reaches).
// Engine under test: Instrument.updateComponents, WhistleCalculator, LinearV and Simple tuners.

import { describe, expect, it } from 'vitest';
import { branchTests, loadBranch, readyCalculator } from '../support/branches.ts';

branchTests('hole-on-bore-point');

describe('hole-on-bore-point', () => {
  it('ends a section exactly at hole T3 without adding a bore point', () => {
    const data = loadBranch('hole-on-bore-point');
    const { instrument } = readyCalculator(data);
    const components = instrument.getComponents();
    const t3 = components.findIndex((c) => (c as any).getName?.() === 'T3');
    expect(t3).toBeGreaterThan(0);
    expect((components[t3 - 1] as any).getRightBorePosition()).toBe(0.1585);
    expect(instrument.getHole()).toHaveLength(6);
    expect(data.geometry.components.length).toBe(components.length);
  });
});
