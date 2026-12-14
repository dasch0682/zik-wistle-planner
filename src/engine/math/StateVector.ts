/**
 * Class to manage acoustic state vectors with two elements: pressure and volume flow.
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
// com/wwidesigner/math/StateVector.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import { Complex } from './Complex.ts';

/**
 * Simple 2x1 complex vector representing the state of the air column at a
 * point in the bore. P refers to the pressure and U to the volume flow.
 *
 * series, getAdmittance and OpenEnd are not ported: the whistle chain does not use them.
 * Java copies each Complex (TransferMatrix.copyComplex). Complex is immutable here,
 * so references are shared.
 */
export class StateVector {
  // Protected in Java, where TransferMatrix reads them from the same package.
  readonly mP: Complex;
  readonly mU: Complex;

  constructor();
  constructor(p: Complex, u: Complex);
  constructor(from: StateVector);
  /** Construct a new state vector that satisfies Z equals getImpedance(). */
  constructor(Z: Complex);
  constructor(first?: Complex | StateVector, u?: Complex) {
    if (first === undefined) {
      this.mP = Complex.ZERO;
      this.mU = Complex.ZERO;
    } else if (first instanceof StateVector) {
      this.mP = first.mP;
      this.mU = first.mU;
    } else if (u !== undefined) {
      this.mP = first;
      this.mU = u;
    } else if (first.getReal() === Infinity) {
      // As in Java, only the real part is tested for infinity.
      this.mP = new Complex(1.0, 0.0);
      this.mU = new Complex(0.0, 0.0);
    } else if (first.getReal() === -Infinity) {
      this.mP = new Complex(-1.0, 0.0);
      this.mU = new Complex(0.0, 0.0);
    } else {
      // For greater robustness, divide both P and U by (1+Z),
      // so that both are between 0 and 1, but ratio still works out to Z.
      // From Paul Dickens, 2007.
      const Zplus1 = first.add(1.0);
      this.mP = first.divide(Zplus1);
      this.mU = Complex.ONE.divide(Zplus1);
    }
  }

  /** A state vector representing an ideal closed end. */
  static ClosedEnd(): StateVector {
    // At a closed end, acoustic flow is zero.
    return new StateVector(Complex.ONE, Complex.ZERO);
  }

  /** The impedance (Z) that a component with this state vector is presenting. */
  getImpedance(): Complex {
    return this.mP.divide(this.mU);
  }

  /** The reflectance (coefficient of reflection of pressure) presented by this state vector. */
  getReflectance(Z0: number): Complex {
    return this.mP.subtract(this.mU.multiply(Z0)).divide(this.mP.add(this.mU.multiply(Z0)));
  }

  /**
   * Add another state vector in parallel with this.
   * The result satisfies 1/Z = 1/this.Z + 1/other.Z.
   */
  parallel(other: StateVector): StateVector {
    const newU = this.mP.multiply(other.mU).add(other.mP.multiply(this.mU));
    const newP = this.mP.multiply(other.mP);
    return new StateVector(newP, newU);
  }
}
