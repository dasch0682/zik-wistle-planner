import { describe, expect, it } from 'vitest';
import { gonzatoLowD, plugPosition } from '../../src/engine/design/whistle.ts';
import { layoutMouth } from '../../src/ui/plate/mouthLayout.ts';
import { layoutWindow } from '../../src/ui/plate/windowLayout.ts';

describe('layoutMouth', () => {
  const w = gonzatoLowD();
  const l = layoutMouth(w);

  it('puts the origin at the blade and keeps the order upstream to downstream', () => {
    expect(l.bladeX).toBeCloseTo(l.x(0));
    expect(l.windwayX1).toBeLessThan(l.plugX);
    expect(l.plugX).toBeLessThanOrEqual(l.windowX1);
    expect(l.windowX1).toBeLessThan(l.bladeX);
    expect(l.bladeX).toBeLessThan(l.endX);
  });

  it('uses one scale for lengths and diameters', () => {
    expect(l.bladeX - l.windowX1).toBeCloseTo(w.windowLength.value * l.scale);
    expect(l.plugX - l.windwayX1).toBeCloseTo(w.windwayLength.value * l.scale);
    expect(l.plugX).toBeCloseTo(l.x(plugPosition(w).value));
    expect(l.outerBottomY - l.outerTopY).toBeCloseTo(w.outerDiameter.value * l.scale);
    expect(l.innerBottomY - l.innerTopY).toBeCloseTo(w.innerDiameter.value * l.scale);
    expect(l.windway.height).toBeCloseTo(w.windwayHeight.value * l.scale);
  });

  it('carries the model dimensions and their origins', () => {
    expect(l.windowLength.dim).toBe(w.windowLength);
    expect(l.windwayLength.dim).toBe(w.windwayLength);
    expect(l.recess.dim).toBe(w.plugRecess);
    expect(l.windwayHeight.dim).toBe(w.windwayHeight);
  });

  it('stays inside the drawing', () => {
    expect(l.windwayX1).toBeGreaterThan(0);
    expect(l.diameters.outer.x).toBeLessThan(l.width);
    expect(l.windowLength.y).toBeGreaterThan(0);
  });
});

describe('layoutWindow', () => {
  const w = gonzatoLowD();
  const l = layoutWindow(w);

  it('scales the window and the tube alike', () => {
    expect(l.top.window.width).toBeCloseTo(w.windowLength.value * l.scale);
    expect(l.top.window.height).toBeCloseTo(w.windowWidth.value * l.scale);
    expect(l.top.outer.height).toBeCloseTo(w.outerDiameter.value * l.scale);
    expect(l.section.innerRadius * 2).toBeCloseTo(w.innerDiameter.value * l.scale);
    expect(l.section.windway.height).toBeCloseTo(w.windwayHeight.value * l.scale);
  });

  it('puts the window between the plug face and the blade', () => {
    expect(l.top.plugX).toBeLessThanOrEqual(l.top.window.x);
    expect(l.top.window.x + l.top.window.width).toBeCloseTo(l.top.bladeX);
  });

  it('carries the model dimensions', () => {
    expect(l.top.length.dim).toBe(w.windowLength);
    expect(l.top.widthDim.dim).toBe(w.windowWidth);
    expect(l.section.windwayHeight.dim).toBe(w.windwayHeight);
  });

  it('stays inside the drawing', () => {
    expect(l.top.outer.x).toBeGreaterThanOrEqual(0);
    expect(l.top.widthDim.x).toBeLessThan(l.width);
    expect(l.section.cy + l.section.outerRadius).toBeLessThan(l.height);
  });
});
