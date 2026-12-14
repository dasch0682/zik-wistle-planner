/**
 * Global constants used across the project.
 *
 * Copyright (C) 2014, Edward Kort, Antoine Lefebvre, Burton Patkau.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 *
 * @author kort
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/util/Constants.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

// Only what the whistle chain uses is ported. Left out: getDecimalPrecision (GUI only),
// the air constants (only SimplePhysicalParameters, NAF) and the unused constants.

export type TemperatureType = 'C' | 'F';

export type LengthType = 'MM' | 'CM' | 'M' | 'IN' | 'FT';

export function getMultiplierToMetres(lengthType: LengthType): number {
  switch (lengthType) {
    case 'MM':
      return 0.001;
    case 'CM':
      return 0.01;
    case 'IN':
      return 0.0254;
    case 'FT':
      return 0.3048;
    default:
      return 1;
  }
}

export function getMultiplierFromMetres(lengthType: LengthType): number {
  switch (lengthType) {
    case 'MM':
      return 1000;
    case 'CM':
      return 100;
    case 'IN':
      return 39.370078740157484;
    case 'FT':
      return 3.2808398950131233;
    default:
      return 1;
  }
}

export const CENTS_IN_OCTAVE = 1200;

export const LOG2 = Math.log(2);
