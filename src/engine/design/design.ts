// Dimension model handed to the tuning prediction. All lengths in mm, bore
// positions measured from the blade (the "biseau"), increasing towards the foot.
// SPDX-License-Identifier: GPL-3.0-or-later

export interface TargetNote {
  name: string;
  /** Target frequency, Hz. */
  frequency: number | null;
  frequencyMin?: number | null;
  frequencyMax?: number | null;
  /** One entry per hole, from the hole nearest the blade; true = open. */
  openHole: readonly boolean[];
  optimizationWeight?: number | null;
}

export interface Design {
  window: { length: number; width: number; height: number };
  windway: { height: number; length: number };
  beta: number;
  /** Bore profile, from the plug face (negative position) to the foot. */
  bore: readonly { position: number; diameter: number }[];
  /** Outer diameter at the foot. */
  flangeDiameter: number;
  /** From the blade to the foot. `height` is the wall thickness at the hole. */
  holes: readonly { position: number; diameter: number; height: number }[];
  tuning: readonly TargetNote[];
}

export type IssueCode =
  | 'notPositive'
  | 'boreOrder'
  | 'holeOrder'
  | 'holeOutside'
  | 'fingeringLength'
  | 'targetFrequency'
  | 'air';

export interface Issue {
  code: IssueCode;
  /** Hole number (1 = nearest the blade), when the issue is about one hole. */
  hole?: number;
}

/** Checks what the calculation needs; an empty list means the design can be computed. */
export function validateDesign(design: Design): Issue[] {
  const issues: Issue[] = [];
  const positives = [
    design.window.length,
    design.window.width,
    design.window.height,
    design.windway.height,
    design.windway.length,
    design.flangeDiameter,
    ...design.bore.map((p) => p.diameter),
    ...design.holes.flatMap((h) => [h.diameter, h.height]),
  ];
  const finite = [design.beta, ...design.bore.map((p) => p.position), ...design.holes.map((h) => h.position)];
  if (positives.some((v) => !(Number.isFinite(v) && v > 0)) || finite.some((v) => !Number.isFinite(v))) {
    return [{ code: 'notPositive' }];
  }

  const first = design.bore[0];
  const last = design.bore[design.bore.length - 1];
  const sorted = design.bore.every((p, i) => i === 0 || p.position > design.bore[i - 1]!.position);
  if (first === undefined || last === undefined || !sorted || first.position > 0 || last.position <= 0) {
    return [{ code: 'boreOrder' }];
  }

  design.holes.forEach((hole, i) => {
    if (hole.position <= 0 || hole.position >= last.position) {
      issues.push({ code: 'holeOutside', hole: i + 1 });
    } else if (i > 0 && hole.position <= design.holes[i - 1]!.position) {
      issues.push({ code: 'holeOrder', hole: i + 1 });
    }
  });
  if (design.tuning.some((t) => t.openHole.length !== design.holes.length)) {
    issues.push({ code: 'fingeringLength' });
  }
  // A note may have no target (null), as in the Java tunings; a given target must be usable.
  if (design.tuning.some((t) => t.frequency !== null && !(Number.isFinite(t.frequency) && t.frequency > 0))) {
    issues.push({ code: 'targetFrequency' });
  }
  return issues;
}
