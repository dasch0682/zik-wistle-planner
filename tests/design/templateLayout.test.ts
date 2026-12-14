import { describe, expect, it } from 'vitest';
import { gonzatoLowD } from '../../src/engine/design/whistle.ts';
import { AREA_HEIGHT, AREA_TOP, layoutTemplate, PAGE_HEIGHT, PAGE_WIDTH, RULER } from '../../src/ui/plate/templateLayout.ts';

describe('layoutTemplate', () => {
  const whistle = gonzatoLowD();
  const l = layoutTemplate(whistle);

  it('uses real millimetres: 1 mm of tube is 1 unit, on every page', () => {
    for (const p of l.pages) {
      const t10 = p.ticks.filter((t) => t.size === 'ten');
      expect(t10[1]!.y - t10[0]!.y).toBeCloseTo(10);
      expect(p.bottom - p.top).toBeLessThanOrEqual(AREA_HEIGHT + 1e-9);
    }
  });

  it('covers the whole tube, blade to foot, with overlapping pages', () => {
    expect(l.pages[0]!.from).toBeLessThan(-whistle.windowLength.value);
    expect(l.pages.at(-1)!.to).toBeGreaterThan(whistle.length.value);
    l.pages.slice(1).forEach((p, i) => expect(l.pages[i]!.to - p.from).toBeCloseTo(l.overlap));
    expect(l.pages.filter((p) => p.bladeY !== null)).toHaveLength(1);
    expect(l.pages.filter((p) => p.footY !== null)).toHaveLength(1);
  });

  it('puts every hole whole on at least one page, at its true radius and position', () => {
    whistle.holes.forEach((h, k) => {
      const whole = l.pages.filter((p) => {
        const hole = p.holes.find((x) => x.number === k + 1);
        return hole && hole.y - hole.radius >= p.top && hole.y + hole.radius <= p.bottom;
      });
      expect(whole.length).toBeGreaterThan(0);
      const p = whole[0]!;
      const hole = p.holes.find((x) => x.number === k + 1)!;
      expect(hole.radius).toBe(h.diameter.value / 2);
      expect(hole.y - p.offset).toBeCloseTo(h.position.value);
      expect(hole.position).toBe(h.position);
      expect(l.pages.filter((q) => q.holes.some((x) => x.number === k + 1 && x.centreHere))).not.toHaveLength(0);
    });
  });

  it('gives matching join marks, measured from the blade, on both neighbours', () => {
    for (let i = 0; i + 1 < l.pages.length; i++) {
      const a = l.pages[i]!.joins.filter((j) => j.direction === 'next').map((j) => j.mm);
      const b = l.pages[i + 1]!.joins.filter((j) => j.direction === 'previous').map((j) => j.mm);
      expect(a).toEqual(b);
    }
  });

  it('draws one mark per join, in the middle of the overlap, on both neighbours', () => {
    expect(l.pages.flatMap((p) => p.joins)).toHaveLength(2 * (l.pages.length - 1));
    l.pages.slice(1).forEach((p, i) => {
      const join = p.joins.find((j) => j.direction === 'previous')!;
      expect(join.mm).toBe(p.from + Math.floor(l.overlap / 2));
      expect(join.mm).toBeLessThan(l.pages[i]!.to);
      expect(join.y - p.offset).toBeCloseTo(join.mm);
    });
  });

  it('numbers every page against the same page count', () => {
    l.pages.forEach((p, i) => expect([p.number, p.count]).toEqual([i + 1, l.pages.length]));
  });

  it('makes the band the outer perimeter, computed from the outer diameter', () => {
    expect(l.strip.width).toBeCloseTo(Math.PI * whistle.outerDiameter.value);
    expect(l.perimeter.origin).toBe('calcul');
    expect(l.outerDiameter.origin).toBe('hypothese');
    expect(l.fits).toBe(true);
  });

  it('keeps the 100 mm ruler inside the page', () => {
    expect(RULER.x + 100).toBeLessThanOrEqual(PAGE_WIDTH - 10);
    expect(AREA_TOP + AREA_HEIGHT).toBeLessThan(RULER.y);
    expect(RULER.y).toBeLessThan(PAGE_HEIGHT - 10);
  });

  it('adds pages for the longer DO tube', () => {
    const long = gonzatoLowD();
    long.length = { value: 614, origin: 'saisie' };
    expect(layoutTemplate(long).pages.length).toBeGreaterThanOrEqual(l.pages.length);
    expect(layoutTemplate(long).pages.at(-1)!.to).toBeGreaterThan(614);
  });
});
