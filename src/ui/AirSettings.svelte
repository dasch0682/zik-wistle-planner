<!-- Advanced settings: air properties and blowing level. SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import { AMBIENT_AIR, PROVISIONAL_AIR, type Air } from '../engine/design/provisional.ts';
  import type { Messages } from './i18n.ts';

  let {
    air = $bindable(),
    blowingLevel = $bindable(),
    t,
  }: { air: Air; blowingLevel: number; t: Messages } = $props();

  const LEVELS = Array.from({ length: 11 }, (_, i) => i);
  const PPM = 1e-6;
  // Re-creates the fields when a preset replaces the air, so that they show its values.
  let version = $state(0);

  function setAir(values: Air): void {
    air = { ...values };
    version += 1;
  }
</script>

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

<style>
  button {
    font: inherit;
    padding: 0.35rem 0.75rem;
  }
  input,
  select {
    font: inherit;
    color: inherit;
    background: var(--paper);
    border: 1px solid var(--rule);
  }
  summary {
    cursor: pointer;
    font-weight: bold;
    margin: 0.5rem 0;
  }
  .settings {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
    margin: 0.5rem 0;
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
  @media print {
    details {
      display: none;
    }
  }
</style>
