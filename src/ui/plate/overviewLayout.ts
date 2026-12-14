// Geometry of the "overview" plate, computed from the dimension model.
// The whole whistle is drawn upright, mouthpiece at the top, same scale on both axes.
// SPDX-License-Identifier: GPL-3.0-or-later

import { modelledLength, plugPosition, type Dim, type WhistleDimensions } from '../../engine/design/whistle.ts';

const WIDTH = 380;
const AXIS = 210;
const SCALE = 0.85; // units per mm
const STUB = 34; // broken stub standing for the beak, which the model does not hold
const TOP_ROOM = 30;
const BOTTOM = 110;
const COLUMN = 22;

export interface VerticalDimension {
  /** Column of the dimension line. */
  x: number;
  y1: number;
  y2: number;
  dim: Dim;
}

export interface OverviewLayout {
  width: number;
  height: number;
  axis: number;
  bladeY: number;
  plugY: number;
  windwayTopY: number;
  stubTopY: number;
  footY: number;
  outerRadius: number;
  innerRadius: number;
  window: { x: number; y: number; width: number; height: number };
  holes: { number: number; y: number; radius: number }[];
  /** Blade to foot, then plug to foot (calculated), on the left of the tube. */
  lengths: VerticalDimension[];
  /** Windway length (above the plug face) and window length, on the right. */
  mouth: { windway: VerticalDimension; window: VerticalDimension };
  plug: Dim;
  total: Dim;
}

export function layoutOverview(w: WhistleDimensions): OverviewLayout {
  const plug = plugPosition(w);
  const total = modelledLength(w);
  const outerRadius = (w.outerDiameter.value / 2) * SCALE;
  const windwayTopY0 = TOP_ROOM + STUB;
  const bladeY = windwayTopY0 + (w.windwayLength.value - plug.value) * SCALE;
  const y = (mm: number): number => bladeY + mm * SCALE;
  const plugY = y(plug.value);
  const footY = y(w.length.value);
  const left = AXIS - outerRadius;
  const right = AXIS + outerRadius;
  const colRight = right + 14;

  return {
    width: WIDTH,
    height: footY + BOTTOM,
    axis: AXIS,
    bladeY,
    plugY,
    windwayTopY: plugY - w.windwayLength.value * SCALE,
    stubTopY: TOP_ROOM,
    footY,
    outerRadius,
    innerRadius: (w.innerDiameter.value / 2) * SCALE,
    window: {
      x: AXIS - (w.windowWidth.value / 2) * SCALE,
      y: y(-w.windowLength.value),
      width: w.windowWidth.value * SCALE,
      height: w.windowLength.value * SCALE,
    },
    holes: w.holes.map((h, i) => ({
      number: i + 1,
      y: y(h.position.value),
      radius: (h.diameter.value / 2) * SCALE,
    })),
    lengths: [
      { x: left - 18, y1: bladeY, y2: footY, dim: w.length },
      { x: left - 18 - COLUMN, y1: plugY, y2: footY, dim: total },
    ],
    mouth: {
      windway: { x: colRight, y1: plugY - w.windwayLength.value * SCALE, y2: plugY, dim: w.windwayLength },
      window: { x: colRight, y1: y(-w.windowLength.value), y2: bladeY, dim: w.windowLength },
    },
    plug,
    total,
  };
}
