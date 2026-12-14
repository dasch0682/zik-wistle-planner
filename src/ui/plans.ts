// Published plans, the tuning they set (phase 7, U8, decision D2) and what loading one would replace.
// Written for zik-wistle-planner, created 2026-12-14. License: GPL-3.0-or-later.
// Modified 2026-12-14: measured limits follow a note only when it is the same note (phase 7 review).

import type { TargetNote } from '../engine/design/design.ts';
import type { PlanId } from '../engine/design/project.ts';
import { cents } from '../engine/note/cents.ts';
import { diatonicTuning, type Temperament } from '../engine/design/targetTuning.ts';
import { DIMENSION_KEYS, gonzatoLowC, gonzatoLowD, type WhistleDimensions } from '../engine/design/whistle.ts';

/** Published plans and the key each one is built for (lowest note D4, C4). */
export const PLANS: Record<PlanId, { make: () => WhistleDimensions; midi: number }> = {
  D: { make: gonzatoLowD, midi: 62 },
  C: { make: gonzatoLowC, midi: 60 },
};

/** A target note with a fingering that can be edited. */
type Note = TargetNote & { openHole: boolean[] };

/** The generated target tuning of a key, as edited in the table. */
export function generateTuning(midi: number, temperament: Temperament): Note[] {
  return diatonicTuning({ midi }, temperament).map((n) => ({
    name: n.name,
    frequency: n.frequency,
    openHole: [...n.openHole],
  }));
}

/** True when a measured limit (fmin or fmax) goes with the note. */
export const hasMeasures = (n: TargetNote): boolean => n.frequencyMin != null || n.frequencyMax != null;

/**
 * Same fingering at the same pitch: within a quarter tone, which covers a change of
 * temperament but not the next key, a semitone away.
 */
function sameNote(a: TargetNote, b: TargetNote): boolean {
  if (a.frequency === null || b.frequency === null || a.openHole.join() !== b.openHole.join()) return false;
  return Math.abs(cents(a.frequency, b.frequency)) < 50;
}

/**
 * Copies the measured limits of `old` to the notes of `next` that are the same notes, so that a
 * measure never passes to another key. A note of `next` with its own limits keeps them. True
 * when some measures found no note and are lost.
 */
export function carryMeasures(old: readonly TargetNote[], next: TargetNote[]): boolean {
  const left = old.filter(hasMeasures);
  for (const note of next) {
    const i = left.findIndex((o) => sameNote(o, note));
    if (i < 0) continue;
    const [o] = left.splice(i, 1);
    if (hasMeasures(note)) continue;
    if (o!.frequencyMin != null) note.frequencyMin = o!.frequencyMin;
    if (o!.frequencyMax != null) note.frequencyMax = o!.frequencyMax;
  }
  return left.length > 0;
}

/**
 * True when the tuning is not the generated one of this key and temperament: regenerating it
 * would lose something. Measured limits are not compared (see carryMeasures).
 */
export function tuningEdited(tuning: readonly TargetNote[], midi: number, temperament: Temperament): boolean {
  const generated = generateTuning(midi, temperament);
  return (
    tuning.length !== generated.length ||
    tuning.some((n, i) => {
      const g = generated[i]!;
      return (
        n.name !== g.name ||
        n.frequency === null ||
        Math.abs(n.frequency - g.frequency!) > 1e-6 ||
        n.openHole.join() !== g.openHole.join() ||
        n.optimizationWeight != null
      );
    })
  );
}

const values = (w: WhistleDimensions): string =>
  JSON.stringify([DIMENSION_KEYS.map((k) => w[k].value), w.holes.map((h) => [h.position.value, h.diameter.value])]);

/** True when the dimensions are those of no published plan: loading a plan would lose them. */
export function dimensionsEdited(whistle: WhistleDimensions): boolean {
  const current = values(whistle);
  return Object.values(PLANS).every((p) => values(p.make()) !== current);
}
