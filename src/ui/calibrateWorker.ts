// Web Worker: runs the calibration off the main thread. Same scheme as optimizeWorker.ts:
// the calculation is synchronous, so the page cancels with worker.terminate() (decision E1, provisional).
// SPDX-License-Identifier: GPL-3.0-or-later

import { DesignError } from '../engine/design/predictTuning.ts';
import { calibrate, type CalibrateResult, type CalibrationMode, type MeasuredNote } from '../engine/design/calibrate.ts';
import type { Design } from '../engine/design/design.ts';
import type { Air } from '../engine/design/provisional.ts';
import { RunError, type Progress, type RunErrorCode } from '../engine/design/study.ts';

export interface CalibrateRequest {
  design: Design;
  mode: CalibrationMode;
  /** Hz, one entry per note of the design; null = not measured. */
  measured: MeasuredNote[];
  air: Air;
  blowingLevel: number;
}

export type CalibrateReply =
  | { type: 'progress'; progress: Progress }
  | { type: 'done'; result: CalibrateResult }
  | { type: 'error'; invalid: boolean; message: string; code?: RunErrorCode | undefined; issues?: { code: string; hole?: number | undefined }[] | undefined };

self.onmessage = (event: MessageEvent<CalibrateRequest>): void => {
  const { design, mode, measured, air, blowingLevel } = event.data;
  const reply = (message: CalibrateReply): void => self.postMessage(message);
  try {
    const result = calibrate(design, {
      mode,
      measured,
      air,
      blowingLevel,
      onProgress: (progress) => reply({ type: 'progress', progress }),
    });
    reply({ type: 'done', result });
  } catch (e) {
    reply({
      type: 'error',
      invalid: e instanceof DesignError || e instanceof RangeError,
      message: e instanceof Error ? e.message : String(e),
      code: e instanceof RunError ? e.code : undefined,
      issues: e instanceof DesignError ? e.issues.map((i) => ({ code: i.code, hole: i.hole })) : undefined,
    });
  }
};
