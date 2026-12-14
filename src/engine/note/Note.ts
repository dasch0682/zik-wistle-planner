/**
 * @author kort
 */
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/note/Note.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
// The copy constructor is not ported: the whistle chain does not call it.

import { cents } from './cents.ts';

export class Note {
  protected name: string | null = null;
  protected frequency: number | null = null;
  protected frequencyMin: number | null = null;
  protected frequencyMax: number | null = null;

  getName(): string | null {
    return this.name;
  }

  setName(aName: string | null): void {
    this.name = aName;
  }

  getFrequency(): number | null {
    return this.frequency;
  }

  setFrequency(aFrequency: number | null): void {
    this.frequency = aFrequency;
  }

  getFrequencyMin(): number | null {
    return this.frequencyMin;
  }

  setFrequencyMin(aFrequencyMin: number | null): void {
    this.frequencyMin = aFrequencyMin;
  }

  getFrequencyMax(): number | null {
    return this.frequencyMax;
  }

  setFrequencyMax(aFrequencyMax: number | null): void {
    this.frequencyMax = aFrequencyMax;
  }

  static cents(f1: number, f2: number): number {
    return cents(f1, f2);
  }
}
