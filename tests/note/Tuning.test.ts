// Note, Fingering, FingeringPattern and Tuning have no fixture of their own: they are
// tested through the fingerings of fixtures/java/tuning/*.json.
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Fingering } from '../../src/engine/note/Fingering.ts';
import { Note } from '../../src/engine/note/Note.ts';
import { Tuning } from '../../src/engine/note/Tuning.ts';
import { loadFixture } from '../support/fixtures.ts';

const files = readdirSync(new URL('../../fixtures/java/tuning/', import.meta.url)).filter((f) =>
  f.endsWith('.json'),
);

describe('Tuning', () => {
  it.each(files)('holds the fingerings of %s', (file) => {
    const { tuningName, fingerings } = loadFixture(`tuning/${file}`);
    const tuning = new Tuning();
    tuning.setName(tuningName);
    tuning.setNumberOfHoles(fingerings[0].openHole.length);
    for (const row of fingerings) {
      const note = new Note();
      note.setName(row.name);
      if (row.frequency !== null) note.setFrequency(row.frequency);
      if (row.frequencyMin !== null) note.setFrequencyMin(row.frequencyMin);
      if (row.frequencyMax !== null) note.setFrequencyMax(row.frequencyMax);
      const fingering = new Fingering();
      fingering.setNote(note);
      for (const open of row.openHole) fingering.addOpenHole(open);
      fingering.setOpenEnd(row.openEnd);
      tuning.addFingering(fingering);
    }

    expect(tuning.getName()).toBe(tuningName);
    expect(tuning.getNumberOfHoles()).toBe(fingerings[0].openHole.length);
    const actual = tuning.getFingering().map((fingering, index) => ({
      index,
      name: fingering.getNote()!.getName(),
      openHole: fingering.getOpenHole(),
      openEnd: fingering.getOpenEnd(),
      optimizationWeight: fingering.getOptimizationWeight(),
      frequency: fingering.getNote()!.getFrequency(),
      frequencyMin: fingering.getNote()!.getFrequencyMin(),
      frequencyMax: fingering.getNote()!.getFrequencyMax(),
    }));
    expect(actual).toStrictEqual(fingerings);
  });

  it('has the Java defaults', () => {
    const tuning = new Tuning();
    expect(tuning.getName()).toBeNull();
    expect(tuning.getComment()).toBeNull();
    expect(tuning.getNumberOfHoles()).toBe(0);
    expect(tuning.getFingering()).toEqual([]);
    const fingering = new Fingering();
    expect(fingering.getNote()).toBeNull();
    expect(fingering.getOpenEnd()).toBeNull();
    expect(fingering.getOpenHole()).toEqual([]);
    expect(new Note().getFrequency()).toBeNull();
  });

  // Fingering.getOptimizationWeight: unset gives 1, negative gives 0.
  it('clamps the optimization weight', () => {
    const fingering = new Fingering();
    expect(fingering.getOptimizationWeight()).toBe(1);
    fingering.setOptimizationWeight(-2);
    expect(fingering.getOptimizationWeight()).toBe(0);
    fingering.setOptimizationWeight(3);
    expect(fingering.getOptimizationWeight()).toBe(3);
  });
});
