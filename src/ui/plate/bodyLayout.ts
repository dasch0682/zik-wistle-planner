// Geometry of the "body and holes" plate, computed from the dimension model.
// The tube is drawn upright, blade at the origin, same scale on both axes.
// SPDX-License-Identifier: GPL-3.0-or-later

import { modelledLength, type Dim, type WhistleDimensions } from '../../engine/design/whistle.ts';

/** Drawing units. The plate is shown about one unit per CSS pixel on a phone. */
const WIDTH = 380;
const COLUMN = 21; // between two dimension lines
const TUBE_AXIS = 232;
const SCALE = 1.6; // units per mm
const TOP = 74; // room above the plug face
const BOTTOM = 92; // room under the foot
const LABEL_GAP = 30; // between two hole labels

export interface OriginDimension {
  /** Column of the dimension line. */
  x: number;
  /** End of the line; it starts at the blade. */
  y: number;
  dim: Dim;
}

export interface HoleShape {
  number: number;
  y: number;
  radius: number;
  labelY: number;
  diameter: Dim;
}

export interface BodyLayout {
  width: number;
  height: number;
  axis: number;
  bladeY: number;
  plugY: number;
  footY: number;
  outerRadius: number;
  innerRadius: number;
  window: { x: number; y: number; width: number; height: number };
  holes: HoleShape[];
  /** Hole positions then blade-to-foot length, all measured from the blade. */
  fromBlade: OriginDimension[];
  total: Dim;
}

export function layoutBody(w: WhistleDimensions): BodyLayout {
  const total = modelledLength(w);
  const windowLength = w.windowLength.value;
  const plug = -(windowLength + w.plugRecess.value);
  const bladeY = TOP - plug * SCALE;
  const y = (mm: number): number => bladeY + mm * SCALE;
  const outerRadius = (w.outerDiameter.value / 2) * SCALE;

  // Shortest dimension next to the tube: no extension line crosses a longer one.
  const ends = [...w.holes.map((h) => h.position), w.length].sort((a, b) => a.value - b.value);
  const firstColumn = TUBE_AXIS - Math.max(outerRadius, 16) - 18;
  const fromBlade = ends.map((dim, i) => ({ x: firstColumn - i * COLUMN, y: y(dim.value), dim }));

  let previous = -Infinity;
  const holes = w.holes.map((hole, i) => {
    const center = y(hole.position.value);
    const labelY = Math.max(center, previous + LABEL_GAP);
    previous = labelY;
    return {
      number: i + 1,
      y: center,
      radius: (hole.diameter.value / 2) * SCALE,
      labelY,
      diameter: hole.diameter,
    };
  });

  return {
    width: WIDTH,
    height: Math.max(y(w.length.value), previous) + BOTTOM,
    axis: TUBE_AXIS,
    bladeY,
    plugY: y(plug),
    footY: y(w.length.value),
    outerRadius,
    innerRadius: (w.innerDiameter.value / 2) * SCALE,
    window: {
      x: TUBE_AXIS - (w.windowWidth.value / 2) * SCALE,
      y: y(-windowLength),
      width: w.windowWidth.value * SCALE,
      height: windowLength * SCALE,
    },
    holes,
    fromBlade,
    total,
  };
}
