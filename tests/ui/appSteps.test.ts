// Page structure: three steps, then a folded "advanced" section (phase 7, U7).
// SPDX-License-Identifier: GPL-3.0-or-later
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
    advanced = body.slice(from, body.indexOf('<footer'));
  });

  it('titles the three steps in order', () => {
    const at = [t.stepPlanTitle, t.stepTuningTitle, t.stepMakeTitle].map((title, i) =>
      main.indexOf(`>${i + 1}. ${title}</h2>`),
    );
    expect(at.every((x) => x >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('folds optimization, calibration, XML and air into the advanced section', () => {
    expect(advanced).toMatch(/^<details class="advanced[^>]*>/);
    expect(advanced.slice(0, advanced.indexOf('>'))).not.toContain('open');
    for (const text of [t.optimizeTitle, t.calibrateTitle, t.xmlImportTuning, t.airBlown]) {
      expect(advanced).toContain(text);
      expect(main).not.toContain(text);
    }
  });

  it('keeps saving and opening a project outside the advanced section', () => {
    for (const text of [t.projectName, t.projectSave, t.projectOpen]) {
      expect(header).toContain(text);
      expect(advanced).not.toContain(`>${text}<`);
    }
  });
});
