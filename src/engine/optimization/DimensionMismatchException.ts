// Replaces org.apache.commons.math3.exception.DimensionMismatchException, thrown by
// the Java objective functions and constraints on arrays of the wrong length.
// Written for zik-wistle-planner (no Java or commons-math code copied).
// License: GPL-3.0-or-later.

export class DimensionMismatchException extends RangeError {
  readonly wrong: number;
  readonly expected: number;

  constructor(wrong: number, expected: number) {
    super(`dimension mismatch: ${wrong} != ${expected}`);
    this.name = 'DimensionMismatchException';
    this.wrong = wrong;
    this.expected = expected;
  }
}
