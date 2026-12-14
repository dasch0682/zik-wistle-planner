// @author kort
//
// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/util/SortedPositionList.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// Modified 2026-12-14: get(index) added (used by BorePoint and the bore length adjusters).
// License: GPL-3.0-or-later.
//
// The Java class extends LinkedList; only the methods used by Instrument are provided.

import type { PositionInterface } from '../geometry/PositionInterface.ts';

/**
 * List kept sorted by bore position after each insertion. Elements at equal
 * positions keep their insertion order.
 *
 * The Java comparator never returns 0: it returns 1 for equal positions. With
 * fewer than 32 elements, Java's sort then behaves as a stable sort, which is what
 * is done here. Java defect not reproduced: from 32 elements on, that inconsistent
 * comparator gives no guarantee.
 */
export class SortedPositionList<T extends PositionInterface> implements Iterable<T> {
  private readonly elements: T[] = [];

  constructor(collection?: Iterable<T>) {
    if (collection !== undefined) {
      this.addAll(collection);
    }
  }

  add(element: T): boolean {
    this.elements.push(element);
    this.sort();
    return true;
  }

  addAll(collection: Iterable<T>): boolean {
    const added = [...collection];
    if (added.length === 0) {
      return false;
    }
    this.elements.push(...added);
    this.sort();
    return true;
  }

  /** Removes the first occurrence of this very object. */
  remove(element: T): boolean {
    const index = this.elements.indexOf(element);
    if (index < 0) {
      return false;
    }
    this.elements.splice(index, 1);
    return true;
  }

  size(): number {
    return this.elements.length;
  }

  /** Element at the given index (Java LinkedList.get). */
  get(index: number): T {
    const element = this.elements[index];
    if (element === undefined) {
      throw new RangeError(`SortedPositionList index ${index} out of range, size ${this.elements.length}`);
    }
    return element;
  }

  getLast(): T {
    const last = this.elements[this.elements.length - 1];
    if (last === undefined) {
      throw new Error('SortedPositionList is empty');
    }
    return last;
  }

  /** The leading elements located strictly before maxExclusivePosition. */
  headList(maxExclusivePosition: number): SortedPositionList<T> {
    const head: T[] = [];
    for (const current of this.elements) {
      if (current.getBorePosition() < maxExclusivePosition) {
        head.push(current);
      } else {
        break;
      }
    }
    return new SortedPositionList<T>(head);
  }

  sort(): void {
    this.elements.sort((first, second) => {
      const a = first.getBorePosition();
      const b = second.getBorePosition();
      return a < b ? -1 : a > b ? 1 : 0;
    });
  }

  [Symbol.iterator](): Iterator<T> {
    return this.elements[Symbol.iterator]();
  }
}
