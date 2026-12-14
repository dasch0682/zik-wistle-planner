// Origin marks shown in the fields and on the plates: only assumptions and calibrated values are
// flagged. The model keeps every origin; this is display only.
// SPDX-License-Identifier: GPL-3.0-or-later

import type { Dim, WhistleDimensions } from '../engine/design/whistle.ts';
import type { Messages } from './i18n.ts';

/** `text`, followed by the mark of the origin when that origin is flagged. */
export function withMark(text: string, dim: Pick<Dim, 'origin'>, t: Messages): string {
  const mark = t.originMark[dim.origin];
  return mark === undefined ? text : `${text} ${mark}`;
}

/** Legend of the marks carried by the dimensions of a plate; empty when none is flagged. */
export function originLegend(dims: readonly Dim[], t: Messages): string {
  return (['hypothese', 'calibration'] as const)
    .filter((origin) => dims.some((d) => d.origin === origin))
    .map((origin) => `${t.originMark[origin]} ${t.origin[origin]}`)
    .join(' · ');
}

/** Every dimension of the model, holes included. */
export function allDims(w: WhistleDimensions): Dim[] {
  const { holes, ...rest } = w;
  return [...Object.values(rest), ...holes.flatMap((h) => [h.position, h.diameter])];
}
