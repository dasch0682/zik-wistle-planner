// Tests for the port of com/wwidesigner/util/PhysicalParameters.java (WIDesigner, commit 786ca5b).
// Written 2026-12-13 for zik-wistle-planner.
// License: GPL-3.0-or-later.

import { describe, it } from 'vitest';
import { PhysicalParameters } from '../../src/engine/util/PhysicalParameters.ts';
import { expectClose, loadFixture } from '../support/fixtures.ts';

const { sets } = loadFixture('physical-parameters.json');

const getters = {
  temperature: (p: PhysicalParameters) => p.getTemperature(),
  pressure: (p: PhysicalParameters) => p.getPressure(),
  xCO2: (p: PhysicalParameters) => p.get_xCO2(),
  xv: (p: PhysicalParameters) => p.get_xv(),
  speedOfSound: (p: PhysicalParameters) => p.getSpeedOfSound(),
  rho: (p: PhysicalParameters) => p.getRho(),
  eta: (p: PhysicalParameters) => p.getEta(),
  specificHeat: (p: PhysicalParameters) => p.getSpecificHeat(),
  gamma: (p: PhysicalParameters) => p.getGamma(),
  kappa: (p: PhysicalParameters) => p.getKappa(),
  alphaConstant: (p: PhysicalParameters) => p.getAlphaConstant(),
};

describe.each(sets as any[])('PhysicalParameters, $air.id air', (set) => {
  const { temperature, pressure, relativeHumidity, xCO2 } = set.air;
  const params = new PhysicalParameters(temperature, 'C', pressure, relativeHumidity, xCO2);

  it('getters match Java', () => {
    for (const [name, expected] of Object.entries<number>(set.getters)) {
      expectClose(getters[name as keyof typeof getters](params), expected, name);
    }
  });

  it('private fields match Java', () => {
    for (const [name, expected] of Object.entries<number>(set.privateFields)) {
      expectClose((params as any)[name], expected, name);
    }
  });

  it('samples match Java', () => {
    for (const s of set.samples) {
      const label = `f=${s.f} radius=${s.radius}`;
      const waveNumber = params.calcWaveNumber(s.f);
      expectClose(waveNumber, s.waveNumber, `${label} waveNumber`);
      expectClose(params.calcFrequency(waveNumber), s.frequencyFromWaveNumber, `${label} frequency`);
      expectClose(params.calcZ0(s.radius), s.Z0, `${label} Z0`);
      expectClose(params.getEpsilon(waveNumber, s.radius), s.epsilon, `${label} epsilon`);
      expectClose(params.getEpsilonFromF(s.f, s.radius), s.epsilonFromF, `${label} epsilonFromF`);
      const k = params.getComplexWaveNumber(waveNumber, s.radius);
      expectClose(k.getReal(), s.complexWaveNumber.re, `${label} complexWaveNumber.re`);
      expectClose(k.getImaginary(), s.complexWaveNumber.im, `${label} complexWaveNumber.im`);
    }
  });
});
