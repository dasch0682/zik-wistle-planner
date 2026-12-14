// Wires the ported classes as tools/java-fixtures does for the LinearV tuning.
// SPDX-License-Identifier: GPL-3.0-or-later

import { BorePoint } from '../geometry/BorePoint.ts';
import { Fipple } from '../geometry/Fipple.ts';
import { Hole } from '../geometry/Hole.ts';
import { Instrument } from '../geometry/Instrument.ts';
import { Mouthpiece } from '../geometry/Mouthpiece.ts';
import { Termination } from '../geometry/Termination.ts';
import { LinearVInstrumentTuner } from '../modelling/LinearVInstrumentTuner.ts';
import { WhistleCalculator } from '../modelling/WhistleCalculator.ts';
import { cents } from '../note/cents.ts';
import { Fingering } from '../note/Fingering.ts';
import { Note } from '../note/Note.ts';
import { Tuning } from '../note/Tuning.ts';
import { PhysicalParameters } from '../util/PhysicalParameters.ts';
import { validateDesign, type Design, type Issue } from './design.ts';
import { BLOWING_LEVEL, PROVISIONAL_AIR, type Air } from './provisional.ts';

export interface PredictedNote {
  name: string;
  openHole: readonly boolean[];
  target: number | null;
  predicted: number | null;
  /** From target to predicted. */
  cents: number | null;
  /** Playing range; null when the model finds none. */
  frequencyMin: number | null;
  frequencyMax: number | null;
}

export class DesignError extends Error {
  readonly issues: Issue[];

  constructor(issues: Issue[]) {
    super(`Invalid design: ${issues.map((i) => i.code).join(', ')}`);
    this.issues = issues;
  }
}

function toInstrument(design: Design): Instrument {
  const instrument = new Instrument();
  instrument.setLengthType('MM');

  const fipple = new Fipple();
  fipple.setWindowLength(design.window.length);
  fipple.setWindowWidth(design.window.width);
  fipple.setWindowHeight(design.window.height);
  fipple.setWindwayLength(design.windway.length);
  fipple.setWindwayHeight(design.windway.height);
  const mouthpiece = new Mouthpiece();
  mouthpiece.setPosition(0);
  mouthpiece.setBeta(design.beta);
  mouthpiece.setFipple(fipple);
  instrument.setMouthpiece(mouthpiece);

  for (const point of design.bore) {
    instrument.addBorePoint(new BorePoint(point.position, point.diameter));
  }
  for (const hole of design.holes) {
    instrument.addHole(new Hole(hole.position, hole.diameter, hole.height));
  }
  const termination = new Termination();
  termination.setFlangeDiameter(design.flangeDiameter);
  instrument.setTermination(termination);
  return instrument;
}

function toTuning(design: Design): Tuning {
  const tuning = new Tuning();
  tuning.setNumberOfHoles(design.holes.length);
  for (const target of design.tuning) {
    const note = new Note();
    note.setName(target.name);
    note.setFrequency(target.frequency);
    note.setFrequencyMin(target.frequencyMin ?? null);
    note.setFrequencyMax(target.frequencyMax ?? null);
    const fingering = new Fingering();
    fingering.setNote(note);
    fingering.setOpenHole([...target.openHole]);
    fingering.setOptimizationWeight(target.optimizationWeight ?? null);
    tuning.addFingering(fingering);
  }
  return tuning;
}

/** Predicted tuning of a design. Throws DesignError if the design cannot be computed. */
export function predictTuning(design: Design, air: Air = PROVISIONAL_AIR): PredictedNote[] {
  const issues = validateDesign(design);
  if (issues.length > 0) {
    throw new DesignError(issues);
  }
  const params = new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2);
  const instrument = toInstrument(design);
  const tuning = toTuning(design);
  const calculator = new WhistleCalculator();
  calculator.setPhysicalParameters(params);
  const tuner = new LinearVInstrumentTuner(BLOWING_LEVEL);
  tuner.setParams(params);
  tuner.setInstrument(instrument);
  tuner.setTuning(tuning);
  tuner.setCalculator(calculator);
  calculator.setInstrument(instrument);
  calculator.setPhysicalParameters(params);

  return tuner
    .getPredictedTuning()
    .getFingering()
    .map((fingering, i) => {
      const note = fingering.getNote()!;
      const source = design.tuning[i]!;
      const target = source.frequency;
      const predicted = note.getFrequency();
      return {
        name: source.name,
        openHole: source.openHole,
        target,
        predicted,
        cents: target === null || predicted === null ? null : cents(target, predicted),
        frequencyMin: note.getFrequencyMin(),
        frequencyMax: note.getFrequencyMax(),
      };
    });
}
