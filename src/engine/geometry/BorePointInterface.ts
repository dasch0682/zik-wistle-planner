// @author kort
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/BorePointInterface.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

import type { PositionInterface } from './PositionInterface.ts';

export interface BorePointInterface extends PositionInterface {
  setBoreDiameter(boreDiameter: number): void;
  getBoreDiameter(): number;
}
