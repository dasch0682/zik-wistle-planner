// @author kort
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/Termination.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Not ported: checkValidity (input validation), the empty TerminationInterface.

import { BorePoint } from './BorePoint.ts';

export class Termination extends BorePoint {
  protected flangeDiameter = 0;

  getFlangeDiameter(): number {
    return this.flangeDiameter;
  }

  setFlangeDiameter(flangeDiameter: number): void {
    this.flangeDiameter = flangeDiameter;
  }

  // Java defect kept: the override does not call super, so borePosition and
  // boreDiameter are not converted. Instrument.updateComponents overwrites both
  // from the last bore point.
  override convertDimensions(multiplier: number): void {
    this.flangeDiameter *= multiplier;
  }
}
