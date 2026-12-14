/**
 * @author kort
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/note/Note.java (static method cents, also exposed as Note.cents).
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import { CENTS_IN_OCTAVE, LOG2 } from '../util/Constants.ts';

/** Interval from f1 up to f2, in cents. Java uses FastMath.log, replaced by Math.log. */
export function cents(f1: number, f2: number): number {
  return (Math.log(f2 / f1) / LOG2) * CENTS_IN_OCTAVE;
}
