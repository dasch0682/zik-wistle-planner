/**
 * Class for finding the playing frequencies of an instrument.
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
// com/wwidesigner/modelling/PlayingRange.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported (not used by the whistle chain): findX (LinearXInstrumentTuner only),
// the ZMagnitude function (only used by the commented-out findZMinimum; the Java
// constructor builds one that is never read), Gain(aTargetGain) and getFingering.
// The System.out.println calls in the catch blocks of findX, findFmin and findZRatio
// are not ported (diagnostic output only).
// Java inner classes Reactance, Gain and ZRatio read calculator and fingering of the
// enclosing PlayingRange at each call; here they hold a reference to it.

import { BrentOptimizer, SearchInterval, type UnivariatePointValuePair } from '../math/BrentOptimizer.ts';
import { BrentSolver, type UnivariateFunction } from '../math/BrentSolver.ts';
import { Complex } from '../math/Complex.ts';
import type { Fingering } from '../note/Fingering.ts';
import type { InstrumentCalculator } from './InstrumentCalculator.ts';

/* Find playing ranges within a ratio of SearchBoundRatio
 * of a specified frequency. */
const SearchBoundRatio = 2.0; // Within an octave.
/* Acceptable solutions are within this ratio of specified frequency.
 * Only search beyond this if necessary. */
const PreferredSolutionRatio = 1.12; // Within 200 cents.
/* Basic step size for bracket search, as a fraction of f.
 * Big assumption: within the range of interest, function(f).value
 * has no more than one root between f and f*(1+Granularity). */
const Granularity = 0.012; // About 20 cents.
/* Loop gain that defines fmin for a playing range. */
const MinimumGain = 1.0;

/**
 * Java Double.toString for the message of NoPlayingRange: integral values keep
 * ".0". Other values use the JavaScript shortest form, which can differ from
 * Java 8 in the last digits or in the exponent notation (message text only).
 */
function javaDoubleString(x: number): string {
  return Number.isInteger(x) && Math.abs(x) < 1e7 ? x.toFixed(1) : String(x);
}

/** PlayingRange.NoPlayingRange (a RuntimeException in Java). */
export class NoPlayingRange extends Error {
  private readonly freq: number;

  constructor(aFreq: number) {
    super(`No playing range near ${javaDoubleString(aFreq)}`);
    this.name = 'NoPlayingRange';
    this.freq = aFreq;
  }

  getFreq(): number {
    return this.freq;
  }
}

/**
 * Extension of UnivariateFunction that includes a function
 * to provide a value at a specified impedance.
 * (Java overloads value(double) and value(Complex).)
 */
export interface UnivariateZFunction extends UnivariateFunction {
  value(f: number): number;
  value(z: Complex): number;
}

/**
 * Function for finding frequencies at which reactance is zero, or other
 * specified value. Satisfies value = 0 when X = x0, and d/df value = d/df X.
 */
export class Reactance implements UnivariateZFunction {
  private readonly range: PlayingRange;
  targetX: number;

  constructor(range: PlayingRange, targetReactance = 0.0) {
    this.range = range;
    this.targetX = targetReactance;
  }

  value(f: number): number;
  value(z: Complex): number;
  value(fOrZ: number | Complex): number {
    const z = fOrZ instanceof Complex ? fOrZ : this.range.calculator.calcZ(fOrZ, this.range.fingering);
    return z.getImaginary() - this.targetX;
  }
}

/** Function for finding frequencies at which loop gain is MinimumGain. */
export class Gain implements UnivariateFunction {
  private readonly range: PlayingRange;
  targetGain: number;

  constructor(range: PlayingRange) {
    this.range = range;
    this.targetGain = MinimumGain;
  }

  value(f: number): number {
    return this.range.calculator.calcGain(f, this.range.fingering) - this.targetGain;
  }
}

/**
 * Function for finding local minima of Im(Z)/Re(Z),
 * or a specified value of Im(Z)/Re(Z), the tangent of the phase angle.
 */
export class ZRatio implements UnivariateZFunction {
  private readonly range: PlayingRange;
  targetRatio: number;

  constructor(range: PlayingRange, target = 0.0) {
    this.range = range;
    this.targetRatio = target;
  }

  value(f: number): number;
  value(z: Complex): number;
  value(fOrZ: number | Complex): number {
    const z = fOrZ instanceof Complex ? fOrZ : this.range.calculator.calcZ(fOrZ, this.range.fingering);
    return z.getImaginary() / z.getReal() - this.targetRatio;
  }
}

/**
 * Finds playing frequencies of an instrument for one fingering.
 *
 *      fnom satisfies Im(Z(fnom)) = 0.0 and d/df Im(Z(fnom)) > 0.0
 * or   fnom satisfies Im(Z(fnom)) = x0, for some x0.
 *
 *      fmin < fmax
 *      fmax satisfies Im(Z(fnom)) = 0.0 and d/df Im(Z(fnom)) > 0.0
 *                     and Gain(fmax) > MinimumGain
 *      fmin satisfies Gain(fmin) = MinimumGain
 *                  or Gain(fmin) > MinimumGain
 *                     and fmin is a local minimum of Im(Z)/Re(Z).
 */
export class PlayingRange {
  // A calculator for the instrument being modeled.
  readonly calculator: InstrumentCalculator;
  // Fingering for the current note being modeled.
  fingering: Fingering;

  protected reactance: Reactance;
  protected gainOne: Gain;
  protected zRatio: ZRatio;
  protected solver: BrentSolver;
  protected optimizer: BrentOptimizer;

  constructor(aCalculator: InstrumentCalculator, aFingering: Fingering) {
    this.calculator = aCalculator;
    this.fingering = aFingering;
    this.reactance = new Reactance(this);
    this.gainOne = new Gain(this);
    this.zRatio = new ZRatio(this);
    this.solver = new BrentSolver();
    this.optimizer = new BrentOptimizer(0.0001, 0.0001); // Approximate minimum is sufficient.
  }

  /**
   * Find a bracket for a root of function.value(calcZ(f)) above nearFreq.
   * Returns {lowerFreq, upperFreq} with function(lowerFreq) < 0 < function(upperFreq)
   * and nearFreq <= lowerFreq < upperFreq <= upperBound, or {-1, 0}.
   */
  protected findBracketAbove(
    nearFreq: number,
    zNear: Complex,
    func: UnivariateZFunction,
    upperBound: number,
  ): [number, number] {
    const stepSize = nearFreq * Granularity; // Step size for search.
    let lowerFreq = nearFreq;
    let zLower = zNear;

    // First, ensure that function(lowerFreq) < 0.
    while (func.value(zLower) >= 0.0) {
      lowerFreq += stepSize;
      if (lowerFreq >= upperBound) {
        return [-1.0, 0.0];
      }
      zLower = this.calculator.calcZ(lowerFreq, this.fingering);
    }

    // Search up until function(upperFreq) > 0.
    let upperFreq = lowerFreq + stepSize;
    let zUpper = this.calculator.calcZ(upperFreq, this.fingering);

    while (func.value(zUpper) <= 0.0) {
      if (func.value(zUpper) < 0.0) {
        // Move up the lower end of the bracket.
        lowerFreq = upperFreq;
        zLower = zUpper;
      }
      upperFreq += stepSize;
      if (upperFreq > upperBound) {
        return [-1.0, 0.0];
      }
      zUpper = this.calculator.calcZ(upperFreq, this.fingering);
    }

    return [lowerFreq, upperFreq];
  }

  /**
   * Find a bracket for a root of function.value(calcZ(f)) below nearFreq.
   * Returns {lowerFreq, upperFreq} with function(lowerFreq) < 0 < function(upperFreq)
   * and lowerBound <= lowerFreq < upperFreq <= nearFreq, or {-1, 0}.
   */
  protected findBracketBelow(
    nearFreq: number,
    zNear: Complex,
    func: UnivariateZFunction,
    lowerBound: number,
  ): [number, number] {
    const stepSize = nearFreq * Granularity; // Step size for search.
    let upperFreq = nearFreq;
    let zUpper = zNear;

    // First, ensure that function(upperFreq) > 0.
    while (func.value(zUpper) <= 0.0) {
      upperFreq -= stepSize;
      if (upperFreq <= lowerBound) {
        return [-1.0, 0.0];
      }
      zUpper = this.calculator.calcZ(upperFreq, this.fingering);
    }

    // Search down until function(lowerFreq) < 0.
    let lowerFreq = upperFreq - stepSize;
    let zLower = this.calculator.calcZ(lowerFreq, this.fingering);

    while (func.value(zLower) >= 0.0) {
      if (func.value(zLower) > 0.0) {
        // Move down the upper end of the bracket.
        upperFreq = lowerFreq;
        zUpper = zLower;
      }
      lowerFreq -= stepSize;
      if (lowerFreq < lowerBound) {
        return [-1.0, 0.0];
      }
      zLower = this.calculator.calcZ(lowerFreq, this.fingering);
    }

    return [lowerFreq, upperFreq];
  }

  /**
   * Find a bracket near nearFreq for a root, with positive slope, of an
   * impedance-valued function. Post: nearFreq/SearchBoundRatio <= lowerFreq
   * < upperFreq <= nearFreq*SearchBoundRatio, function(lowerFreq) < 0,
   * function(upperFreq) > 0. nearFreq is not necessarily between the bounds.
   * @throws NoPlayingRange if no bracket is found.
   */
  findBracket(nearFreq: number, func: UnivariateZFunction): [number, number] {
    let freq = nearFreq;
    let zNear = this.calculator.calcZ(freq, this.fingering);
    let limitFreq: number;
    let upwardBracket: [number, number];
    let downwardBracket: [number, number];

    while (func.value(zNear) === 0.0) {
      // For the unlikely case that we landed right on a zero,
      // adjust the frequency slightly.
      freq = freq * 0.999;
      zNear = this.calculator.calcZ(freq, this.fingering);
    }

    if (func.value(zNear) < 0.0) {
      // If starting function value is negative, start searching upward.
      upwardBracket = this.findBracketAbove(freq, zNear, func, nearFreq * SearchBoundRatio);
      if (upwardBracket[0] <= 0.0 || upwardBracket[1] > nearFreq * PreferredSolutionRatio) {
        // If result isn't close enough, search downward as well.
        if (upwardBracket[0] <= 0.0) {
          limitFreq = nearFreq / SearchBoundRatio;
        } else {
          limitFreq = (nearFreq * nearFreq) / upwardBracket[1];
        }
        downwardBracket = this.findBracketBelow(freq, zNear, func, limitFreq);
        if (downwardBracket[0] > 0.0) {
          // We found a better solution searching downward.
          return downwardBracket;
        }
      }
      if (upwardBracket[0] <= 0.0) {
        // We didn't find a bracket searching upward.
        throw new NoPlayingRange(nearFreq);
      }
      return upwardBracket;
    }

    // If starting function value is positive (or NaN), start searching downward.
    downwardBracket = this.findBracketBelow(freq, zNear, func, nearFreq / SearchBoundRatio);
    if (downwardBracket[0] <= 0.0 || downwardBracket[0] < nearFreq / PreferredSolutionRatio) {
      // If result isn't close enough, search upward as well.
      if (downwardBracket[0] <= 0.0) {
        limitFreq = nearFreq * SearchBoundRatio;
      } else {
        limitFreq = (nearFreq * nearFreq) / downwardBracket[0];
      }
      upwardBracket = this.findBracketAbove(freq, zNear, func, limitFreq);
      if (upwardBracket[0] > 0.0) {
        // We found a better solution searching upward.
        return upwardBracket;
      }
    }
    if (downwardBracket[0] <= 0.0) {
      // We didn't find a bracket searching downward.
      throw new NoPlayingRange(nearFreq);
    }
    return downwardBracket;
  }

  /**
   * Find the zero of reactance nearest to nearFreq
   * satisfying nearFreq/SearchBoundRatio <= f <= nearFreq*SearchBoundRatio.
   * @throws NoPlayingRange if there is no zero of X within that range, or if the
   * solver throws anything (Java catches Exception).
   */
  findXZero(nearFreq: number): number {
    let rootFreq: number; // Frequency at which Z.imag == 0.
    const bracket = this.findBracket(nearFreq, this.reactance);

    try {
      rootFreq = this.solver.solve(50, this.reactance, bracket[0], bracket[1]);
    } catch {
      throw new NoPlayingRange(nearFreq);
    }
    return rootFreq;
  }

  /**
   * Find fmin for a playing range, given fmax.
   * fmin is the highest frequency <= fmax that satisfies
   * either gain(fmin) == MinimumGain or fmin is a local minimum of Im(Z)/Re(Z).
   * @param fmax - maximum frequency, as returned by findXZero().
   * @throws NoPlayingRange
   */
  findFmin(fmax: number): number {
    const stepSize = fmax * Granularity; // Step size for search.

    // Upper bound on fmin is fmax.
    let lowerFreq = fmax;
    let z_lo = this.calculator.calcZ(fmax, this.fingering);
    let g_lo = this.calculator.calcGain(lowerFreq, z_lo);
    let ratio = z_lo.getImaginary() / z_lo.getReal();
    let minRatio = ratio + 1.0;
    if (g_lo < MinimumGain) {
      // Loop gain is too small, even at fmax.
      throw new NoPlayingRange(fmax);
    }

    // Lower bound on fmin either has gain < MinimumGain
    // or is past a local minimum of Im(Z)/Re(Z).
    while (g_lo >= MinimumGain && ratio < minRatio) {
      minRatio = ratio;
      lowerFreq -= stepSize;
      if (lowerFreq < fmax / SearchBoundRatio) {
        throw new NoPlayingRange(fmax);
      }
      z_lo = this.calculator.calcZ(lowerFreq, this.fingering);
      g_lo = this.calculator.calcGain(lowerFreq, z_lo);
      ratio = z_lo.getImaginary() / z_lo.getReal();
    }

    let freqGain: number; // Frequency at which gain == MinimumGain.
    let freqRatio: number; // Frequency of local minimum of Im(Z)/Re(Z).

    if (g_lo < MinimumGain) {
      // Find the point at which gain == MinimumGain.
      try {
        freqGain = this.solver.solve(50, this.gainOne, lowerFreq, fmax);
      } catch {
        throw new NoPlayingRange(fmax);
      }
    } else {
      freqGain = lowerFreq;
    }
    // Find the local minimum of Im(Z)/Re(Z).
    try {
      const minimum: UnivariatePointValuePair = this.optimizer.optimize(
        'MINIMIZE',
        this.zRatio,
        50,
        new SearchInterval(lowerFreq, fmax, 0.5 * (lowerFreq + fmax)),
      );
      freqRatio = minimum.getPoint();
    } catch {
      throw new NoPlayingRange(fmax);
    }
    if (freqRatio > freqGain) {
      return freqRatio;
    }
    return freqGain;
  }

  /**
   * Find the frequency with a specified ratio Im(Z)/Re(Z) nearest to nearFreq
   * satisfying nearFreq/SearchBoundRatio <= f <= nearFreq*SearchBoundRatio.
   * @param nearFreq - frequency to search near
   * @param targetRatio - target ratio Im(Z)/Re(Z)
   * @throws NoPlayingRange
   */
  findZRatio(nearFreq: number, targetRatio: number): number {
    let rootFreq: number;
    const ratio = new ZRatio(this, targetRatio);
    const bracket = this.findBracket(nearFreq, ratio);

    try {
      rootFreq = this.solver.solve(50, ratio, bracket[0], bracket[1]);
    } catch {
      throw new NoPlayingRange(nearFreq);
    }
    return rootFreq;
  }

  setFingering(aFingering: Fingering): void {
    this.fingering = aFingering;
  }
}
