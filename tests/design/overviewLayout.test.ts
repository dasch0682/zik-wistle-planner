import { describe, expect, it } from 'vitest';
import { gonzatoLowD } from '../../src/engine/design/whistle.ts';
import { layoutOverview } from '../../src/ui/plate/overviewLayout.ts';

describe('layoutOverview', () => {
  const whistle = gonzatoLowD();
  const l = layoutOverview(whistle);

  it('keeps the model order from top to bottom, upstream first', () => {
    expect(l.stubTopY).toBeLessThan(l.windwayTopY);
    expect(l.windwayTopY).toBeLessThan(l.plugY);
    expect(l.plugY).toBeLessThanOrEqual(l.window.y);
    expect(l.window.y + l.window.height).toBeCloseTo(l.bladeY);
    expect(l.bladeY).toBeLessThan(l.holes[0]!.y);
    expect(l.holes.at(-1)!.y).toBeLessThan(l.footY);
  });

  it('uses one scale for lengths and diameters', () => {
    const scale = (l.footY - l.bladeY) / whistle.length.value;
    expect(l.outerRadius).toBeCloseTo((whistle.outerDiameter.value / 2) * scale);
    expect(l.window.width).toBeCloseTo(whistle.windowWidth.value * scale);
    expect(l.holes[1]!.y - l.holes[0]!.y).toBeCloseTo((whistle.holes[1]!.position.value - whistle.holes[0]!.position.value) * scale);
  });

  it('carries the model dimensions and their origins', () => {
    expect(l.lengths[0]!.dim).toBe(whistle.length);
    expect(l.lengths[1]!.dim.origin).toBe('calcul');
    expect(l.mouth.window.dim).toBe(whistle.windowLength);
    expect(l.mouth.windway.dim).toBe(whistle.windwayLength);
  });

  it('fits the drawing', () => {
    expect(l.lengths.every((d) => d.x > 0)).toBe(true);
    expect(l.height).toBeGreaterThan(l.footY);
  });
});
