// No Java fixture: behaviour read in SortedPositionList.java.

import { describe, expect, it } from 'vitest';
import { BorePoint } from '../../src/engine/geometry/BorePoint.ts';
import { SortedPositionList } from '../../src/engine/util/SortedPositionList.ts';

const diameters = (list: Iterable<BorePoint>) => [...list].map((p) => p.getBoreDiameter());

describe('SortedPositionList', () => {
  it('keeps the insertion order of equal positions', () => {
    const list = new SortedPositionList([new BorePoint(2, 1), new BorePoint(1, 2), new BorePoint(2, 3)]);
    list.add(new BorePoint(1, 4));
    list.add(new BorePoint(2, 5));
    expect(diameters(list)).toEqual([2, 4, 1, 3, 5]);
  });

  it('takes the strictly lower positions as head, in a copy', () => {
    const list = new SortedPositionList([new BorePoint(1, 1), new BorePoint(2, 2)]);
    const head = list.headList(2);
    expect(diameters(head)).toEqual([1]);
    head.remove(head.getLast());
    expect(list.size()).toBe(2);
  });
});
