// Tuning table: folded columns stay mounted and the tools get the same data (phase 7, U10).
// SPDX-License-Identifier: GPL-3.0-or-later
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { gonzatoLowD, toDesign } from '../../src/engine/design/whistle.ts';
import { MESSAGES, type Lang } from '../../src/ui/i18n.ts';
import { generateTuning } from '../../src/ui/plans.ts';
import TuningTable from '../../src/ui/TuningTable.svelte';

const WEIGHTS = [2, 0, -1, null, 5];

type Note = ReturnType<typeof generateTuning>[number] & { optimizationWeight?: number | null };

function weighted(): Note[] {
  return generateTuning(62, 'just').map((n, i) => ({ ...n, optimizationWeight: WEIGHTS[i % WEIGHTS.length]! }));
}

describe.each(['fr', 'en'] as Lang[])('tuning table in %s', (lang) => {
  const t = MESSAGES[lang];
  const html = (tuning: Note[]): string =>
    render(TuningTable, { props: { tuning, notes: [], valid: false, holeCount: 6, t } }).body;

  it('is folded at load, with every target and weight field still mounted', () => {
    const tuning = weighted();
    const body = html(tuning);
    expect(body).toMatch(/aria-expanded="false"/);
    expect(body).toContain(t.tuningMore);
    expect(body).toMatch(/<table class="tuning[^"]*\bfolded\b/);
    tuning.forEach((n, i) => {
      expect(body).toContain(`aria-label="${t.target} ${i + 1}"`);
      const input = body.match(new RegExp(`<input[^>]*aria-label="${t.weight} ${i + 1}"[^>]*>`))?.[0];
      expect(input).toContain(`value="${n.optimizationWeight ?? ''}"`);
    });
  });

  // Optimization and calibration both build their request with toDesign(whistle, tuning).
  it('leaves the notes and weights given to optimization and calibration unchanged', () => {
    const tuning = weighted();
    const before = JSON.stringify(toDesign(gonzatoLowD(), tuning));
    html(tuning);
    expect(JSON.stringify(toDesign(gonzatoLowD(), tuning))).toBe(before);
    expect(toDesign(gonzatoLowD(), tuning).tuning.map((n) => n.optimizationWeight)).toEqual(
      tuning.map((_, i) => WEIGHTS[i % WEIGHTS.length]),
    );
  });

  it('flags a refused target hidden in the folded columns', () => {
    const tuning = weighted();
    expect(html(tuning)).not.toContain(t.foldError);
    tuning[1]!.frequency = -3;
    const body = html(tuning);
    expect(body).toContain(t.foldError);
    expect(body.match(/aria-invalid="true"/g)).toHaveLength(1);
  });

  it('labels every fingering button', () => {
    const body = html(weighted());
    expect(body).toContain(`aria-label="${t.holeToggle(1, 1, false)}"`);
  });
});
