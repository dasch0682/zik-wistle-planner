/**
 * Class to represent an acoustic transfer matrix in a transmission matrix model.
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
// com/wwidesigner/math/TransferMatrix.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
// Modified 2026-12-13: makeIdentity added (used by MouthpieceCalculator).

import { Complex } from './Complex.ts';
import { StateVector } from './StateVector.ts';

/**
 * Simple 2x2 complex matrix. Here e.g. PU represents the component of the
 * output pressure that depends on the input volume flow, etc.
 *
 * Not ported, because the whistle chain does not use them: the identity and copy
 * constructors, the matrix product, the static multiply overloads,
 * determinant (only in Java asserts), the getters and setters.
 * Java copies each Complex (copyComplex). Complex is immutable here,
 * so references are shared.
 */
export class TransferMatrix {
  readonly mPP: Complex;
  readonly mPU: Complex;
  readonly mUP: Complex;
  readonly mUU: Complex;

  constructor(pp: Complex, pu: Complex, up: Complex, uu: Complex) {
    this.mPP = pp;
    this.mPU = pu;
    this.mUP = up;
    this.mUU = uu;
  }

  static makeIdentity(): TransferMatrix {
    return new TransferMatrix(Complex.ONE, Complex.ZERO, Complex.ZERO, Complex.ONE);
  }

  multiply(rhs: StateVector): StateVector {
    return new StateVector(
      this.mPP.multiply(rhs.mP).add(this.mPU.multiply(rhs.mU)),
      this.mUP.multiply(rhs.mP).add(this.mUU.multiply(rhs.mU)),
    );
  }
}
