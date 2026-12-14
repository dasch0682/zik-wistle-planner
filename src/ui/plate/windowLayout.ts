// Geometry of the "window and windway" plate: window seen from above, windway in cross-section.
// The windway width is not in the model: it is not drawn to a measure.
// SPDX-License-Identifier: GPL-3.0-or-later

import { plugPosition, type Dim, type WhistleDimensions } from '../../engine/design/whistle.ts';

const WIDTH = 380;
const MARGIN = 20;
const UPSTREAM_EXTRA = 6; // mm drawn upstream of the plug face
const DOWNSTREAM = 14; // mm drawn downstream of the blade
const MARGIN_RIGHT = 96;
const TOP = 80;
const GAP = 110;

export interface WindowLayout {
  width: number;
  height: number;
  scale: number;
  x: (mm: number) => number;
  /** Top view. */
  top: {
    axisY: number;
    outer: { x: number; y: number; width: number; height: number };
    window: { x: number; y: number; width: number; height: number };
    plugX: number;
    bladeX: number;
    length: { x1: number; x2: number; y: number; dim: Dim };
    widthDim: { x: number; y1: number; y2: number; dim: Dim };
  };
  /** Cross-section through the windway. */
  section: {
    cx: number;
    cy: number;
    outerRadius: number;
    innerRadius: number;
    /** Height from the model; the horizontal extent is schematic only (width not modelled). */
    windway: { y: number; height: number; x1: number; x2: number };
    windwayHeight: { x: number; y1: number; y2: number; dim: Dim };
    inner: { y: number; x1: number; x2: number; dim: Dim };
    outer: { y: number; x1: number; x2: number; dim: Dim };
  };
}

export function layoutWindow(w: WhistleDimensions): WindowLayout {
  const plug = plugPosition(w).value;
  const upstream = -plug + UPSTREAM_EXTRA;
  const scale = (WIDTH - MARGIN - MARGIN_RIGHT) / (upstream + DOWNSTREAM);
  const x = (mm: number): number => MARGIN + (mm + upstream) * scale;
  const outerR = (w.outerDiameter.value / 2) * scale;
  const axisY = TOP + outerR;
  const winW = w.windowWidth.value * scale;
  const topBottom = axisY + outerR;

  const cy = topBottom + GAP + outerR;
  const innerR = (w.innerDiameter.value / 2) * scale;
  const windwayH = w.windwayHeight.value * scale;
  const cx = WIDTH / 2;

  return {
    width: WIDTH,
    height: cy + outerR + 92,
    scale,
    x,
    top: {
      axisY,
      outer: { x: x(-upstream), y: axisY - outerR, width: (upstream + DOWNSTREAM) * scale, height: 2 * outerR },
      window: { x: x(-w.windowLength.value), y: axisY - winW / 2, width: w.windowLength.value * scale, height: winW },
      plugX: x(plug),
      bladeX: x(0),
      length: { x1: x(-w.windowLength.value), x2: x(0), y: axisY - outerR - 26, dim: w.windowLength },
      widthDim: { x: x(DOWNSTREAM) + 18, y1: axisY - winW / 2, y2: axisY + winW / 2, dim: w.windowWidth },
    },
    section: {
      cx,
      cy,
      outerRadius: outerR,
      innerRadius: innerR,
      windway: { y: cy - innerR, height: windwayH, x1: cx - innerR * 0.55, x2: cx + innerR * 0.55 },
      windwayHeight: { x: cx + innerR * 0.55 + 18, y1: cy - innerR, y2: cy - innerR + windwayH, dim: w.windwayHeight },
      inner: { y: cy + outerR + 24, x1: cx - innerR, x2: cx + innerR, dim: w.innerDiameter },
      outer: { y: cy + outerR + 48, x1: cx - outerR, x2: cx + outerR, dim: w.outerDiameter },
    },
  };
}
