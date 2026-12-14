// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { gonzatoLowD } from '../../src/engine/design/whistle.ts';
import { MESSAGES } from '../../src/ui/i18n.ts';
import { allDims, originLegend, withMark } from '../../src/ui/marks.ts';

describe('origin marks', () => {
  it('flags assumptions and calibrated values only', () => {
    const t = MESSAGES.fr;
    expect(withMark('8', { origin: 'hypothese' }, t)).toBe('8 H');
    expect(withMark('8', { origin: 'calibration' }, t)).toBe('8 M');
    for (const origin of ['plan', 'saisie', 'calcul'] as const) expect(withMark('8', { origin }, t)).toBe('8');
  });

  it('lists in the legend only the marks present', () => {
    const w = gonzatoLowD();
    expect(originLegend(allDims(w), MESSAGES.fr)).toBe('H hypothèse');
    w.beta.origin = 'calibration';
    expect(originLegend(allDims(w), MESSAGES.en)).toBe('A assumption · M calibration');
    for (const d of allDims(w)) d.origin = 'saisie';
    expect(originLegend(allDims(w), MESSAGES.fr)).toBe('');
  });
});
