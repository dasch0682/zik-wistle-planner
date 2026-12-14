<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import { D4_JUST } from '../engine/design/d4Just.ts';
  import type { Issue } from '../engine/design/design.ts';
  import { DesignError, predictTuning, type PredictedNote } from '../engine/design/predictTuning.ts';
  import { BLOWING_LEVEL, PROVISIONAL_AIR as air } from '../engine/design/provisional.ts';
  import { DIMENSION_KEYS, gonzatoLowD, toDesign } from '../engine/design/whistle.ts';
  import DimField from './DimField.svelte';
  import { formatNumber, MESSAGES, type Lang } from './i18n.ts';
  import BodyPlate from './plate/BodyPlate.svelte';

  let lang = $state<Lang>(navigator.language.startsWith('fr') ? 'fr' : 'en');
  let whistle = $state(gonzatoLowD());
  // Re-creates the fields on reset, so that they show the plan values again.
  let version = $state(0);

  const t = $derived(MESSAGES[lang]);
  const result = $derived.by((): { notes: PredictedNote[]; issues: Issue[]; failed: boolean } => {
    try {
      return { notes: predictTuning(toDesign(whistle, D4_JUST)), issues: [], failed: false };
    } catch (e) {
      if (e instanceof DesignError) return { notes: [], issues: e.issues, failed: false };
      console.error(e);
      return { notes: [], issues: [], failed: true };
    }
  });
  const valid = $derived(result.issues.length === 0 && !result.failed);
  const silent = $derived(result.notes.filter((n) => n.frequencyMin === null || n.frequencyMax === null).length);
  const outerMismatch = $derived(
    Math.abs(whistle.outerDiameter.value - whistle.innerDiameter.value - 2 * whistle.wallThickness.value) > 1e-9,
  );

  $effect(() => {
    document.documentElement.lang = lang;
    document.title = t.title;
  });

  function reset(): void {
    whistle = gonzatoLowD();
    version += 1;
  }

  const hz = (value: number | null): string => (value === null ? '–' : formatNumber(value, t.locale, 1));
  const signed = (value: number | null): string =>
    value === null ? '–' : `${value > 0 ? '+' : ''}${formatNumber(value, t.locale, 0)}`;
</script>

<header>
  <h1>{t.title}</h1>
  <p>{t.subtitle}</p>
  <nav>
    <button type="button" onclick={() => (lang = lang === 'fr' ? 'en' : 'fr')}>
      {lang === 'fr' ? 'English' : 'Français'}
    </button>
    <button type="button" onclick={reset}>{t.reset}</button>
    <button type="button" onclick={() => window.print()}>{t.print}</button>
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
    <p>{t.tuningSource}</p>
    <p class="warning">
      {t.airNote(
        formatNumber(air.temperature, t.locale),
        formatNumber(air.pressure, t.locale),
        formatNumber(air.relativeHumidity, t.locale),
        formatNumber(air.xCO2, t.locale),
        formatNumber(BLOWING_LEVEL, t.locale),
      )}
    </p>
    {#each result.issues as issue, i (i)}
      <p class="error" role="alert">
        {t.issues[issue.code]}{issue.hole ? ` (${t.hole} ${issue.hole})` : ''}
      </p>
    {/each}
    {#if result.failed}<p class="error" role="alert">{t.calculationFailed}</p>{/if}
    {#if valid}
      <table>
        <thead>
          <tr><th>{t.note}</th><th>{t.fingering}</th><th>{t.target}</th><th>{t.predicted}</th><th>{t.cents}</th></tr>
        </thead>
        <tbody>
          {#each result.notes as n, i (i)}
            {@const noRange = n.frequencyMin === null || n.frequencyMax === null}
            <tr class:silent={noRange}>
              <th scope="row">{n.name}</th>
              <td class="fingering">{n.openHole.map((open) => (open ? '○' : '●')).join('')}</td>
              <td>{hz(n.target)}</td>
              <td>{hz(n.predicted)}</td>
              <td>{signed(n.cents)}{#if noRange}<span class="flag">{t.noRange}</span>{/if}</td>
            </tr>
          {/each}
        </tbody>
      </table>
      <p>{t.fingeringHelp} {t.noRangeCount(silent)}</p>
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
    nav {
      display: none;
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
  }
</style>
