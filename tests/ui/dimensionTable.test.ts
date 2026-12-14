// Table of dimensions (phase 7, U11): values from the model, marks, reservations, diameter alert.
// SPDX-License-Identifier: GPL-3.0-or-later
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { gonzatoLowC, gonzatoLowD, type WhistleDimensions } from '../../src/engine/design/whistle.ts';
import DimensionTable from '../../src/ui/DimensionTable.svelte';
import { formatNumber, MESSAGES, type Lang } from '../../src/ui/i18n.ts';
import { withMark } from '../../src/ui/marks.ts';

describe.each(['fr', 'en'] as Lang[])('table of dimensions in %s', (lang) => {
  const t = MESSAGES[lang];
  const text = (whistle: WhistleDimensions): string =>
    render(DimensionTable, { props: { whistle, t } })
      .body.replace(/<!--.*?-->/gs, '')
      .replace(/<[^>]*>/g, '|')
      .replace(/\s*\|[|\s]*/g, '|');

  it.each([gonzatoLowD(), gonzatoLowC()])('lists every hole from the blade, then the foot', (whistle) => {
    const num = (v: number) => formatNumber(v, t.locale);
    const shown = text(whistle);
    whistle.holes.forEach((h, i) => {
      expect(shown).toContain(`|${t.hole} ${i + 1}|${num(h.position.value)}|${num(h.diameter.value)}|`);
    });
    expect(shown).toContain(`|${t.footLabel}|${num(whistle.length.value)}|`);
    expect(shown).toContain(`|${t.plugFace}|${num(-8)}|`);
  });

  it('marks assumptions and calibrated values, and stars the readings of the plan', () => {
    const whistle = gonzatoLowD();
    whistle.windwayHeight.origin = 'calibration';
    const shown = text(whistle);
    for (const key of ['outerDiameter', 'windwayHeight'] as const) {
      const value = withMark(formatNumber(whistle[key].value, t.locale), whistle[key], t);
      expect(shown).toContain(`|${t.labels[key]}|${value}|`);
    }
    expect(shown).toContain(`|${t.labels.windowLength}|8 *|`);
    expect(shown).toContain(`* ${t.caveats.windowLengthReading}`);
    expect(shown).toContain(`* ${t.caveats.windowWidthReading}`);
    expect(shown).not.toContain(t.labels.windowHeight);
  });

  it('warns about the outer diameter only while it is an assumption', () => {
    const whistle = gonzatoLowD();
    expect(text(whistle)).toContain(t.templateOuterAssumed);
    whistle.outerDiameter.origin = 'saisie';
    expect(text(whistle)).not.toContain(t.templateOuterAssumed);
  });
});
