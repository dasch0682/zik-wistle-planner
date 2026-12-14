/*
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements.  See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with
 * the License.  You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// Ported from Apache Commons Math 3.6.1, org/apache/commons/math3/complex/Complex.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// Only the operations used by the WIDesigner whistle code are kept.
// FastMath is replaced by Math: cos, sin, cosh, sinh and atan2 may differ in the last bits.

/**
 * Immutable complex number.
 * NaN and infinite values behave as in Commons Math, which is not IEEE 754
 * component by component: any infinite operand of a product gives INF + INF i,
 * and division by zero gives NaN + NaN i.
 */
export class Complex {
  static readonly I: Complex = new Complex(0.0, 1.0);
  static readonly ONE: Complex = new Complex(1.0, 0.0);
  static readonly ZERO: Complex = new Complex(0.0, 0.0);
  private static readonly NaN: Complex = new Complex(NaN, NaN);
  private static readonly INF: Complex = new Complex(Infinity, Infinity);

  private readonly real: number;
  private readonly imaginary: number;
  private readonly isNaN: boolean;
  private readonly isInfinite: boolean;

  constructor(real: number, imaginary = 0.0) {
    this.real = real;
    this.imaginary = imaginary;
    this.isNaN = Number.isNaN(real) || Number.isNaN(imaginary);
    this.isInfinite = !this.isNaN && (isInfiniteNumber(real) || isInfiniteNumber(imaginary));
  }

  static valueOf(realPart: number, imaginaryPart: number): Complex {
    if (Number.isNaN(realPart) || Number.isNaN(imaginaryPart)) {
      return Complex.NaN;
    }
    return new Complex(realPart, imaginaryPart);
  }

  getReal(): number {
    return this.real;
  }

  getImaginary(): number {
    return this.imaginary;
  }

  abs(): number {
    if (this.isNaN) {
      return NaN;
    }
    if (this.isInfinite) {
      return Infinity;
    }
    const { real, imaginary } = this;
    if (Math.abs(real) < Math.abs(imaginary)) {
      if (imaginary === 0.0) {
        return Math.abs(real);
      }
      const q = real / imaginary;
      return Math.abs(imaginary) * Math.sqrt(1 + q * q);
    } else {
      if (real === 0.0) {
        return Math.abs(imaginary);
      }
      const q = imaginary / real;
      return Math.abs(real) * Math.sqrt(1 + q * q);
    }
  }

  getArgument(): number {
    return Math.atan2(this.imaginary, this.real);
  }

  add(addend: Complex | number): Complex {
    if (typeof addend === 'number') {
      if (this.isNaN || Number.isNaN(addend)) {
        return Complex.NaN;
      }
      return new Complex(this.real + addend, this.imaginary);
    }
    if (this.isNaN || addend.isNaN) {
      return Complex.NaN;
    }
    return new Complex(this.real + addend.real, this.imaginary + addend.imaginary);
  }

  subtract(subtrahend: Complex | number): Complex {
    if (typeof subtrahend === 'number') {
      if (this.isNaN || Number.isNaN(subtrahend)) {
        return Complex.NaN;
      }
      return new Complex(this.real - subtrahend, this.imaginary);
    }
    if (this.isNaN || subtrahend.isNaN) {
      return Complex.NaN;
    }
    return new Complex(this.real - subtrahend.real, this.imaginary - subtrahend.imaginary);
  }

  multiply(factor: Complex | number): Complex {
    const { real, imaginary } = this;
    if (typeof factor === 'number') {
      if (this.isNaN || Number.isNaN(factor)) {
        return Complex.NaN;
      }
      if (isInfiniteNumber(real) || isInfiniteNumber(imaginary) || isInfiniteNumber(factor)) {
        return Complex.INF;
      }
      return new Complex(real * factor, imaginary * factor);
    }
    if (this.isNaN || factor.isNaN) {
      return Complex.NaN;
    }
    if (
      isInfiniteNumber(real) ||
      isInfiniteNumber(imaginary) ||
      isInfiniteNumber(factor.real) ||
      isInfiniteNumber(factor.imaginary)
    ) {
      return Complex.INF;
    }
    return new Complex(
      real * factor.real - imaginary * factor.imaginary,
      real * factor.imaginary + imaginary * factor.real,
    );
  }

  divide(divisor: Complex | number): Complex {
    const { real, imaginary } = this;
    if (typeof divisor === 'number') {
      if (this.isNaN || Number.isNaN(divisor)) {
        return Complex.NaN;
      }
      if (divisor === 0) {
        return Complex.NaN;
      }
      if (isInfiniteNumber(divisor)) {
        return !this.isInfinite ? Complex.ZERO : Complex.NaN;
      }
      return new Complex(real / divisor, imaginary / divisor);
    }
    if (this.isNaN || divisor.isNaN) {
      return Complex.NaN;
    }
    const c = divisor.real;
    const d = divisor.imaginary;
    if (c === 0.0 && d === 0.0) {
      return Complex.NaN;
    }
    if (divisor.isInfinite && !this.isInfinite) {
      return Complex.ZERO;
    }
    if (Math.abs(c) < Math.abs(d)) {
      const q = c / d;
      const denominator = c * q + d;
      return new Complex((real * q + imaginary) / denominator, (imaginary * q - real) / denominator);
    } else {
      const q = d / c;
      const denominator = d * q + c;
      return new Complex((imaginary * q + real) / denominator, (imaginary - real * q) / denominator);
    }
  }

  sin(): Complex {
    if (this.isNaN) {
      return Complex.NaN;
    }
    return new Complex(
      Math.sin(this.real) * Math.cosh(this.imaginary),
      Math.cos(this.real) * Math.sinh(this.imaginary),
    );
  }

  cos(): Complex {
    if (this.isNaN) {
      return Complex.NaN;
    }
    return new Complex(
      Math.cos(this.real) * Math.cosh(this.imaginary),
      -Math.sin(this.real) * Math.sinh(this.imaginary),
    );
  }

  sinh(): Complex {
    if (this.isNaN) {
      return Complex.NaN;
    }
    return new Complex(
      Math.sinh(this.real) * Math.cos(this.imaginary),
      Math.cosh(this.real) * Math.sin(this.imaginary),
    );
  }

  cosh(): Complex {
    if (this.isNaN) {
      return Complex.NaN;
    }
    return new Complex(
      Math.cosh(this.real) * Math.cos(this.imaginary),
      Math.sinh(this.real) * Math.sin(this.imaginary),
    );
  }
}

/** Java Double.isInfinite. */
function isInfiniteNumber(x: number): boolean {
  return x === Infinity || x === -Infinity;
}
