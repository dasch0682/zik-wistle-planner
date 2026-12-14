// Geometry of the "mouth" plate: longitudinal section of the beak, computed from the dimension model.
// Axis horizontal, upstream (plug side) on the left, origin 0 at the blade, same scale on both axes.
// The vertical position of the windway in the bore is not in the model: it is drawn against the top wall.
// SPDX-License-Identifier: GPL-3.0-or-later

import { plugPosition, type Dim, type WhistleDimensions } from '../../engine/design/whistle.ts';

const WIDTH = 380;
const MARGIN_LEFT = 14;
const MARGIN_RIGHT = 96; // room for the diameter dimensions
const DOWNSTREAM = 20; // mm drawn downstream of the blade
const TOP = 70;
const BOTTOM = 110;

export interface HorizontalDimension {
  x1: number;
  x2: number;
  y: number;
  dim: Dim;
}

export interface MouthLayout {
  width: number;
  height: number;
  scale: number;
  axisY: number;
  /** Abscissa of a position in mm from the blade. */
  x: (mm: number) => number;
  bladeX: number;
  windowX1: number;
  plugX: number;
  windwayX1: number;
  endX: number;
  outerTopY: number;
  outerBottomY: number;
  innerTopY: number;
  innerBottomY: number;
  /** Windway slot, against the top of the bore. */
  windway: { x: number; y: number; width: number; height: number };
  windowLength: HorizontalDimension;
  recess: HorizontalDimension;
  windwayLength: HorizontalDimension;
  windwayHeight: { x: number; y1: number; y2: number; dim: Dim };
  diameters: { inner: { x: number; y1: number; y2: number; dim: Dim }; outer: { x: number; y1: number; y2: number; dim: Dim } };
}

export function layoutMouth(w: WhistleDimensions): MouthLayout {
  const plug = plugPosition(w).value;
  const upstream = -(plug - w.windwayLength.value); // mm from the windway's upstream end to the blade
  const scale = (WIDTH - MARGIN_LEFT - MARGIN_RIGHT) / (upstream + DOWNSTREAM);
  const x = (mm: number): number => MARGIN_LEFT + (mm + upstream) * scale;
  const outerR = (w.outerDiameter.value / 2) * scale;
  const innerR = (w.innerDiameter.value / 2) * scale;
  const axisY = TOP + outerR;
  const innerTopY = axisY - innerR;
  const outerTopY = axisY - outerR;
  const bottomY = axisY + outerR;
  const windwayH = w.windwayHeight.value * scale;
  const rowBelow = bottomY + 26;
  const diaX = x(DOWNSTREAM) + 22;

  return {
    width: WIDTH,
    height: bottomY + BOTTOM,
    scale,
    axisY,
    x,
    bladeX: x(0),
    windowX1: x(-w.windowLength.value),
    plugX: x(plug),
    windwayX1: x(plug - w.windwayLength.value),
    endX: x(DOWNSTREAM),
    outerTopY,
    outerBottomY: bottomY,
    innerTopY,
    innerBottomY: axisY + innerR,
    windway: { x: x(plug - w.windwayLength.value), y: innerTopY, width: w.windwayLength.value * scale, height: windwayH },
    windowLength: { x1: x(-w.windowLength.value), x2: x(0), y: outerTopY - 26, dim: w.windowLength },
    recess: { x1: x(plug), x2: x(-w.windowLength.value), y: rowBelow, dim: w.plugRecess },
    windwayLength: { x1: x(plug - w.windwayLength.value), x2: x(plug), y: rowBelow + 24, dim: w.windwayLength },
    windwayHeight: {
      x: x(plug - w.windwayLength.value) + 24,
      y1: innerTopY,
      y2: innerTopY + windwayH,
      dim: w.windwayHeight,
    },
    diameters: {
      inner: { x: diaX, y1: innerTopY, y2: axisY + innerR, dim: w.innerDiameter },
      outer: { x: diaX + 24, y1: outerTopY, y2: bottomY, dim: w.outerDiameter },
    },
  };
}
