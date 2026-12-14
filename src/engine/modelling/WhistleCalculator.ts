/**
 * Class to calculate playing characteristics of whistles and other fipple flutes.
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
 */

// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/modelling/WhistleCalculator.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported: predictV (three overloads) and the Strouhal constants it uses; nothing
// in the Java code calls predictV.

import { DefaultHoleCalculator } from '../geometry/calculation/DefaultHoleCalculator.ts';
import { SimpleBoreSectionCalculator } from '../geometry/calculation/SimpleBoreSectionCalculator.ts';
import { SimpleFippleMouthpieceCalculator } from '../geometry/calculation/SimpleFippleMouthpieceCalculator.ts';
import { UnflangedEndCalculator } from '../geometry/calculation/UnflangedEndCalculator.ts';
import type { Instrument } from '../geometry/Instrument.ts';
import type { PhysicalParameters } from '../util/PhysicalParameters.ts';
import { DefaultInstrumentCalculator } from './DefaultInstrumentCalculator.ts';

export class WhistleCalculator extends DefaultInstrumentCalculator {
  constructor();
  constructor(aInstrument: Instrument, physicalParams: PhysicalParameters);
  constructor(aInstrument?: Instrument, physicalParams?: PhysicalParameters) {
    if (aInstrument !== undefined && physicalParams !== undefined) {
      super(
        aInstrument,
        new SimpleFippleMouthpieceCalculator(),
        new UnflangedEndCalculator(),
        new DefaultHoleCalculator(),
        new SimpleBoreSectionCalculator(),
        physicalParams,
      );
    } else {
      super(
        new SimpleFippleMouthpieceCalculator(),
        new UnflangedEndCalculator(),
        new DefaultHoleCalculator(),
        new SimpleBoreSectionCalculator(),
      );
    }
  }

  override isCompatible(aInstrument: Instrument | null): boolean {
    return aInstrument !== null && aInstrument.getMouthpiece() !== null && aInstrument.getMouthpiece()!.getFipple() !== null;
  }
}
