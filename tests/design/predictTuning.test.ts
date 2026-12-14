// predictTuning on the SamplePVC inputs, against fixtures/java/tuning/samplepvc.json
// (results.blown.linearV level 5).

import { describe, expect, it } from 'vitest';
import { D4_JUST } from '../../src/engine/design/d4Just.ts';
import type { Design, TargetNote } from '../../src/engine/design/design.ts';
import { DesignError, predictTuning } from '../../src/engine/design/predictTuning.ts';
import { gonzatoLowD, toDesign } from '../../src/engine/design/whistle.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';
import { loadInstrument, loadTuning } from '../support/inputs.ts';

function targets(file: string): TargetNote[] {
  return loadTuning(file)
    .getFingering()
    .map((f) => ({
      name: f.getNote()!.getName()!,
      frequency: f.getNote()!.getFrequency(),
      frequencyMin: f.getNote()!.getFrequencyMin(),
      frequencyMax: f.getNote()!.getFrequencyMax(),
      openHole: f.getOpenHole(),
      optimizationWeight: f.getOptimizationWeight(),
    }));
}

function samplePvc(): Design {
  const instrument = loadInstrument('SamplePVC-Whistle');
  const mouthpiece = instrument.getMouthpiece()!;
  const fipple = mouthpiece.getFipple()!;
  return {
    window: { length: fipple.getWindowLength(), width: fipple.getWindowWidth(), height: fipple.getWindowHeight()! },
    windway: { height: fipple.getWindwayHeight()!, length: fipple.getWindwayLength()! },
    beta: mouthpiece.getBeta()!,
    bore: instrument.getBorePoint().map((p) => ({ position: p.getBorePosition(), diameter: p.getBoreDiameter() })),
    flangeDiameter: instrument.getTermination()!.getFlangeDiameter(),
    holes: instrument
      .getHole()
      .map((h) => ({ position: h.getBorePosition(), diameter: h.getDiameter(), height: h.getHeight() })),
    tuning: targets('SamplePVC-tuning'),
  };
}

describe('predictTuning', () => {
  it('gives the Java frequencies on SamplePVC', () => {
    const rows = loadFixture('tuning/samplepvc.json').results.blown.linearV['5'].fingerings;
    const predicted = predictTuning(samplePvc());
    expect(predicted).toHaveLength(rows.length);
    predicted.forEach((note, i) => {
      const row = rows[i];
      expect(note.name).toBe(row.name);
      for (const [actual, expected] of [
        [note.predicted, row.frequency],
        [note.frequencyMin, row.frequencyMin],
        [note.frequencyMax, row.frequencyMax],
      ]) {
        if (expected === null) expect(actual).toBeNull();
        else expectClose(actual!, expected, `${i} ${row.name}`);
      }
      if (row.cents === null) expect(note.cents).toBeNull();
      else expect(Math.abs(note.cents! - row.cents)).toBeLessThan(1e-8);
    });
  });

  it('carries the D4 just tuning of fixtures/inputs/D4-Just.xml', () => {
    const fromXml = loadTuning('D4-Just')
      .getFingering()
      .map((f) => ({ name: f.getNote()!.getName(), frequency: f.getNote()!.getFrequency(), openHole: f.getOpenHole() }));
    expect(D4_JUST).toEqual(fromXml);
  });

  it('predicts every note of the default low D whistle', () => {
    expect(predictTuning(toDesign(gonzatoLowD(), D4_JUST))).toHaveLength(D4_JUST.length);
  });

  it('refuses a hole outside the tube', () => {
    const whistle = gonzatoLowD();
    whistle.holes[5]!.position.value = whistle.length.value + 1;
    expect(() => predictTuning(toDesign(whistle, D4_JUST))).toThrow(DesignError);
  });
});
