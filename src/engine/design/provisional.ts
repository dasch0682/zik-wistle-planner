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

/** Player's breath, the default (A2, docs/questions.md). Values of the WIDesigner
 * whistle study model and tests (WhistleStudyModel.java l. 150-151). */
export const PROVISIONAL_AIR = {
  temperature: 27, // degrees Celsius
  pressure: 98.4, // kPa
  relativeHumidity: 100, // percent
  xCO2: 0.04, // mol/mol
} as const;

/** Room air: the WIDesigner preference defaults (OptimizationPreferences.java l. 56-59;
 * CO2 390 ppm, converted as in StudyModel.java l. 1196). */
export const AMBIENT_AIR = {
  temperature: 20,
  pressure: 101.325,
  relativeHumidity: 45,
  xCO2: 390e-6,
} as const;

export type Air = { temperature: number; pressure: number; relativeHumidity: number; xCO2: number };

/** WIDesigner default blowing level, adjustable from 0 to 10 (A6, docs/questions.md). */
export const BLOWING_LEVEL = 5;
