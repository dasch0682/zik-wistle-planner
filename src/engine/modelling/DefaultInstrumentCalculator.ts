/**
 * Base class for calculating instrument playing characteristics.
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
// com/wwidesigner/modelling/DefaultInstrumentCalculator.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported: the no-argument and (instrument, params) constructors (see
// InstrumentCalculator.ts).

import type { Complex } from '../math/Complex.ts';
import type { StateVector } from '../math/StateVector.ts';
import type { TransferMatrix } from '../math/TransferMatrix.ts';
import { BoreSection } from '../geometry/BoreSection.ts';
import type { Hole } from '../geometry/Hole.ts';
import type { Instrument } from '../geometry/Instrument.ts';
import type { Fingering } from '../note/Fingering.ts';
import { InstrumentCalculator } from './InstrumentCalculator.ts';

export class DefaultInstrumentCalculator extends InstrumentCalculator {
  private calcInputStateVector(freq: number, fingering: Fingering): StateVector {
    // Java throws NullPointerException if the instrument or the parameters are unset.
    const instrument = this.instrument!;
    const params = this.params!;
    const waveNumber = params.calcWaveNumber(freq);
    const openHole = fingering.getOpenHole();
    let nextHoleIndex = openHole.length - 1;

    // Start with the state vector of the termination,
    // and multiply by transfer matrices of each hole and bore segment
    // from the termination up to and including the mouthpiece.

    let isOpenEnd = true;
    if (fingering.getOpenEnd() !== null && !fingering.getOpenEnd()) {
      isOpenEnd = false;
    }
    let sv = this.terminationCalculator.calcStateVector(instrument.getTermination()!, isOpenEnd, waveNumber, params);
    let tm: TransferMatrix;
    const components = instrument.getComponents();
    for (let componentNr = components.length - 1; componentNr >= 0; --componentNr) {
      const component = components[componentNr]!;
      if (component instanceof BoreSection) {
        tm = this.boreSectionCalculator.calcTransferMatrix(component, waveNumber, params);
      } else {
        const index = nextHoleIndex--;
        const isOpen = openHole[index];
        if (isOpen === undefined) {
          // Java: List.get throws IndexOutOfBoundsException.
          throw new RangeError(`fingering has no openHole entry at index ${index}`);
        }
        tm = this.holeCalculator.calcTransferMatrix(component as Hole, isOpen, waveNumber, params);
      }
      sv = tm.multiply(sv);
    }
    sv = this.mouthpieceCalculator.calcStateVector(sv, instrument.getMouthpiece()!, waveNumber, params);

    return sv;
  }

  calcReflectionCoefficient(frequency: number, fingering: Fingering): Complex {
    const sv = this.calcInputStateVector(frequency, fingering);

    const headRadius = this.instrument!.getMouthpiece()!.getBoreDiameter() / 2;

    const reflectance = sv.getReflectance(this.params!.calcZ0(headRadius));
    return reflectance;
  }

  calcZ(freq: number, fingering: Fingering): Complex {
    return this.calcInputStateVector(freq, fingering).getImpedance();
  }

  protected calcGainFromZ(freq: number, Z: Complex): number {
    // Magnitude of loop gain for a given note, after Auvray, 2012.
    // Loop gain G = gainFactor * freq * rho / abs(Z).

    const G0 = this.instrument!.getMouthpiece()!.getGainFactor();
    if (G0 === null) {
      return 1.0;
    }
    const gain = (G0 * freq * this.params!.getRho()) / Z.abs();
    return gain;
  }

  isCompatible(_aInstrument: Instrument | null): boolean {
    // This default calculator is not specific to any type of instrument.
    return true;
  }
}
