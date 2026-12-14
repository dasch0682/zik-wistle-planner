/**
 * Class to model the physical properties of air.
 * 
 * Copyright (C) 2014, Edward Kort, Antoine Lefebvre, Burton Patkau.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */

/**
 * @author Edward Kort, Burton Patkau
 * 
 * References:
 * 
 *   P.T. Tsilingiris, "Thermophysical and transport properties of humid air
 *       at temperature range between 0 and 100 C",
 *       Energy Conversion and Management 49 (2008) p.1098-1110.
 *
 *   A. Picard, R.S. Davis, M. Glaser and K. Fujii,
 *       "Revised formula for the density of moist air (CIPM-2007)",
 *       Metrologia 45 (2008) p.149-155.
 *
 *   F.J. McQuillan, J.R. Culham, M.M. Yovanovich,
 *       "Properties of Dry Air at One Atmosphere", UW/MHTL 8406 G-01,
 *       Microelectronics Heat Transfer Lab, University of Waterloo, June 1984.
 */

// Ported from WIDesigner (https://github.com/edwardkort/WWIDesigner), commit 786ca5b,
// com/wwidesigner/util/PhysicalParameters.java.
// Modified 2026-12-13: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.

// Not ported: the default constructor, pressureAt, calculateSpeedOfSound, toString,
// printProperties, and the getters the whistle chain does not call.
// getEpsilon, getEpsilonFromF and getComplexWaveNumber have no caller in the chain either;
// they are kept because the Java fixture samples them.

import { Complex } from '../math/Complex.ts';
import type { TemperatureType } from './Constants.ts';

const R = 8.314472; // Universal gas constant J/mol K.
const Ma0 = 28.960745; // Standard molar mass of CO2-free dry air, kg/kmol.
const Mco2 = 44.01; // Standard molar mass of CO2.
const Mo2 = 31.9988; // Standard molar mass of O2.
const Mv = 18.01527; // Molar mass of water vapour, kg/kmol.

export class PhysicalParameters {
  // Input properties of the air.
  private mTemperature!: number; // Temperature, in Celsius
  private mPressure!: number; // Air pressure, in kPa
  private m_xv!: number; // Molar fraction of water vapour, in mol/mol
  private m_xCO2!: number; // Molar fraction of CO2, in mol/mol
  private mHumidity!: number; // Relative humidity, as % of saturation humidity

  // Calculated properties of moist air.
  private mRho!: number; // Air density, in kg/m^3
  private mEta!: number; // Dynamic viscosity, in kg/(m.s)
  private mSpecificHeat!: number; // Isobaric specific heat, in J/(kg.K)
  private mGamma!: number; // Ratio of specific heats, cp/cv, dimensionless
  private mKappa!: number; // Thermal conductivity, in W/(m.K)
  private mPrandtl!: number; // Prandtl number, dimensionless
  private mSpeedOfSound!: number; // c, in m/s

  // Multiplier for calculating adjustment to complex wave number.
  // k = 2*pi*f/c * ( 1 + epsilon - 1j * epsilon )
  // where epsilon = mEpsilonConstant / (a*sqrt(f))
  private mEpsilonConstant!: number;
  // Alternatively,
  // k = 2*pi*f/v - j*alpha
  // where alpha = mAlphaConstant * sqrt(waveNumber) / a
  // and 2*pi*f/v ~= 2*pi*f/c + alpha
  private mAlphaConstant!: number;

  // Wave number, k, at 1 Hz: 2*pi/c, in radians per metre.
  private mWaveNumber1!: number;

  /**
   * Initialize physical parameters of air from specified properties.
   * @param temperature - temperature, in degrees F or C
   * @param tempType - temperature units, Fahrenheit or Celsius
   * @param pressure - pressure, in kPa
   * @param relHumidity - relative humidity, in percent of saturation humidity
   * @param xCO2 - molar fraction of CO2 in air, in mol/mol
   */
  constructor(
    temperature: number,
    tempType: TemperatureType,
    pressure = 101.325,
    relHumidity = 45.0,
    xCO2 = 0.00039,
  ) {
    let celsius: number;
    if (tempType === 'F') {
      celsius = ((temperature + 40) * 5) / 9 - 40;
    } else {
      celsius = temperature;
    }
    this.setProperties(celsius, pressure, relHumidity, xCO2);
  }

  /**
   * Set the physical parameters of the air in the instrument,
   * from specified properties.
   * @param temperature - air temperature, in Celsius
   * @param pressure - air pressure, in kPa
   * @param relHumidity - relative humidity, in percent of saturation humidity
   * @param xCO2 - molar fraction of CO2, in mol/mol
   */
  setProperties(temperature: number, pressure: number, relHumidity: number, xCO2: number): void {
    this.mTemperature = temperature;
    this.mPressure = pressure;
    this.mHumidity = relHumidity;
    this.m_xCO2 = xCO2;
    const kelvin = 273.15 + this.mTemperature;
    const pascal = 1000.0 * pressure;

    // Enhancement factor, from CIPM 2007.
    const enhancement = 1.00062 + 3.14e-5 * pressure + 5.6e-7 * this.mTemperature * this.mTemperature;
    // Saturated vapour pressure, in kPa, from CIPM-2007.
    const Psv =
      0.001 *
      Math.exp(1.2378847e-5 * kelvin * kelvin - 1.9121316e-2 * kelvin + 33.93711047 - 6.3431645e3 / kelvin);
    // Molar fraction of water vapour, n_v/n_total, in mol/mol, using CIPM-2007.
    this.m_xv = (0.01 * relHumidity * enhancement * Psv) / pressure;
    // Compressibility factor, from CIPM-2007,
    const compressibility =
      1.0 -
      (pascal / kelvin) *
        (1.58123e-6 -
          2.9331e-8 * this.mTemperature +
          1.1043e-10 * this.mTemperature * this.mTemperature +
          (5.707e-6 - 2.051e-8 * this.mTemperature) * this.m_xv +
          (1.9898e-4 - 2.376e-6 * this.mTemperature) * this.m_xv * this.m_xv) +
      (pascal / kelvin) * (pascal / kelvin) * (1.83e-11 - 0.765e-8 * this.m_xv * this.m_xv);
    // Standard molar mass of dry air, in kg/kmol.
    const Ma = Ma0 + (Mco2 - Mo2) * xCO2;
    // Standard molar mass of moist air, in kg/kmol.
    const M = (1.0 - this.m_xv) * Ma + this.m_xv * Mv;
    // Specific gas constant of humid air, in J/(kg*K).
    const Ra = R / (0.001 * M);
    // Specific humidity, or mass fraction of water vapour, in kg(water)/kg(total).
    const qv = (this.m_xv * Mv) / M;
    // Mass fraction of CO2, in kg(CO2)/kg(total).
    const qco2 = (xCO2 * Mco2) / M;

    this.mRho = (pressure * 1e3) / (compressibility * Ra * kelvin);

    // Dynamic viscosity, in kg/(m.s) or Pa.s.

    // Dynamic viscosity of dry air, using Sutherland's formula,
    // from McQuillan, et al., 1984 (Reid, 1966).
    const etaAir = (1.4592e-6 * Math.pow(kelvin, 1.5)) / (kelvin + 109.1);
    // Dynamic viscosity of water vapour in air,
    // linear regression line from Tsilingiris, 2007, corrected for magnitude.
    const etaVapour = 8.058131868e-6 + this.mTemperature * 4.000549451e-8;
    const etaRatio = Math.sqrt(etaAir / etaVapour);
    const humidityRatio = this.m_xv / (1.0 - this.m_xv);
    const phiAV =
      (0.5 * Math.pow(1.0 + etaRatio * Math.pow(Mv / Ma, 0.25), 2.0)) / Math.sqrt(2.0 * (1.0 + Ma / Mv));
    const phiVA =
      (0.5 * Math.pow(1.0 + Math.pow(Ma / Mv, 0.25) / etaRatio, 2.0)) / Math.sqrt(2.0 * (1.0 + Mv / Ma));
    this.mEta =
      etaAir / (1.0 + phiAV * humidityRatio) + (humidityRatio * etaVapour) / (humidityRatio + phiVA);

    // Isobaric specific heat, cp, in J/(kg.K).

    // Isobaric specific heat of air and water vapour, from Tsilingiris, 2007,
    // with specific heat of air reduced by 2 J/kg.K to get gamma correct.
    const cpAir =
      1032.0 +
      kelvin * (-0.284887 + kelvin * (0.7816818e-3 + kelvin * (-0.4970786e-6 + kelvin * 0.1077024e-9)));
    const cpVapour =
      1869.10989 + this.mTemperature * (-0.2578421578 + this.mTemperature * 1.941058941e-2);
    // Isobaric specific heat of CO2, curve fit on available data.
    const cpCO2 = 817.02 + this.mTemperature * (1.0562 - this.mTemperature * 6.67e-4);
    this.mSpecificHeat = cpAir * (1 - qv - qco2) + cpVapour * qv + cpCO2 * qco2;
    // Ratio of specific heats cp/cv.
    this.mGamma = this.mSpecificHeat / (this.mSpecificHeat - Ra);

    // Thermal conductivity, in W/(m.K).

    // Thermal conductivity of dry air, using Sutherland's formula, from McQuillan, et al., 1984.
    const kappaAir = (2.334e-3 * Math.pow(kelvin, 1.5)) / (kelvin + 164.54);
    // Thermal conductivity of water vapour, from Tsirilingis, 2007.
    const kappaVapour =
      0.01761758242 + this.mTemperature * (5.558941059e-5 + this.mTemperature * 1.663336663e-7);
    this.mKappa =
      kappaAir / (1.0 + phiAV * humidityRatio) + (humidityRatio * kappaVapour) / (humidityRatio + phiVA);

    // Prandtl number
    this.mPrandtl = (this.mEta * this.mSpecificHeat) / this.mKappa;

    this.mSpeedOfSound = Math.sqrt(this.mGamma * compressibility * Ra * kelvin);

    this.mEpsilonConstant =
      (1.0 / (2.0 * Math.sqrt(Math.PI))) *
      Math.sqrt(this.mEta / this.mRho) *
      (1.0 + (this.mGamma - 1.0) / Math.sqrt(this.mPrandtl));
    this.mAlphaConstant =
      Math.sqrt(this.mEta / (2.0 * this.mRho * this.mSpeedOfSound)) *
      (1.0 + (this.mGamma - 1.0) / Math.sqrt(this.mPrandtl));

    this.mWaveNumber1 = (2.0 * Math.PI) / this.mSpeedOfSound;
  }

  /** Calculate the wave impedance, in kg/(m^4.s), of a bore of nominal radius r. */
  calcZ0(radius: number): number {
    return (this.mRho * this.mSpeedOfSound) / (Math.PI * radius * radius);
  }

  /** @return temperature, in Celsius */
  getTemperature(): number {
    return this.mTemperature;
  }

  /** @return air pressure, in kPa */
  getPressure(): number {
    return this.mPressure;
  }

  /** @return molar fraction of CO2 in air, in mol/mol */
  get_xCO2(): number {
    return this.m_xCO2;
  }

  /** @return molar fraction of water vapour in air, in mol/mol */
  get_xv(): number {
    return this.m_xv;
  }

  /** @return the speed of sound, in m/s. */
  getSpeedOfSound(): number {
    return this.mSpeedOfSound;
  }

  /**
   * Convert frequency to wave number.
   * @param freq - frequency in Hz.
   * @return wave number in radians/meter.
   */
  calcWaveNumber(freq: number): number {
    return freq * this.mWaveNumber1;
  }

  /**
   * Convert wave number to frequency.
   * @param waveNumber - wave number in radians/meter
   * @return frequency in Hz.
   */
  calcFrequency(waveNumber: number): number {
    return waveNumber / this.mWaveNumber1;
  }

  /**
   * Compute epsilon, the adjustment factor for losses in a tube.
   * @param waveNumber - non-lossy wave number, in radians/meter
   * @param radius - tube radius, in m
   * @return dimensionless adjustment for calculating complex wave number
   */
  getEpsilon(waveNumber: number, radius: number): number {
    return this.mAlphaConstant / (radius * Math.sqrt(waveNumber));
  }

  /**
   * Compute epsilon, the adjustment factor for losses in a tube.
   * @param frequency - frequency, in Hz
   * @param radius - tube radius, in m
   * @return dimensionless adjustment for calculating complex wave number
   */
  getEpsilonFromF(frequency: number, radius: number): number {
    return this.mEpsilonConstant / (radius * Math.sqrt(frequency));
  }

  /**
   * Compute the complex wave vector, allowing for losses.
   * @param waveNumber - non-lossy wave number, in radians/meter
   * @param radius - tube radius, in m
   * @return omega/v - j * alpha
   */
  getComplexWaveNumber(waveNumber: number, radius: number): Complex {
    const alpha = (1 / radius) * Math.sqrt(waveNumber) * this.mAlphaConstant;
    return Complex.I.multiply(waveNumber).add(Complex.valueOf(1, 1).multiply(alpha));
  }

  getAlphaConstant(): number {
    return this.mAlphaConstant;
  }

  /** @return specific heat at constant pressure, in J/(kg.K) */
  getSpecificHeat(): number {
    return this.mSpecificHeat;
  }

  /** @return the dimensionless specific heat ratio, cp/cv */
  getGamma(): number {
    return this.mGamma;
  }

  /** @return the dynamic viscosity, in Kg/(m.s) or Pa.s */
  getEta(): number {
    return this.mEta;
  }

  /** @return the air density, in kg/m^3 */
  getRho(): number {
    return this.mRho;
  }

  /** @return Thermal conductivity, in W/(m.K) */
  getKappa(): number {
    return this.mKappa;
  }
}
