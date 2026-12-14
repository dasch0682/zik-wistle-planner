// Web Worker: runs the hole optimization off the main thread. The calculation is
// synchronous, so a running job cannot be cancelled by a message: the page calls
// worker.terminate() and creates a new worker (decision E1, provisional).
// SPDX-License-Identifier: GPL-3.0-or-later

import { DesignError } from '../engine/design/predictTuning.ts';
import { optimizeHoles, type HoleOptimizerMode, type OptimizeHolesResult } from '../engine/design/optimize.ts';
import type { Design } from '../engine/design/design.ts';
import type { Air } from '../engine/design/provisional.ts';
import { RunError, type Progress, type RunErrorCode } from '../engine/design/study.ts';
import type { WhistleBounds } from '../engine/optimization/whistleDefaults.ts';

export interface OptimizeRequest {
  design: Design;
  mode: HoleOptimizerMode;
  /** mm, layout of the mode (see optimizeHoles). */
  bounds: WhistleBounds;
  air: Air;
  blowingLevel: number;
}

export type OptimizeReply =
  | { type: 'progress'; progress: Progress }
  | { type: 'done'; result: OptimizeHolesResult }
  | { type: 'error'; invalid: boolean; message: string; code?: RunErrorCode | undefined; issues?: { code: string; hole?: number | undefined }[] | undefined };

self.onmessage = (event: MessageEvent<OptimizeRequest>): void => {
  const { design, mode, bounds, air, blowingLevel } = event.data;
  const reply = (message: OptimizeReply): void => self.postMessage(message);
  try {
    const result = optimizeHoles(design, {
      mode,
      bounds,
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
