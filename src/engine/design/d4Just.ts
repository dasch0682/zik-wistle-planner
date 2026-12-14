// Target tuning "Low D JI Tuning" (D4, just intonation) and its fingerings.
// Data from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// WWIDesigner/releases/2/WhistleStudy/tunings/D4-Just.xml, GPL-3.0-or-later.
// Copy used by the tests: fixtures/inputs/D4-Just.xml.
// Modified 2026-12-13: rewritten as TypeScript data for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { TargetNote } from './design.ts';

/** Holes from the blade to the foot: x = closed, o = open. */
function note(name: string, frequency: number, holes: string): TargetNote {
  return { name, frequency, openHole: [...holes].map((h) => h === 'o') };
}

export const D4_JUST: readonly TargetNote[] = [
  note('D', 293.66, 'xxxxxx'),
  note('E', 330.37, 'xxxxxo'),
  note('F#', 367.08, 'xxxxoo'),
  note('G', 391.55, 'xxxooo'),
  note('A', 440.50, 'xxoooo'),
  note('B', 489.44, 'xooooo'),
  note('C-nat', 522.07, 'oxxooo'),
  note('C#', 550.62, 'oooooo'),
  note('D', 587.33, 'oxxxxx'),
  note('E', 660.75, 'xxxxxo'),
  note('F#', 734.16, 'xxxxoo'),
  note('G', 783.10, 'xxxooo'),
  note('A', 880.99, 'xxoooo'),
  note('B', 978.88, 'xooooo'),
  note('C-nat', 1044.1, 'oxoxxx'),
  note('C#', 1101.2, 'oooooo'),
  note('D', 1174.7, 'oxxooo'),
];
