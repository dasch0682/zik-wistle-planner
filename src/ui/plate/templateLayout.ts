// Geometry of the 1:1 template, computed from the dimension model.
// Units are real millimetres: one SVG unit is one mm on paper (A4 portrait pages).
// The tube is cut into pages that overlap; every page repeats the join marks.
// SPDX-License-Identifier: GPL-3.0-or-later

import type { Dim, WhistleDimensions } from '../../engine/design/whistle.ts';

export const PAGE_WIDTH = 210;
export const PAGE_HEIGHT = 297;
export const RULER_LENGTH = 100;
/** Left edge of the wrapped band, and room for the graduation numbers on its left. */
export const STRIP_X = 30;
export const AREA_TOP = 38;
export const AREA_HEIGHT = 225;
export const RULER = { x: 55, y: 282 };
const MARGIN_UPSTREAM = 6; // paper above the window
const MARGIN_DOWNSTREAM = 6; // paper below the foot
const MIN_OVERLAP = 10;

export type TickSize = 'mm' | 'five' | 'ten';

export interface Tick {
  mm: number;
  y: number;
  size: TickSize;
  label: boolean;
}

export interface JoinMark {
  /** Distance from the blade, in mm (computed). */
  mm: number;
  y: number;
  /** The page it joins to. */
  page: number;
  /** "next": the other page continues below; "previous": it comes from above. */
  direction: 'next' | 'previous';
  /** On the top edge of the area, or on the bottom edge. */
  edge: 'top' | 'bottom';
}

export interface TemplateHole {
  number: number;
  y: number;
  radius: number;
  position: Dim;
  diameter: Dim;
  /** The centre is on this page (the label is drawn only there). */
  centreHere: boolean;
}

export interface TemplatePage {
  number: number;
  count: number;
  /** Range of the tube shown on the page, mm from the blade. */
  from: number;
  to: number;
  /** y(mm) = offset + mm. */
  offset: number;
  top: number;
  bottom: number;
  ticks: Tick[];
  holes: TemplateHole[];
  window: { y: number; height: number } | null;
  bladeY: number | null;
  footY: number | null;
  joins: JoinMark[];
  /** Zones shared with the neighbouring pages, as y ranges. */
  overlapTop: { y: number; height: number } | null;
  overlapBottom: { y: number; height: number } | null;
}

export interface TemplateLayout {
  pages: TemplatePage[];
  overlap: number;
  strip: { x: number; width: number; axisX: number };
  /** The band is the outer perimeter: pi x outer diameter. */
  perimeter: Dim;
  outerDiameter: Dim;
  /** The band fits between the left numbers and the right margin. */
  fits: boolean;
  foot: Dim;
  window: { length: Dim; width: Dim };
}

export function layoutTemplate(w: WhistleDimensions): TemplateLayout {
  const maxHole = Math.max(0, ...w.holes.map((h) => h.diameter.value));
  // A hole must lie whole on at least one page: the overlap exceeds the largest diameter.
  const overlap = Math.max(MIN_OVERLAP, Math.ceil(maxHole) + 4);
  const start = Math.floor(-w.windowLength.value) - MARGIN_UPSTREAM;
  const end = Math.ceil(w.length.value) + MARGIN_DOWNSTREAM;
  const step = AREA_HEIGHT - overlap;
  const count = Math.max(1, Math.ceil((end - start - AREA_HEIGHT) / step) + 1);

  const perimeterValue = Math.PI * w.outerDiameter.value;
  const perimeter: Dim = { value: perimeterValue, origin: 'calcul' };
  const strip = { x: STRIP_X, width: perimeterValue, axisX: STRIP_X + perimeterValue / 2 };

  const pages: TemplatePage[] = [];
  for (let i = 0; i < count; i++) {
    const from = start + i * step;
    const to = Math.min(from + AREA_HEIGHT, end);
    const offset = AREA_TOP - from;
    const y = (mm: number): number => offset + mm;
    const hasPrev = i > 0;
    const hasNext = i < count - 1;

    const ticks: Tick[] = [];
    for (let mm = Math.ceil(from); mm <= Math.floor(to); mm++) {
      const size: TickSize = mm % 10 === 0 ? 'ten' : mm % 5 === 0 ? 'five' : 'mm';
      ticks.push({ mm, y: y(mm), size, label: size === 'ten' });
    }

    const joins: JoinMark[] = [];
    if (hasPrev) {
      // Previous page ends at from + overlap in this page's frame.
      joins.push({ mm: from, y: y(from), page: i, direction: 'previous', edge: 'top' });
      joins.push({ mm: from + overlap, y: y(from + overlap), page: i, direction: 'previous', edge: 'bottom' });
    }
    if (hasNext) {
      const nextFrom = from + step;
      joins.push({ mm: nextFrom, y: y(nextFrom), page: i + 2, direction: 'next', edge: 'top' });
      joins.push({ mm: to, y: y(to), page: i + 2, direction: 'next', edge: 'bottom' });
    }

    pages.push({
      number: i + 1,
      count,
      from,
      to,
      offset,
      top: AREA_TOP,
      bottom: y(to),
      ticks,
      holes: w.holes
        .map((h, k) => ({
          number: k + 1,
          y: y(h.position.value),
          radius: h.diameter.value / 2,
          position: h.position,
          diameter: h.diameter,
          centreHere: h.position.value >= from && h.position.value <= to,
        }))
        .filter((h, k) => {
          const r = w.holes[k]!.diameter.value / 2;
          const p = w.holes[k]!.position.value;
          return p + r >= from && p - r <= to;
        }),
      window:
        -w.windowLength.value <= to && 0 >= from
          ? { y: y(-w.windowLength.value), height: w.windowLength.value }
          : null,
      bladeY: from <= 0 && 0 <= to ? y(0) : null,
      footY: from <= w.length.value && w.length.value <= to ? y(w.length.value) : null,
      joins,
      overlapTop: hasPrev ? { y: y(from), height: overlap } : null,
      overlapBottom: hasNext ? { y: y(from + step), height: overlap } : null,
    });
  }

  return {
    pages,
    overlap,
    strip,
    perimeter,
    outerDiameter: w.outerDiameter,
    fits: STRIP_X + perimeterValue <= PAGE_WIDTH - 60,
    foot: w.length,
    window: { length: w.windowLength, width: w.windowWidth },
  };
}
