import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cents } from '../../src/engine/note/cents.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';

const files = readdirSync(new URL('../../fixtures/java/tuning/', import.meta.url)).filter((f) =>
  f.endsWith('.json'),
);

describe('cents', () => {
  it.each(files)('matches Java on %s', (file) => {
    const { fingerings, results, airComparison } = loadFixture(`tuning/${file}`);
    let count = 0;
    const check = (f1: number | null, f2: number | null, expected: number | null, label: string) => {
      if (f1 == null || f2 == null || expected == null) return;
      expectClose(cents(f1, f2), expected, label);
      count++;
    };

    for (const [air, result] of Object.entries<any>(results)) {
      const tunings = { ...result.linearV, simple: result.simple };
      for (const [tuner, tuning] of Object.entries<any>(tunings)) {
        for (const row of tuning.fingerings) {
          const target = fingerings[row.index].frequency;
          check(target, row.frequency, row.cents, `${air} ${tuner} ${row.index}`);
        }
      }
    }
    for (const row of airComparison.fingerings) {
      check(row.blownFrequency, row.ambientFrequency, row.centsAmbientMinusBlown, `air ${row.index}`);
    }
    expect(count).toBeGreaterThan(0);
  });
});
