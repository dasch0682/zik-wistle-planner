import { describe, expect, it } from 'vitest';
import { gonzatoLowD } from '../../src/engine/design/whistle.ts';
import { layoutBody } from '../../src/ui/plate/bodyLayout.ts';

describe('layoutBody', () => {
  const whistle = gonzatoLowD();
  const layout = layoutBody(whistle);

  it('puts one dimension column per hole and one for the length, shortest next to the tube', () => {
    expect(layout.fromBlade.map((d) => d.dim.value)).toEqual([
      ...whistle.holes.map((h) => h.position.value),
      whistle.length.value,
    ]);
    layout.fromBlade.slice(1).forEach((d, i) => expect(layout.fromBlade[i]!.x - d.x).toBeGreaterThanOrEqual(20));
    expect(layout.fromBlade.at(-1)!.x).toBeGreaterThan(20);
  });

  it('keeps the hole labels apart even when holes are close', () => {
    const close = gonzatoLowD();
    close.holes[1]!.position.value = close.holes[0]!.position.value + 1;
    const ys = layoutBody(close).holes.map((h) => h.labelY);
    ys.slice(1).forEach((y, i) => expect(y - ys[i]!).toBeGreaterThanOrEqual(30));
  });
});
