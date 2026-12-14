import { describe, expect, it } from 'vitest';
import { gonzatoLowD, plugPosition } from '../../src/engine/design/whistle.ts';
import { layoutSteps } from '../../src/ui/plate/stepsLayout.ts';

describe('layoutSteps', () => {
  const w = gonzatoLowD();
  const l = layoutSteps(w);

  it('stacks the four steps in making order without overlap', () => {
    expect(l.cut.y0).toBe(0);
    expect(l.window.y0).toBeGreaterThan(l.cut.beakNoteY);
    expect(l.plug.y0).toBeGreaterThan(l.window.tube.y + l.window.tube.height);
    expect(l.holes.y0).toBeGreaterThan(l.plug.textY);
    expect(l.height).toBeGreaterThan(l.legendY);
  });

  it('measures everything from the blade, with one scale per diagram', () => {
    expect(l.cut.total.x2 - l.cut.total.x1).toBeCloseTo(w.length.value * l.cut.scale);
    expect(l.window.length.x2 - l.window.length.x1).toBeCloseTo(w.windowLength.value * l.window.scale);
    expect(l.window.widthDim.y2 - l.window.widthDim.y1).toBeCloseTo(w.windowWidth.value * l.window.scale);
    expect(l.plug.fromBlade.x2 - l.plug.fromBlade.x1).toBeCloseTo(-plugPosition(w).value * l.plug.scale);
    for (const [i, h] of l.holes.holes.entries()) {
      expect(h.position.x1).toBeCloseTo(l.holes.bladeX);
      expect(h.position.x2 - h.position.x1).toBeCloseTo(w.holes[i]!.position.value * l.holes.scale);
      expect(h.position.dim).toBe(w.holes[i]!.position);
      expect(h.diameter).toBe(w.holes[i]!.diameter);
    }
  });

  it('lists the holes in tube order, one dimension row each', () => {
    const xs = l.holes.holes.map((h) => h.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    const ys = l.holes.holes.map((h) => h.position.y);
    expect(new Set(ys).size).toBe(ys.length);
    expect(Math.min(...ys)).toBeGreaterThan(l.holes.tube.y + l.holes.tube.height);
  });

  it('keeps every drawn x inside the drawing', () => {
    const xs = [l.cut.total.x2, l.window.widthDim.x, l.plug.plugBody.x, ...l.holes.holes.map((h) => h.x)];
    for (const x of xs) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(l.width);
    }
  });
});
