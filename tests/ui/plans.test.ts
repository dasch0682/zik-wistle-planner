// What loading a plan would replace (phase 7, U8).
// Written for zik-wistle-planner, created 2026-12-14. License: GPL-3.0-or-later.

import { describe, expect, it } from 'vitest';
import { PLAN_IDS } from '../../src/engine/design/project.ts';
import { carryMeasures, dimensionsEdited, generateTuning, PLANS, tuningEdited } from '../../src/ui/plans.ts';

describe('plans', () => {
  it('see nothing to lose in an untouched plan and its tuning', () => {
    for (const id of PLAN_IDS) {
      expect(dimensionsEdited(PLANS[id].make())).toBe(false);
      expect(tuningEdited(generateTuning(PLANS[id].midi, 'equal'), PLANS[id].midi, 'equal')).toBe(false);
    }
  });

  it('see an edited dimension or hole', () => {
    const a = PLANS.D.make();
    a.innerDiameter.value = 21;
    expect(dimensionsEdited(a)).toBe(true);
    const b = PLANS.C.make();
    b.holes[2]!.position.value += 1;
    expect(dimensionsEdited(b)).toBe(true);
  });

  it.each([
    ['name', (n: ReturnType<typeof generateTuning>) => void (n[0]!.name = 'X')],
    ['frequency', (n: ReturnType<typeof generateTuning>) => void (n[0]!.frequency = 300)],
    ['empty target', (n: ReturnType<typeof generateTuning>) => void (n[0]!.frequency = null)],
    ['fingering', (n: ReturnType<typeof generateTuning>) => void (n[0]!.openHole[0] = !n[0]!.openHole[0])],
    ['weight', (n: ReturnType<typeof generateTuning>) => void (n[0]!.optimizationWeight = 3)],
    ['removed note', (n: ReturnType<typeof generateTuning>) => void n.pop()],
  ])('see an edited tuning: %s', (_name, change) => {
    const tuning = generateTuning(62, 'just');
    change(tuning);
    expect(tuningEdited(tuning, 62, 'just')).toBe(true);
  });

  it('do not count measured limits as an edit (they are carried over)', () => {
    const tuning = generateTuning(62, 'just');
    tuning[0]!.frequencyMin = 280;
    expect(tuningEdited(tuning, 62, 'just')).toBe(false);
  });

  const measured = () => {
    const tuning = generateTuning(62, 'just');
    tuning[0]!.frequencyMin = 280;
    tuning[6]!.frequencyMax = 530;
    return tuning;
  };

  it('keep measured limits across a temperament change', () => {
    const next = generateTuning(62, 'equal');
    expect(carryMeasures(measured(), next)).toBe(false);
    expect([next[0]!.frequencyMin, next[6]!.frequencyMax]).toEqual([280, 530]);
  });

  it.each([60, 61, 63, 74])('never pass measured limits to another key (MIDI %i)', (midi) => {
    for (const temperament of ['just', 'equal'] as const) {
      const next = generateTuning(midi, temperament);
      expect(carryMeasures(measured(), next)).toBe(true);
      expect(next.every((n) => n.frequencyMin == null && n.frequencyMax == null)).toBe(true);
    }
  });

  it('follow the note, not its row, and report a removed one', () => {
    const next = generateTuning(62, 'just').slice(1);
    expect(carryMeasures(measured(), next)).toBe(true);
    expect(next[5]!.frequencyMax).toBe(530);
    expect(next[0]!.frequencyMin).toBeUndefined();
  });
});
