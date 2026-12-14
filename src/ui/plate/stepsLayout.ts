// Geometry of the "cuts and drilling by step" plate: four small diagrams stacked in one drawing.
// Steps 1 and 4 show the whole tube, steps 2 and 3 are enlarged around the window. Every length
// comes from the dimension model; the scale of each diagram is computed. Only layout constants are fixed.
// Not modelled, so not drawn to a measure: length of the beak and of the plug, upstream end of the tube.
// SPDX-License-Identifier: GPL-3.0-or-later

import { plugPosition, type Dim, type WhistleDimensions } from '../../engine/design/whistle.ts';

const WIDTH = 380;
const MARGIN = 20;
const MARGIN_RIGHT = 50;
const HEAD = 26; // step title
const STUB = 12; // mm drawn upstream, whole-tube diagrams
const ZOOM_UPSTREAM = 6; // mm drawn upstream of the plug face, enlarged diagrams
const ZOOM_DOWNSTREAM = 14; // mm drawn downstream of the blade, enlarged diagrams
const ZOOM_MAX = 4.5; // units per mm
const ROW = 24; // between two hole dimension lines
const BEAK_STUB = 16; // length of the broken upstream end, in the plug-step enlargement

export interface HDim {
  x1: number;
  x2: number;
  y: number;
  dim: Dim;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TubeView {
  /** Top of this diagram. */
  y0: number;
  scale: number;
  x: (mm: number) => number;
  axisY: number;
  outerRadius: number;
  innerRadius: number;
  tube: Rect;
  bladeX: number;
  /** Where the title sits. */
  titleY: number;
}

export interface CutStep extends TubeView {
  /** Blade to foot, measured from the blade. */
  total: HDim;
  footX: number;
  beakNoteY: number;
}

export interface WindowStep extends TubeView {
  window: Rect;
  length: HDim;
  widthDim: { x: number; y1: number; y2: number; dim: Dim };
}

export interface PlugStep extends TubeView {
  window: Rect;
  plugX: number;
  /** Unmodelled plug body, drawn dashed upstream of the face. */
  plugBody: Rect;
  /** Plug face, measured from the blade (negative: upstream). */
  fromBlade: HDim;
  recess: Dim;
  textY: number;
}

export interface HoleMark {
  number: number;
  x: number;
  radius: number;
  position: HDim;
  diameter: Dim;
}

export interface HolesStep extends TubeView {
  holes: HoleMark[];
  window: Rect;
}

export interface StepsLayout {
  width: number;
  height: number;
  cut: CutStep;
  window: WindowStep;
  plug: PlugStep;
  holes: HolesStep;
  legendY: number;
}

function zoom(w: WhistleDimensions): { scale: number; x: (mm: number) => number; upstream: number } {
  const plug = plugPosition(w).value;
  const upstream = -plug + ZOOM_UPSTREAM;
  const scale = Math.min(ZOOM_MAX, (WIDTH - MARGIN - MARGIN_RIGHT) / (upstream + ZOOM_DOWNSTREAM));
  return { scale, upstream, x: (mm) => MARGIN + (mm + upstream) * scale };
}

function view(
  w: WhistleDimensions,
  y0: number,
  roomAbove: number,
  scale: number,
  x: (mm: number) => number,
  fromMm: number,
  toMm: number,
): TubeView {
  const outerRadius = (w.outerDiameter.value / 2) * scale;
  const axisY = y0 + HEAD + roomAbove + outerRadius;
  return {
    y0,
    scale,
    x,
    axisY,
    outerRadius,
    innerRadius: (w.innerDiameter.value / 2) * scale,
    tube: { x: x(fromMm), y: axisY - outerRadius, width: (toMm - fromMm) * scale, height: 2 * outerRadius },
    bladeX: x(0),
    titleY: y0 + 14,
  };
}

export function layoutSteps(w: WhistleDimensions): StepsLayout {
  const plug = plugPosition(w).value;
  const windowLength = w.windowLength.value;
  const windowWidth = w.windowWidth.value;

  // Step 1: cut the tube to length.
  const upstreamFull = Math.max(STUB, -plug + 4);
  const sF = (WIDTH - MARGIN - MARGIN_RIGHT) / (upstreamFull + w.length.value);
  const xF = (mm: number): number => MARGIN + (mm + upstreamFull) * sF;
  const v1 = view(w, 0, 18, sF, xF, -upstreamFull, w.length.value);
  const dim1Y = v1.axisY + v1.outerRadius + 28;
  const cut: CutStep = {
    ...v1,
    footX: xF(w.length.value),
    total: { x1: xF(0), x2: xF(w.length.value), y: dim1Y, dim: w.length },
    beakNoteY: dim1Y + 22,
  };
  const end1 = cut.beakNoteY + 14;

  // Step 2: cut the window.
  const z = zoom(w);
  const v2 = view(w, end1, 34, z.scale, z.x, -z.upstream, ZOOM_DOWNSTREAM);
  const win = (v: TubeView): Rect => ({
    x: z.x(-windowLength),
    y: v.axisY - (windowWidth / 2) * z.scale,
    width: windowLength * z.scale,
    height: windowWidth * z.scale,
  });
  const window2 = win(v2);
  const windowStep: WindowStep = {
    ...v2,
    window: window2,
    length: { x1: z.x(-windowLength), x2: z.x(0), y: v2.tube.y - 18, dim: w.windowLength },
    widthDim: {
      x: z.x(ZOOM_DOWNSTREAM) + 18,
      y1: window2.y,
      y2: window2.y + window2.height,
      dim: w.windowWidth,
    },
  };
  const end2 = v2.tube.y + v2.tube.height + 14;

  // Step 3: place the plug.
  const v3 = view(w, end2, 14, z.scale, z.x, -z.upstream, ZOOM_DOWNSTREAM);
  const dim3Y = v3.tube.y + v3.tube.height + 24;
  const plugStep: PlugStep = {
    ...v3,
    window: win(v3),
    plugX: z.x(plug),
    plugBody: {
      x: z.x(plug) - (BEAK_STUB / 2) * z.scale * 0.5,
      y: v3.axisY - v3.innerRadius,
      width: (BEAK_STUB / 2) * z.scale * 0.5,
      height: 2 * v3.innerRadius,
    },
    fromBlade: { x1: z.x(plug), x2: z.x(0), y: dim3Y, dim: plugPositionDim(w) },
    recess: w.plugRecess,
    textY: dim3Y + 38,
  };
  const end3 = plugStep.textY + 20;

  // Step 4: drill the holes, in tube order from the blade.
  const v4 = view(w, end3, 20, sF, xF, -upstreamFull, w.length.value);
  const baseY = v4.tube.y + v4.tube.height + 14;
  const holes: HoleMark[] = w.holes.map((h, i) => ({
    number: i + 1,
    x: xF(h.position.value),
    radius: Math.max(2.5, (h.diameter.value / 2) * sF),
    position: { x1: xF(0), x2: xF(h.position.value), y: baseY + (i + 1) * ROW, dim: h.position },
    diameter: h.diameter,
  }));
  const lastY = holes.length > 0 ? baseY + holes.length * ROW : baseY;
  const holesStep: HolesStep = {
    ...v4,
    holes,
    window: {
      x: xF(-windowLength),
      y: v4.axisY - (windowWidth / 2) * sF,
      width: windowLength * sF,
      height: windowWidth * sF,
    },
  };

  return {
    width: WIDTH,
    height: lastY + 36,
    cut,
    window: windowStep,
    plug: plugStep,
    holes: holesStep,
    legendY: lastY + 24,
  };
}

function plugPositionDim(w: WhistleDimensions): Dim {
  return plugPosition(w);
}
