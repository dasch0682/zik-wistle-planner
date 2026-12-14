/**
 * Class to calculate transmission matrices for tubular waveguides.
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
 * @author Burton Patkau
 */

// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/calculation/Tube.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Ported functions are those the whistle chain calls:
// calcZload (UnflangedEndCalculator), calcR, calcZflanged, calcCylinderMatrix
// and calcConeMatrix (SimpleFippleMouthpieceCalculator, SimpleBoreSectionCalculator),
// and MINIMUM_CONE_LENGTH (Instrument). Not ported (not called by the whistle chain):
// calcZload_old, calcZflanged_old, calcZflanged_Kergomard.
// FastMath is replaced by Math.

import { Complex } from '../../math/Complex.ts';
import { TransferMatrix } from '../../math/TransferMatrix.ts';
import type { PhysicalParameters } from '../../util/PhysicalParameters.ts';

/**
 * Class to calculate transmission matrices for tubular waveguides.
 */
export class Tube {
  static readonly MINIMUM_CONE_LENGTH = 0.00001;

  /**
   * Calculate the impedance of an unflanged open end of a real pipe.
   * From F. Silva, Ph. Guillemain, J. Kergomard, B. Mallaroni, A. N. Norris,
   * "Approximation formulae for the acoustic radiation impedance of a cylindrical pipe,"
   * arXiv:0811.3625v1 [physics.class-ph] 21 Nov 2008.
   *
   * @param freq - fundamental frequency of the waveform.
   * @param radius - radius of pipe, in metres.
   * @param params - physical parameters
   * @return impedance as seen by pipe.
   */
  static calcZload(freq: number, radius: number, params: PhysicalParameters): Complex {
    const ka = params.calcWaveNumber(freq) * radius;
    const ka2 = ka * ka;
    const z0_denominator = params.calcZ0(radius) / (1.0 + ka2 * (0.1514 + 0.05221 * ka2));
    return new Complex(ka2 * (0.2499 + 0.05221 * ka2) * z0_denominator, ka * (0.6133 + 0.0381 * ka2) * z0_denominator);
  }

  /**
   * Calculate the radiation resistance at the open end of a real pipe,
   * assuming an infinite flange.
   * From F. Silva et al., arXiv:0811.3625v1, 2008.
   *
   * @param freq - fundamental frequency of the waveform.
   * @param radius - radius of pipe, in metres.
   * @param params - physical parameters
   * @return impedance as seen by pipe.
   */
  static calcR(freq: number, radius: number, params: PhysicalParameters): number {
    const ka = params.calcWaveNumber(freq) * radius;
    const ka2 = ka * ka;
    return (params.calcZ0(radius) * ka2 * (0.5 + 0.1053 * ka2)) / (1.0 + ka2 * (0.358 + 0.1053 * ka2));
  }

  /**
   * Calculate the impedance of an open end of a real pipe,
   * assuming an infinite flange.
   * From F. Silva et al., arXiv:0811.3625v1, 2008.
   *
   * @param freq - fundamental frequency of the waveform.
   * @param radius - radius of pipe, in metres.
   * @param params - physical parameters
   * @return impedance as seen by pipe.
   */
  static calcZflanged(freq: number, radius: number, params: PhysicalParameters): Complex {
    const ka = params.calcWaveNumber(freq) * radius;
    const ka2 = ka * ka;
    const z0_denominator = params.calcZ0(radius) / (1.0 + ka2 * (0.358 + 0.1053 * ka2));
    return new Complex(ka2 * (0.5 + 0.1053 * ka2) * z0_denominator, ka * (0.82159 + 0.059 * ka2) * z0_denominator);
  }

  /**
   * Calculate the transfer matrix of a cylinder.
   * @param waveNumber - 2*pi*f/c, in radians per metre
   * @param length - length of the cylinder, in metres.
   * @param radius - radius of the cylinder, in metres.
   * @param params - physical parameters
   * @return Transfer matrix
   */
  static calcCylinderMatrix(
    waveNumber: number,
    length: number,
    radius: number,
    params: PhysicalParameters,
  ): TransferMatrix {
    const Zc = params.calcZ0(radius);
    const epsilon = params.getAlphaConstant() / (radius * Math.sqrt(waveNumber));
    const gammaL = new Complex(epsilon, 1.0 + epsilon).multiply(waveNumber * length);
    const coshL = gammaL.cosh();
    const sinhL = gammaL.sinh();
    return new TransferMatrix(coshL, sinhL.multiply(Zc), sinhL.divide(Zc), coshL);
  }

  /**
   * Calculate the transfer matrix of a conical tube.
   * From: Antoine Lefebvre and Jean Kergomard.
   * @param waveNumber - 2*pi*f/c, in radians per metre
   * @param length - length of the tube, in metres.
   * @param sourceRadius - radius of source end the tube, in metres.
   * @param loadRadius - radius of load end the tube, in metres.
   * @param params - physical parameters
   * @return Transfer matrix
   */
  static calcConeMatrix(
    waveNumber: number,
    length: number,
    sourceRadius: number,
    loadRadius: number,
    params: PhysicalParameters,
  ): TransferMatrix {
    if (sourceRadius === loadRadius) {
      return Tube.calcCylinderMatrix(waveNumber, length, sourceRadius, params);
    }

    // Mean complex wave vector along the whole cone, from Lefebvre and Kergomard.
    const alpha_0 = params.getAlphaConstant() / Math.sqrt(waveNumber);
    let epsilon: number;
    if (Math.abs(loadRadius - sourceRadius) <= 0.00001 * sourceRadius) {
      // Use limiting value as loadRadius approaches sourceRadius.
      epsilon = alpha_0 / loadRadius;
    } else {
      epsilon = (alpha_0 / (loadRadius - sourceRadius)) * Math.log(loadRadius / sourceRadius);
    }
    const mean = new Complex(1.0 + epsilon, -epsilon);
    let kMeanL: Complex;
    if (length >= Tube.MINIMUM_CONE_LENGTH) {
      kMeanL = mean.multiply(waveNumber * length);
    } else {
      // Limit how short the cone can be.
      // Length of zero leads to a divide-by-zero below.
      kMeanL = mean.multiply(waveNumber * Tube.MINIMUM_CONE_LENGTH);
    }

    // Cotangents of theta_in and theta_out.
    const cot_in = new Complex((loadRadius - sourceRadius) / sourceRadius).divide(kMeanL);
    const cot_out = new Complex((loadRadius - sourceRadius) / loadRadius).divide(kMeanL);

    // sine and cosine of kMean * L.
    const sin_kL = kMeanL.sin();
    const cos_kL = kMeanL.cos();

    const A = cos_kL.multiply(loadRadius / sourceRadius).subtract(sin_kL.multiply(cot_in));
    const B = Complex.I.multiply(sin_kL).multiply(params.calcZ0(loadRadius) * (loadRadius / sourceRadius));
    const C = Complex.I.multiply(loadRadius / (sourceRadius * params.calcZ0(sourceRadius))).multiply(
      sin_kL.multiply(cot_out.multiply(cot_in).add(1.0)).add(cos_kL.multiply(cot_out.subtract(cot_in))),
    );
    const D = cos_kL.multiply(sourceRadius / loadRadius).add(sin_kL.multiply(cot_out));

    return new TransferMatrix(A, B, C, D);
  }
}
