// PROVISIONAL values: everything the published plan does not give. None of them is
// measured or sourced; the user still has to decide each one. Lengths in mm.
// SPDX-License-Identifier: GPL-3.0-or-later

export const PROVISIONAL_DIMENSIONS = {
  wallThickness: 1.5,
  outerDiameter: 25,
  windowHeight: 3,
  windwayHeight: 1.5,
  windwayLength: 30,
  beta: 0.4,
  /** Plug face set back from the upstream edge of the window (0 = flush with it). */
  plugRecess: 0,
} as const;

/** Player's breath. Open question A2 (docs/questions.md). */
export const PROVISIONAL_AIR = {
  temperature: 27, // degrees Celsius
  pressure: 98.4, // kPa
  relativeHumidity: 100, // percent
  xCO2: 0.04, // mol/mol
} as const;

export type Air = { temperature: number; pressure: number; relativeHumidity: number; xCO2: number };

/** WIDesigner default blowing level (0 .. 10). */
export const BLOWING_LEVEL = 5;
