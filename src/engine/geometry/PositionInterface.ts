// @author kort
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/geometry/PositionInterface.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

export interface PositionInterface {
  getName(): string | null;
  getBorePosition(): number;
  setBorePosition(position: number): void;
}
