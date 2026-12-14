// Target tuning of a six-hole diatonic whistle, built from a key and a temperament,
// as the WIDesigner tuning wizard does: frequency = ratio x reference frequency
// (com/wwidesigner/note/wizard/ScalePage.java, "Create scale", l. 376-389).
//
// Data from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// GPL-3.0-or-later:
// - ratios: WWIDesigner/releases/2/WhistleStudy/temperaments/JustIntonation_diatonic_temperament.xml
//   and ET_diatonic_temperament.xml;
// - fingerings: WWIDesigner/releases/2/WhistleStudy/fingerings/diatonic_whistle_fingering.xml.
// Copies used by the tests: fixtures/inputs/wizard/.
// Reference frequency of the key: 12-tone equal temperament from A4 = 440 Hz, the
// value behind the WIDesigner tunings D4-Just, D5-Just, A4-Just, Bb4-Just, A4-Equal
// and D5-Equal (tests/design/targetTuning.test.ts).
// Modified 2026-12-14: rewritten as TypeScript data and functions for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { TargetNote } from './design.ts';

export type Temperament = 'just' | 'equal';

/** Two-octave diatonic scale with flattened seventh, 17 notes. */
export const TEMPERAMENT_RATIOS: Record<Temperament, readonly number[]> = {
  just: [
    1.0, 1.125, 1.25, 1.3333333333333333, 1.5, 1.6666666666666667, 1.7777777777777778, 1.875, 2.0, 2.25, 2.5,
    2.6666666666666667, 3.0, 3.3333333333333333, 3.5555555555555556, 3.75, 4.0,
  ],
  equal: [
    1.0, 1.122462048, 1.25992105, 1.334839854, 1.498307077, 1.6817928305, 1.781797436, 1.887748625, 2.0,
    2.244924097, 2.519842096, 2.669679708, 2.996614154, 3.363585661, 3.563594873, 3.775497251, 4.0,
  ],
};

/** Holes from the blade to the foot: x = closed, o = open. One entry per ratio. */
export const DIATONIC_FINGERINGS: readonly string[] = [
  'xxxxxx', 'xxxxxo', 'xxxxoo', 'xxxooo', 'xxoooo', 'xooooo', 'oxxooo', 'oooooo',
  'oxxxxx', 'xxxxxo', 'xxxxoo', 'xxxooo', 'xxoooo', 'xooooo', 'oxoxxx', 'oooooo',
  'oxxooo',
];

/** Scale degree (0 = tonic, 6 = flattened seventh, 7 = seventh) of each ratio. */
const DEGREES = [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7, 0] as const;

/** Key names, one per pitch class from C, with the usual major-key spelling. */
const KEY_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

export interface Key {
  /** MIDI note number of the lowest note (all holes closed). 62 = D4. */
  midi: number;
}

/** Keys offered, from G3 to D5. */
export const KEYS: readonly Key[] = Array.from({ length: 74 - 55 + 1 }, (_, i) => ({ midi: 55 + i }));

/** For example "D4", "Bb3". */
export function keyLabel(key: Key): string {
  return `${KEY_NAMES[key.midi % 12]}${Math.floor(key.midi / 12) - 1}`;
}

/** Equal-temperament frequency from A4 = 440 Hz. */
export function referenceFrequency(key: Key): number {
  return 440 * Math.pow(2, (key.midi - 69) / 12);
}

const LETTERS = 'CDEFGAB';
const NATURAL_PITCH = [0, 2, 4, 5, 7, 9, 11];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

function accidental(n: number): string {
  return n > 0 ? '#'.repeat(n) : 'b'.repeat(-n);
}

/**
 * Note names of the scale, without octave: the major scale of the key, plus the
 * flattened seventh. As in the WIDesigner tunings, a flattened seventh that is a
 * natural next to a sharp seventh is written "-nat" (D: C-nat, C#).
 */
export function scaleNames(key: Key): string[] {
  const name = KEY_NAMES[key.midi % 12]!;
  const letter = LETTERS.indexOf(name[0]!);
  const tonic = key.midi % 12;
  const names = MAJOR.map((step, k) => {
    const l = (letter + k) % 7;
    let shift = (tonic + step - NATURAL_PITCH[l]!) % 12;
    if (shift > 6) shift -= 12;
    if (shift < -6) shift += 12;
    return { letter: LETTERS[l]!, shift };
  });
  const seventh = names[6]!;
  const flatSeventh =
    seventh.shift === 1 ? `${seventh.letter}-nat` : `${seventh.letter}${accidental(seventh.shift - 1)}`;
  const major = names.map((n) => `${n.letter}${accidental(n.shift)}`);
  return [...major.slice(0, 6), flatSeventh, major[6]!];
}

/** The 17 target notes of a six-hole diatonic whistle in this key. */
export function diatonicTuning(key: Key, temperament: Temperament): TargetNote[] {
  const reference = referenceFrequency(key);
  const names = scaleNames(key);
  return TEMPERAMENT_RATIOS[temperament].map((ratio, i) => ({
    name: names[DEGREES[i]!]!,
    frequency: ratio * reference,
    openHole: [...DIATONIC_FINGERINGS[i]!].map((h) => h === 'o'),
  }));
}
