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
//
// Modified 2026-12-14 (decision A3, docs/questions.md): a second bound profile,
// 'lowWhistle', not in the Java. The Java bounds exclude the low whistles of the test
// cases (docs/plan.md). The 'java' profile stays the default, for identity with Java.

// l. 117-126: minimum and maximum bore length (position of the bottom bore point) and
// hole diameter, in metres.
export const MIN_BORE_LENGTH = 0.2;
export const MAX_BORE_LENGTH = 0.6;
export const MIN_HOLE_DIAMETER = 0.004;
export const MAX_HOLE_DIAMETER = 0.0091;

/**
 * Bound profile. 'java': WhistleStudyModel values. 'lowWhistle': not in the Java,
 * derived from the two low whistles of docs/plan.md (Gonzato, D and C) with about 25 %
 * margin: largest hole 13 mm -> 16 mm; largest gap between neighbouring holes, outside
 * the gap between hands, 48 mm -> 60 mm; longest bore 614 mm -> 800 mm. Other bounds
 * already fit both examples and keep the Java values.
 */
export type WhistleBoundProfile = 'java' | 'lowWhistle';

interface ProfileValues {
  minBoreLength: number;
  maxBoreLength: number;
  minHoleDiameter: number;
  maxHoleDiameter: number;
  minGap: number;
  maxGap: number;
  maxGapBetweenHands: number;
  maxLastGap: number;
}

const PROFILES: Record<WhistleBoundProfile, ProfileValues> = {
  java: {
    minBoreLength: MIN_BORE_LENGTH,
    maxBoreLength: MAX_BORE_LENGTH,
    minHoleDiameter: MIN_HOLE_DIAMETER,
    maxHoleDiameter: MAX_HOLE_DIAMETER,
    minGap: 0.012,
    maxGap: 0.04,
    maxGapBetweenHands: 0.1,
    maxLastGap: 0.2,
  },
  lowWhistle: {
    minBoreLength: MIN_BORE_LENGTH,
    maxBoreLength: 0.8,
    minHoleDiameter: MIN_HOLE_DIAMETER,
    maxHoleDiameter: 0.016,
    minGap: 0.012,
    maxGap: 0.06,
    maxGapBetweenHands: 0.1,
    maxLastGap: 0.2,
  },
};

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
  profile: WhistleBoundProfile = 'java',
): WhistleBounds {
  const p = PROFILES[profile];
  switch (objectiveFunctionClass) {
    case 'HoleSizeObjectiveFunction': {
      // l. 381-391: bounds are diameters.
      return {
        lowerBound: new Array<number>(numberOfHoles).fill(p.minHoleDiameter),
        upperBound: new Array<number>(numberOfHoles).fill(p.maxHoleDiameter),
      };
    }

    case 'HolePositionObjectiveFunction': {
      // l. 393-424: bounds are hole separations.
      const lowerBound = new Array<number>(numberOfHoles + 1).fill(p.minGap);
      lowerBound[0] = p.minBoreLength;
      const upperBound = new Array<number>(numberOfHoles + 1).fill(p.maxGap);
      upperBound[0] = p.maxBoreLength;
      upperBound[numberOfHoles] = p.maxLastGap;
      if (numberOfHoles >= 5) {
        // Allow extra space between hands.
        upperBound[numberOfHoles - 3] = p.maxGapBetweenHands;
      }
      return { lowerBound, upperBound };
    }

    case 'HoleObjectiveFunction': {
      // l. 437-474: separation and diameter bounds. Positions first (n + 1 values),
      // then diameters (n values).
      const lowerBound = new Array<number>(2 * numberOfHoles + 1).fill(p.minHoleDiameter);
      const upperBound = new Array<number>(2 * numberOfHoles + 1).fill(p.maxHoleDiameter);
      // Bounds on hole spacing.
      lowerBound[0] = p.minBoreLength;
      upperBound[0] = p.maxBoreLength;
      for (let gapNr = 1; gapNr < numberOfHoles; ++gapNr) {
        lowerBound[gapNr] = p.minGap;
        upperBound[gapNr] = p.maxGap;
      }
      lowerBound[numberOfHoles] = p.minGap;
      upperBound[numberOfHoles] = p.maxLastGap;
      if (numberOfHoles >= 5) {
        // Allow extra space between hands.
        upperBound[numberOfHoles - 3] = p.maxGapBetweenHands;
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
