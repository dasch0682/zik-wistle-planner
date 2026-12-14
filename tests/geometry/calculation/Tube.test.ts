// Tube static functions against fixtures/java/bricks/tube.json (blown air set).
import { describe, expect, it } from 'vitest';
import type { Complex } from '../../../src/engine/math/Complex.ts';
import type { TransferMatrix } from '../../../src/engine/math/TransferMatrix.ts';
import { Tube } from '../../../src/engine/geometry/calculation/Tube.ts';
import { PhysicalParameters } from '../../../src/engine/util/PhysicalParameters.ts';
import { expectClose, loadFixture, relativeError } from '../../support/fixtures.ts';

type Json = { re: number; im: number };

const data = loadFixture('bricks/tube.json');
const air = data.header.air[0];
const params = new PhysicalParameters(air.temperature, 'C', air.pressure, air.relativeHumidity, air.xCO2);

let maxError = 0;

function close(actual: number, expected: number, label: string): void {
  maxError = Math.max(maxError, relativeError(actual, expected));
  expectClose(actual, expected, label);
}

function expectComplex(actual: Complex, expected: Json, label: string): void {
  close(actual.getReal(), expected.re, `${label}.re`);
  close(actual.getImaginary(), expected.im, `${label}.im`);
}

function expectMatrix(tm: TransferMatrix, expected: Json[][], label: string): void {
  expectComplex(tm.mPP, expected[0]![0]!, `${label} PP`);
  expectComplex(tm.mPU, expected[0]![1]!, `${label} PU`);
  expectComplex(tm.mUP, expected[1]![0]!, `${label} UP`);
  expectComplex(tm.mUU, expected[1]![1]!, `${label} UU`);
}

describe('Tube, blown air', () => {
  it('uses the blown air set', () => {
    expect(air.id).toBe('blown');
  });

  it('calcZload, calcR and calcZflanged', () => {
    expect(data.loads.length).toBeGreaterThan(0);
    for (const load of data.loads) {
      const label = `f=${load.f}, r=${load.radius}`;
      expectComplex(Tube.calcZload(load.f, load.radius, params), load.calcZload, `${label} calcZload`);
      close(Tube.calcR(load.f, load.radius, params), load.calcR, `${label} calcR`);
      expectComplex(Tube.calcZflanged(load.f, load.radius, params), load.calcZflanged, `${label} calcZflanged`);
    }
  });

  it('calcConeMatrix and calcCylinderMatrix', () => {
    let cones = 0;
    let cylinders = 0;
    for (const m of data.matrices) {
      close(params.calcWaveNumber(m.f), m.waveNumber, `waveNumber at ${m.f} Hz`);
      if (m.calcConeMatrix) {
        cones++;
        const label = `cone f=${m.f}, L=${m.length}, rS=${m.sourceRadius}, rL=${m.loadRadius}`;
        expectMatrix(
          Tube.calcConeMatrix(m.waveNumber, m.length, m.sourceRadius, m.loadRadius, params),
          m.calcConeMatrix,
          label,
        );
      }
      if (m.calcCylinderMatrix) {
        cylinders++;
        const label = `cylinder f=${m.f}, L=${m.length}, r=${m.radius}`;
        expectMatrix(Tube.calcCylinderMatrix(m.waveNumber, m.length, m.radius, params), m.calcCylinderMatrix, label);
      }
    }
    expect(cones + cylinders).toBe(data.matrices.length);
    expect(cones).toBeGreaterThan(0);
    expect(cylinders).toBeGreaterThan(0);
  });

  it('reports the maximum relative error', () => {
    console.log(`Tube: maximum relative error against Java ${maxError}`);
    expect(maxError).toBeLessThanOrEqual(1e-12);
  });
});
