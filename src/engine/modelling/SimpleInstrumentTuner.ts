/**
 * Class to generate and display instrument tuning tables using simple instrument calculators.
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
// com/wwidesigner/modelling/SimpleInstrumentTuner.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { Fingering } from '../note/Fingering.ts';
import { InstrumentTuner } from './InstrumentTuner.ts';
import { NoPlayingRange, PlayingRange } from './PlayingRange.ts';

/**
 * InstrumentTuner for use with calculators that predict zero reactance at the
 * nominal playing frequency, rather than predicting minimum and maximum
 * frequencies of a playing range.
 */
export class SimpleInstrumentTuner extends InstrumentTuner {
  override predictedFrequency(fingering: Fingering): number | null {
    const frequency = fingering.getNote()?.getFrequency() ?? null;
    if (frequency === null) {
      return null;
    }
    const range = new PlayingRange(this.calculator!, fingering);
    try {
      return range.findXZero(frequency);
    } catch (e) {
      if (e instanceof NoPlayingRange) {
        return null;
      }
      throw e;
    }
  }
}
