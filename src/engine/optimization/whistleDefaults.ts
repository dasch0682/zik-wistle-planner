// Default bounds of the whistle objective functions, in metres.
// Written for zik-wistle-planner from WIDesigner (https://github.com/edwardkort/WWIDesigner),
// commit 786ca5b, com/wwidesigner/gui/WhistleStudyModel.java, getObjectiveFunction
// (the "default bounds" of each case, used when no constraints file is selected).
// Java notice: Copyright (C) 2014, Edward Kort, Antoine Lefebvre, Burton Patkau.
// Study model class to analyze and optimize whistles and other fipple flutes.
// @author Burton Patkau
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner.
// License: GPL-3.0-or-later.
//
// Only the three hole functions and the three calibration functions are covered (the
// calibration bounds were added 2026-12-14). The constraints-file path, the
// BLANK_CONSTRAINTS_INTENT replacement (0..1) and the other objective functions are not
// ported. Java line numbers below refer to WhistleStudyModel.java.

// l. 117-126: minimum and maximum bore length (position of the bottom bore point) and
// hole diameter, in metres.
export const MIN_BORE_LENGTH = 0.2;
export const MAX_BORE_LENGTH = 0.6;
export const MIN_HOLE_DIAMETER = 0.004;
export const MAX_HOLE_DIAMETER = 0.0091;

export type WhistleHoleObjectiveName =
  | 'HoleSizeObjectiveFunction'
  | 'HolePositionObjectiveFunction'
  | 'HoleObjectiveFunction';

export type WhistleCalibrationObjectiveName =
  | 'WindowHeightObjectiveFunction'
  | 'BetaObjectiveFunction'
  | 'WhistleCalibrationObjectiveFunction';

export interface WhistleBounds {
  lowerBound: number[];
  upperBound: number[];
}

/**
 * Default bounds for a whistle with numberOfHoles holes. The assignments keep the Java
 * order: for few holes, later ones overwrite earlier ones, as in Java.
 */
export function getWhistleDefaultBounds(
  objectiveFunctionClass: WhistleHoleObjectiveName,
  numberOfHoles: number,
): WhistleBounds {
  switch (objectiveFunctionClass) {
    case 'HoleSizeObjectiveFunction': {
      // l. 381-391: bounds are diameters.
      return {
        lowerBound: new Array<number>(numberOfHoles).fill(MIN_HOLE_DIAMETER),
        upperBound: new Array<number>(numberOfHoles).fill(MAX_HOLE_DIAMETER),
      };
    }

    case 'HolePositionObjectiveFunction': {
      // l. 393-424: bounds are hole separations.
      const lowerBound = new Array<number>(numberOfHoles + 1).fill(0.012);
      lowerBound[0] = MIN_BORE_LENGTH;
      const upperBound = new Array<number>(numberOfHoles + 1).fill(0.04);
      upperBound[0] = MAX_BORE_LENGTH;
      upperBound[numberOfHoles] = 0.2;
      if (numberOfHoles >= 5) {
        // Allow extra space between hands.
        upperBound[numberOfHoles - 3] = 0.1;
      }
      return { lowerBound, upperBound };
    }

    case 'HoleObjectiveFunction': {
      // l. 437-474: separation and diameter bounds. Positions first (n + 1 values),
      // then diameters (n values).
      const lowerBound = new Array<number>(2 * numberOfHoles + 1).fill(MIN_HOLE_DIAMETER);
      const upperBound = new Array<number>(2 * numberOfHoles + 1).fill(MAX_HOLE_DIAMETER);
      // Bounds on hole spacing.
      lowerBound[0] = MIN_BORE_LENGTH;
      upperBound[0] = MAX_BORE_LENGTH;
      for (let gapNr = 1; gapNr < numberOfHoles; ++gapNr) {
        lowerBound[gapNr] = 0.012;
        upperBound[gapNr] = 0.04;
      }
      lowerBound[numberOfHoles] = 0.012;
      upperBound[numberOfHoles] = 0.2;
      if (numberOfHoles >= 5) {
        // Allow extra space between hands.
        upperBound[numberOfHoles - 3] = 0.1;
      }
      return { lowerBound, upperBound };
    }
  }
}

/**
 * Default bounds of the calibration functions (WhistleStudyModel l. 328-353): window
 * height 0.0001 to 0.020 m, beta 0.2 to 1.0 (dimensionless).
 */
export function getWhistleCalibrationDefaultBounds(
  objectiveFunctionClass: WhistleCalibrationObjectiveName,
): WhistleBounds {
  switch (objectiveFunctionClass) {
    case 'WindowHeightObjectiveFunction': // l. 330-337
      return { lowerBound: [0.0001], upperBound: [0.02] };
    case 'BetaObjectiveFunction': // l. 338-345
      return { lowerBound: [0.2], upperBound: [1.0] };
    case 'WhistleCalibrationObjectiveFunction': // l. 346-353
      return { lowerBound: [0.0001, 0.2], upperBound: [0.02, 1.0] };
  }
}
