<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import type { Issue } from '../engine/design/design.ts';
  import { DesignError, predictTuning, type PredictedNote } from '../engine/design/predictTuning.ts';
  import { AMBIENT_AIR, BLOWING_LEVEL, PROVISIONAL_AIR, type Air } from '../engine/design/provisional.ts';
  import {
    diatonicTuning,
    keyLabel,
    KEYS,
    referenceFrequency,
    type Temperament,
  } from '../engine/design/targetTuning.ts';
  import { DIMENSION_KEYS, gonzatoLowC, gonzatoLowD, toDesign, type WhistleDimensions } from '../engine/design/whistle.ts';
  import DimField from './DimField.svelte';
  import { formatNumber, MESSAGES, type Lang, type PlanId } from './i18n.ts';
  import BodyPlate from './plate/BodyPlate.svelte';
  import MouthPlate from './plate/MouthPlate.svelte';
  import OverviewPlate from './plate/OverviewPlate.svelte';
  import StepsPlate from './plate/StepsPlate.svelte';
  import TemplatePlate from './plate/TemplatePlate.svelte';
  import WindowPlate from './plate/WindowPlate.svelte';

  /** A target note as edited: name, target frequency (null = none), fingering. */
  interface EditableNote {
    name: string;
    frequency: number | null;
    openHole: boolean[];
  }

  /** Published plans and the key each one is built for (lowest note D4, C4). */
  const PLANS: Record<PlanId, { make: () => WhistleDimensions; midi: number }> = {
    D: { make: gonzatoLowD, midi: 62 },
    C: { make: gonzatoLowC, midi: 60 },
  };
  const TEMPERAMENTS: readonly Temperament[] = ['just', 'equal'];
  const LEVELS = Array.from({ length: 11 }, (_, i) => i);
  const PPM = 1e-6;

  let lang = $state<Lang>(navigator.language.startsWith('fr') ? 'fr' : 'en');
  let plan = $state<PlanId>('D');
  let whistle = $state(gonzatoLowD());
  let keyMidi = $state(PLANS.D.midi);
  let temperament = $state<Temperament>('just');
  let tuning = $state<EditableNote[]>(generate(PLANS.D.midi, 'just'));
  let air = $state<Air>({ ...PROVISIONAL_AIR });
  let blowingLevel = $state(BLOWING_LEVEL);
  // Re-creates the fields on reset, so that they show the plan values again.
  let version = $state(0);

  const t = $derived(MESSAGES[lang]);
  const result = $derived.by((): { notes: PredictedNote[]; issues: Issue[]; failed: boolean } => {
    try {
      return { notes: predictTuning(toDesign(whistle, tuning), air, blowingLevel), issues: [], failed: false };
    } catch (e) {
      if (e instanceof DesignError) return { notes: [], issues: e.issues, failed: false };
      console.error(e);
      return { notes: [], issues: [], failed: true };
    }
  });
  const valid = $derived(result.issues.length === 0 && !result.failed);
  const silent = $derived(
    result.notes.filter((n) => n.target !== null && (n.frequencyMin === null || n.frequencyMax === null)).length,
  );
  const outerMismatch = $derived(
    Math.abs(whistle.outerDiameter.value - whistle.innerDiameter.value - 2 * whistle.wallThickness.value) > 1e-9,
  );

  $effect(() => {
    document.documentElement.lang = lang;
    document.title = t.title;
  });

  function generate(midi: number, temp: Temperament): EditableNote[] {
    return diatonicTuning({ midi }, temp).map((n) => ({
      name: n.name,
      frequency: n.frequency,
      openHole: [...n.openHole],
    }));
  }

  function regenerate(): void {
    tuning = generate(keyMidi, temperament);
  }

  /** Loads the selected plan: dimensions, its key and the generated target tuning. */
  function reset(): void {
    whistle = PLANS[plan].make();
    keyMidi = PLANS[plan].midi;
    regenerate();
    version += 1;
  }

  function setAir(values: Air): void {
    air = { ...values };
    version += 1;
  }

  function addNote(): void {
    tuning.push({ name: '', frequency: null, openHole: whistle.holes.map(() => false) });
  }

  /** Number input value, or null when the field is empty. */
  function numberOrNull(event: Event & { currentTarget: HTMLInputElement }): number | null {
    return event.currentTarget.value.trim() === '' ? null : event.currentTarget.valueAsNumber;
  }

  /** Prints only the template pages: the page is told through an attribute on <html>. */
  function printTemplate(): void {
    const root = document.documentElement;
    root.dataset.print = 'template';
    window.addEventListener('afterprint', () => delete root.dataset.print, { once: true });
    window.print();
  }

  const hz = (value: number | null): string => (value === null ? '–' : formatNumber(value, t.locale, 1));
  const signed = (value: number | null): string =>
    value === null ? '–' : `${value > 0 ? '+' : ''}${formatNumber(value, t.locale, 0)}`;
  const keyText = (midi: number): string =>
    t.keyName(keyLabel({ midi }), formatNumber(referenceFrequency({ midi }), t.locale, 1));
</script>

<header>
  <h1>{t.title}</h1>
  <p>{t.subtitle}</p>
  <nav>
    <button type="button" onclick={() => (lang = lang === 'fr' ? 'en' : 'fr')}>
      {lang === 'fr' ? 'English' : 'Français'}
    </button>
    <label class="inline">
      {t.planLabel}
      <select bind:value={plan} onchange={reset}>
        {#each Object.keys(PLANS) as id (id)}
          <option value={id}>{t.plans[id as PlanId]}</option>
        {/each}
      </select>
    </label>
    <button type="button" onclick={reset}>{t.reset}</button>
    <button type="button" onclick={() => window.print()}>{t.print}</button>
    <button type="button" onclick={printTemplate} disabled={!valid}>{t.printTemplate}</button>
  </nav>
</header>

<main>
  <section>
    <h2>{t.dimensions}</h2>
    <p class="warning">{t.provisionalWarning}</p>
    {#key version}
      {#each DIMENSION_KEYS as key (key)}
        <DimField dim={whistle[key]} label={t.labels[key]} {t} />
      {/each}
      <h3>{t.holes}</h3>
      {#each whistle.holes as hole, i (i)}
        <DimField dim={hole.position} label="{t.hole} {i + 1} · {t.position}" {t} />
        <DimField dim={hole.diameter} label="{t.hole} {i + 1} · {t.diameter}" {t} />
      {/each}
    {/key}
    {#if outerMismatch}<p class="warning">{t.outerMismatch}</p>{/if}
  </section>

  <section>
    <h2>{t.tuning}</h2>
    <div class="settings">
      <label class="inline">
        {t.keyLabel}
        <select bind:value={keyMidi} onchange={regenerate}>
          {#each KEYS as key (key.midi)}
            <option value={key.midi}>{keyText(key.midi)}</option>
          {/each}
        </select>
      </label>
      <label class="inline">
        {t.temperamentLabel}
        <select bind:value={temperament} onchange={regenerate}>
          {#each TEMPERAMENTS as temp (temp)}
            <option value={temp}>{t.temperaments[temp]}</option>
          {/each}
        </select>
      </label>
    </div>
    <p>{t.tuningSource(keyText(keyMidi), t.temperaments[temperament])} {t.keyChangeNote}</p>
    <p class="warning">
      {t.airNote(
        formatNumber(air.temperature, t.locale),
        formatNumber(air.pressure, t.locale),
        formatNumber(air.relativeHumidity, t.locale),
        formatNumber(air.xCO2 / PPM, t.locale, 0),
        formatNumber(blowingLevel, t.locale),
      )}
    </p>
    {#each result.issues as issue, i (i)}
      <p class="error" role="alert">
        {t.issues[issue.code]}{issue.hole ? ` (${t.hole} ${issue.hole})` : ''}
      </p>
    {/each}
    {#if result.failed}<p class="error" role="alert">{t.calculationFailed}</p>{/if}
    <div class="scroll">
    <table class="tuning">
      <thead>
        <tr>
          <th>{t.note}</th><th>{t.fingering}</th><th>{t.target}</th><th>{t.predicted}</th><th>{t.cents}</th>
          <th><span class="sr-only">{t.removeNote}</span></th>
        </tr>
      </thead>
      <tbody>
        {#each tuning as note, i (note)}
          {@const n = valid ? result.notes[i] : undefined}
          {@const noRange =
            n !== undefined && n.target !== null && (n.frequencyMin === null || n.frequencyMax === null)}
          <tr class:silent={noRange}>
            <th scope="row">
              <input class="name" type="text" bind:value={note.name} aria-label="{t.note} {i + 1}" />
            </th>
            <td class="fingering">
              {#each note.openHole as open, h (h)}
                <button
                  type="button"
                  class="hole"
                  aria-label={t.holeToggle(i + 1, h + 1, open)}
                  title={t.holeToggle(i + 1, h + 1, open)}
                  onclick={() => (note.openHole[h] = !open)}>{open ? '○' : '●'}</button
                >
              {/each}
            </td>
            <td>
              <input
                class="target"
                type="number"
                step="any"
                min="0"
                inputmode="decimal"
                value={note.frequency === null ? '' : Number(note.frequency.toFixed(2))}
                aria-label="{t.target} {i + 1}"
                onchange={(e) => (note.frequency = numberOrNull(e))}
              />
            </td>
            <td>{hz(n?.predicted ?? null)}</td>
            <td>{signed(n?.cents ?? null)}{#if noRange}<span class="flag">{t.noRange}</span>{/if}</td>
            <td>
              <button type="button" class="remove" aria-label="{t.removeNote} {i + 1}" onclick={() => tuning.splice(i, 1)}
                >×</button
              >
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
    </div>
    <p class="add"><button type="button" onclick={addNote}>{t.addNote}</button></p>
    <p>{t.fingeringHelp} {t.targetHelp} {#if valid}{t.noRangeCount(silent)}{/if}</p>

    <details>
      <summary>{t.advancedTitle}</summary>
      <p>{t.airHelp}</p>
      <div class="settings">
        <button type="button" onclick={() => setAir(PROVISIONAL_AIR)}>{t.airBlown}</button>
        <button type="button" onclick={() => setAir(AMBIENT_AIR)}>{t.airAmbient}</button>
      </div>
      {#key version}
        <label class="field">
          <span>{t.temperature}</span>
          <input type="number" step="any" value={air.temperature} onchange={(e) => (air.temperature = e.currentTarget.valueAsNumber)} />
        </label>
        <label class="field">
          <span>{t.pressure}</span>
          <input type="number" step="any" min="0" value={air.pressure} onchange={(e) => (air.pressure = e.currentTarget.valueAsNumber)} />
        </label>
        <label class="field">
          <span>{t.humidity}</span>
          <input
            type="number"
            step="any"
            min="0"
            max="100"
            value={air.relativeHumidity}
            onchange={(e) => (air.relativeHumidity = e.currentTarget.valueAsNumber)}
          />
        </label>
        <label class="field">
          <span>{t.co2}</span>
          <input
            type="number"
            step="any"
            min="0"
            value={Number((air.xCO2 / PPM).toFixed(3))}
            onchange={(e) => (air.xCO2 = e.currentTarget.valueAsNumber * PPM)}
          />
        </label>
      {/key}
      <label class="field">
        <span>{t.blowingLevel}</span>
        <select bind:value={blowingLevel}>
          {#each LEVELS as level (level)}<option value={level}>{level}</option>{/each}
        </select>
      </label>
      <p>{t.blowingHelp}</p>
    </details>
  </section>

  <section class="plate">
    <h2>{t.overviewTitle}</h2>
    <p>{t.overviewNote}</p>
    {#if valid}
      <OverviewPlate {whistle} {t} />
    {/if}
  </section>

  <section class="plate">
    <h2>{t.mouthTitle}</h2>
    <p>{t.mouthNote}</p>
    {#if valid}
      <MouthPlate {whistle} {t} />
    {/if}
  </section>

  <section class="plate">
    <h2>{t.windowTitle}</h2>
    <p>{t.windowNote}</p>
    {#if valid}
      <WindowPlate {whistle} {t} />
    {/if}
  </section>

  <section class="plate">
    <h2>{t.plateTitle}</h2>
    <p>{t.plateNote}</p>
    {#if valid}
      <BodyPlate {whistle} {t} />
    {:else}
      {#each result.issues as issue, i (i)}<p class="error">{t.issues[issue.code]}</p>{/each}
      {#if result.failed}<p class="error">{t.calculationFailed}</p>{/if}
    {/if}
  </section>

  <section class="plate">
    <h2>{t.stepsTitle}</h2>
    <p>{t.stepsNote}</p>
    {#if valid}
      <StepsPlate {whistle} {t} />
    {/if}
  </section>

  <section class="template-section">
    <h2>{t.templateTitle}</h2>
    <p>{t.templateNote}</p>
    {#if valid}
      <p class="warning">{t.templateOuterAssumed}</p>
      <button type="button" onclick={printTemplate}>{t.printTemplate}</button>
      <TemplatePlate {whistle} {t} />
    {/if}
  </section>
</main>

<style>
  :global(:root) {
    --paper: #fff;
    --ink: #111;
    --muted: #555;
    --rule: #999;
    --cut: #e4e4e4;
    --alert: #9a4a00;
    color-scheme: light dark;
  }
  @media (prefers-color-scheme: dark) {
    :global(:root) {
      --paper: #16181b;
      --ink: #e8e8e8;
      --muted: #aaa;
      --rule: #666;
      --cut: #3a3f46;
      --alert: #ffb366;
    }
  }
  :global(body) {
    margin: 0 auto;
    padding: 0.75rem;
    max-width: 76rem;
    background: var(--paper);
    color: var(--ink);
    font-family: system-ui, sans-serif;
  }
  h1 {
    font-size: 1.4rem;
    margin: 0;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  button {
    font: inherit;
    padding: 0.35rem 0.75rem;
  }
  main {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
    gap: 1.5rem;
    align-items: start;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
    font-size: 0.9rem;
  }
  th,
  td {
    border-bottom: 1px solid var(--rule);
    padding: 0.2rem 0.25rem;
    text-align: right;
  }
  .inline {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
  }
  .settings {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
    margin: 0.5rem 0;
  }
  input,
  select {
    font: inherit;
    color: inherit;
    background: var(--paper);
    border: 1px solid var(--rule);
  }
  .field {
    display: grid;
    grid-template-columns: 1fr 7rem;
    gap: 0.5rem;
    align-items: center;
    margin-bottom: 0.4rem;
  }
  .field input,
  .field select {
    width: 100%;
    box-sizing: border-box;
    padding: 0.25rem;
  }
  .tuning input {
    box-sizing: border-box;
    padding: 0.15rem 0.25rem;
  }
  /* Lets a grid column shrink below its content, so the table scrolls instead. */
  main > section {
    min-width: 0;
  }
  .scroll {
    position: relative;
    overflow-x: auto;
  }
  .tuning .name {
    width: 3.75rem;
  }
  .tuning .target {
    width: 5rem;
    text-align: right;
  }
  .hole,
  .remove {
    padding: 0 0.15rem;
    min-width: 1.15rem;
    border: none;
    background: none;
    color: inherit;
    cursor: pointer;
    line-height: 1.4;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  summary {
    cursor: pointer;
    font-weight: bold;
    margin: 0.5rem 0;
  }
  th:first-child,
  .fingering {
    text-align: left;
    white-space: nowrap;
  }
  .silent,
  .warning,
  .error {
    color: var(--alert);
  }
  .error {
    font-weight: bold;
  }
  .flag {
    display: block;
    font-size: 0.75rem;
  }
  @media print {
    :global(:root) {
      --paper: #fff;
      --ink: #000;
      --muted: #333;
      --rule: #777;
      --cut: #ddd;
      --alert: #000;
      color-scheme: light;
    }
    :global(body) {
      padding: 0;
      font-size: 10pt;
    }
    nav,
    details,
    .remove,
    .add {
      display: none;
    }
    .tuning input {
      border: none;
    }
    main {
      display: block;
    }
    tr {
      break-inside: avoid;
    }
    .plate {
      break-before: page;
    }
    .plate h2 {
      margin-top: 0;
    }
    /* The ordinary print leaves the template out; the template print leaves everything else out. */
    .template-section {
      display: none;
    }
    :global(html[data-print='template']) header,
    :global(html[data-print='template']) main > section:not(.template-section),
    :global(html[data-print='template']) .template-section > :not(:global(.sheets)) {
      display: none;
    }
    :global(html[data-print='template']) .template-section {
      display: block;
    }
    :global(html[data-print='template'] body) {
      max-width: none;
      margin: 0;
      padding: 0;
    }
  }
</style>
