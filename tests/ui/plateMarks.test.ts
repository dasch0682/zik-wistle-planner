// Each plate's legend must match the marks it actually draws.
// SPDX-License-Identifier: GPL-3.0-or-later
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { gonzatoLowD } from '../../src/engine/design/whistle.ts';
import { MESSAGES } from '../../src/ui/i18n.ts';
import { allDims } from '../../src/ui/marks.ts';
import BodyPlate from '../../src/ui/plate/BodyPlate.svelte';
import MouthPlate from '../../src/ui/plate/MouthPlate.svelte';
import OverviewPlate from '../../src/ui/plate/OverviewPlate.svelte';
import StepsPlate from '../../src/ui/plate/StepsPlate.svelte';
import TemplatePlate from '../../src/ui/plate/TemplatePlate.svelte';
import WindowPlate from '../../src/ui/plate/WindowPlate.svelte';

const t = MESSAGES.fr;
const PLATES = { BodyPlate, MouthPlate, OverviewPlate, StepsPlate, TemplatePlate, WindowPlate };

describe.each(Object.entries(PLATES))('%s', (_name, Plate) => {
  const count = allDims(gonzatoLowD()).length;

  it('has a legend for M exactly when a value on it is marked M', () => {
    for (let i = 0; i < count; i++) {
      const whistle = gonzatoLowD();
      const dims = allDims(whistle);
      for (const d of dims) d.origin = 'plan';
      dims[i]!.origin = 'calibration';
      const { body } = render(Plate, { props: { whistle, t } });
      expect(body.includes('M calibration'), `dimension ${i}`).toBe(/\d M\b/.test(body));
    }
  });

  it('shows no mark and no legend when nothing is flagged', () => {
    const whistle = gonzatoLowD();
    for (const d of allDims(whistle)) d.origin = 'saisie';
    const { body } = render(Plate, { props: { whistle, t } });
    expect(body).not.toMatch(/\d [PHSCM]\b|calibration|hypothèse/);
  });
});
