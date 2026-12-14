// Page structure: three steps, then a folded "advanced" section (phase 7, U7).
// SPDX-License-Identifier: GPL-3.0-or-later
// Modified 2026-12-14: the key list is in the advanced section (U8).
// Modified 2026-12-14: table of dimensions, four plates folded (U11).
// Modified 2026-12-14: folded plates last in the source; printed workshop sheet (U12).
import { render } from 'svelte/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { MESSAGES, type Lang } from '../../src/ui/i18n.ts';
import App from '../../src/ui/App.svelte';

describe.each(['fr', 'en'] as Lang[])('page in %s', (lang) => {
  const t = MESSAGES[lang];
  let main = '';
  let advanced = '';
  let header = '';

  beforeAll(() => {
    vi.stubGlobal('navigator', { language: lang });
    vi.stubGlobal('localStorage', undefined);
    const { body } = render(App);
    vi.unstubAllGlobals();
    const from = body.indexOf('<details class="advanced');
    header = body.slice(0, body.indexOf('<main'));
    main = body.slice(body.indexOf('<main'), from);
    advanced = body.slice(from, body.indexOf('<div class="workshop'));
  });

  it('titles the three steps in order', () => {
    const at = [t.stepPlanTitle, t.stepTuningTitle, t.stepMakeTitle].map((title, i) =>
      main.indexOf(`>${i + 1}. ${title}</h2>`),
    );
    expect(at.every((x) => x >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('starts step 1 with the tube to measure, then folds the window and beak fields', () => {
    const at = [t.measureTitle, t.labels.innerDiameter, t.labels.outerDiameter, t.labels.wallThickness, t.holes].map(
      (text) => main.indexOf(text),
    );
    expect(at.every((x) => x >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(main).toMatch(/aria-expanded="false"/);
    expect(main).toContain(t.foldAssumed(5));
    expect(main).toContain(t.foldReadings(2));
    expect(main).not.toContain(t.foldError);
  });

  it('shows the holes as six rows, every input with its own label', () => {
    const rows = main.slice(main.indexOf('<tbody'), main.indexOf('</tbody>'));
    expect(rows.match(/<tr/g)).toHaveLength(6);
    for (let hole = 1; hole <= 6; hole++) {
      for (const title of [t.position, t.diameter]) {
        expect(rows).toContain(`aria-label="${t.hole} ${hole} · ${title}"`);
      }
    }
  });

  it('folds optimization, calibration, XML and air into the advanced section', () => {
    expect(advanced).toMatch(/^<details class="advanced[^>]*>/);
    expect(advanced.slice(0, advanced.indexOf('>'))).not.toContain('open');
    for (const text of [t.optimizeTitle, t.calibrateTitle, t.xmlImportTuning, t.airBlown]) {
      expect(advanced).toContain(text);
      expect(main).not.toContain(text);
    }
  });

  it('offers the plan in step 1 and the key list in the advanced section only', () => {
    expect(main).toContain(t.plans.D);
    expect(main).not.toContain(t.keyLabel);
    expect(advanced).toContain(t.keyLabel);
  });

  it('keeps saving and opening a project outside the advanced section', () => {
    for (const text of [t.projectName, t.projectSave, t.projectOpen]) {
      expect(header).toContain(text);
      expect(advanced).not.toContain(`>${text}<`);
    }
  });

  it('draws the steps plate and the template, with the other four plates folded', () => {
    // Text nodes only: a folded title follows the arrow of its button.
    const text = main.replace(/<!--.*?-->/gs, '').replace(/<[^>]*>/g, '|').replace(/\s*\|[|\s]*/g, '|');
    const at = [t.stepsTitle, t.tableTitle, t.templateTitle, t.overviewTitle, t.mouthTitle, t.windowTitle, t.plateTitle].map(
      (title) => text.indexOf(`|${title}|`),
    );
    expect(at.every((x) => x >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    for (const id of ['overview', 'mouth', 'window', 'body']) {
      expect(main).toMatch(new RegExp(`aria-expanded="false" aria-controls="plate-${id}"`));
      expect(main).toMatch(new RegExp(`id="plate-${id}" class="[^"]*\\bfolded\\b`));
    }
    expect(main.split(t.templateOuterAssumed)).toHaveLength(2);
  });
});
