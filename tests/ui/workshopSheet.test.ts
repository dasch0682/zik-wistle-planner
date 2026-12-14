// Printed workshop sheet (phase 7, U12): what is on it and what is not.
// SPDX-License-Identifier: GPL-3.0-or-later
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { gonzatoLowD } from '../../src/engine/design/whistle.ts';
import { MESSAGES, type Lang } from '../../src/ui/i18n.ts';
import WorkshopSheet from '../../src/ui/WorkshopSheet.svelte';

describe.each(['fr', 'en'] as Lang[])('workshop sheet in %s', (lang) => {
  const t = MESSAGES[lang];
  const source = t.sheetSource(t.plans.D, false);
  const sheet = (errors: string[] = [], outerMismatch = false): string =>
    render(WorkshopSheet, { props: { whistle: gonzatoLowD(), source, errors, outerMismatch, t } }).body;

  it('carries the source, the table before the steps drawing and the 1:1 mention', () => {
    const body = sheet();
    const at = [t.sheetTitle, source, t.tableTitle, t.templateOuterAssumed, t.stepsTitle, t.diagramNote, '<svg'].map(
      (text) => body.indexOf(text),
    );
    expect(at.every((x) => x >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(body).toContain(t.caveats.windowLengthReading);
    expect(body).not.toMatch(/<(input|select|button)/);
    expect(body).not.toContain(t.outerMismatch);
    expect(sheet([], true)).toContain(t.outerMismatch);
  });

  it('shows the errors, and no title without its drawing, when nothing can be drawn', () => {
    const body = sheet([t.issues.holeOrder]);
    expect(body).toContain(t.issues.holeOrder);
    expect(body).not.toContain(t.stepsTitle);
    expect(body).not.toContain(t.tableTitle);
  });

  it('says when the dimensions no longer are those of the plan', () => {
    expect(t.sheetSource(t.plans.D, true)).not.toBe(source);
    expect(t.sheetSource(null, false)).not.toContain('Gonzato');
  });
});
