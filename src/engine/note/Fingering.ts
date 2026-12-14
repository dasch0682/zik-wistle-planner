/**
 * @author kort
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/note/Fingering.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
// Only what the tuners and evaluators use. The copy constructor, which drops the
// optimization weight in Java, is not ported (only the tuning wizard reaches it).
// Modified 2026-12-14: getStoredOptimizationWeight added for the XML writer.

import type { Note } from './Note.ts';

export class Fingering {
  protected note: Note | null = null;
  protected openHole: boolean[] | null = null;
  protected openEnd: boolean | null = null;
  protected optimizationWeight: number | null = null;

  getNote(): Note | null {
    return this.note;
  }

  setNote(aNote: Note | null): void {
    this.note = aNote;
  }

  /** Never null: an unset list is created empty, as in Java. Returns the list itself. */
  getOpenHole(): boolean[] {
    if (this.openHole === null) {
      this.openHole = [];
    }
    return this.openHole;
  }

  /** Keeps a reference to the list, as in Java. */
  setOpenHole(aOpenHole: boolean[] | null): void {
    this.openHole = aOpenHole;
  }

  addOpenHole(newOpenHole: boolean): void {
    this.getOpenHole().push(newOpenHole);
  }

  getOpenEnd(): boolean | null {
    return this.openEnd;
  }

  setOpenEnd(aOpenEnd: boolean | null): void {
    this.openEnd = aOpenEnd;
  }

  /** 1 if unset, 0 if negative. Does not change the stored weight. */
  getOptimizationWeight(): number {
    if (this.optimizationWeight === null) {
      return 1;
    }
    if (this.optimizationWeight < 0) {
      return 0;
    }
    return this.optimizationWeight;
  }

  /** The stored weight, null if unset (getOptimizationWeight turns null into 1). Not in Java. */
  getStoredOptimizationWeight(): number | null {
    return this.optimizationWeight;
  }

  setOptimizationWeight(aOptimizationWeight: number | null): void {
    this.optimizationWeight = aOptimizationWeight;
  }
}
