<!-- Target tuning table: names, fingerings, target frequencies and predicted tuning. SPDX-License-Identifier: GPL-3.0-or-later -->
<script module lang="ts">
  /** A target note as edited: name, target frequency (null = none), fingering. */
  export interface EditableNote {
    name: string;
    frequency: number | null;
    openHole: boolean[];
    /** Target range, Hz (from a project or a Tuning file; not edited here). */
    frequencyMin?: number | null;
    frequencyMax?: number | null;
    /** Optimization weight; null = unset (the engine takes 1). */
    optimizationWeight?: number | null;
  }
</script>

<script lang="ts">
  import type { PredictedNote } from '../engine/design/predictTuning.ts';
  import { formatNumber, type Messages } from './i18n.ts';

  let {
    tuning = $bindable(),
    notes,
    valid,
    holeCount,
    t,
  }: {
    tuning: EditableNote[];
    /** Predicted notes, in the order of `tuning` (empty when the design is invalid). */
    notes: PredictedNote[];
    valid: boolean;
    holeCount: number;
    t: Messages;
  } = $props();

  const silent = $derived(
    notes.filter((n) => n.target !== null && (n.frequencyMin === null || n.frequencyMax === null)).length,
  );

  function addNote(): void {
    tuning.push({ name: '', frequency: null, openHole: Array.from({ length: holeCount }, () => false) });
  }

  /** Number input value, or null when the field is empty. */
  function numberOrNull(event: Event & { currentTarget: HTMLInputElement }): number | null {
    return event.currentTarget.value.trim() === '' ? null : event.currentTarget.valueAsNumber;
  }

  /**
   * The field shows the display form; what the user types is stored as typed. Written back
   * here because the display form may not change (stored "C#", shown "C♯", "C#" typed again).
   */
  function nameChanged(note: EditableNote, event: Event & { currentTarget: HTMLInputElement }): void {
    note.name = event.currentTarget.value;
    event.currentTarget.value = t.noteName(note.name);
  }

  let weightRounded = $state(false);

  /** Weight input: integer only (Java Integer, Tuning.xsd); a fractional entry is rounded and flagged. */
  function weightChanged(note: EditableNote, event: Event & { currentTarget: HTMLInputElement }): void {
    const value = numberOrNull(event);
    if (value === null || !Number.isFinite(value)) {
      note.optimizationWeight = null;
      weightRounded = false;
      event.currentTarget.value = '';
      return;
    }
    const rounded = Math.round(value);
    weightRounded = rounded !== value;
    note.optimizationWeight = rounded;
    event.currentTarget.value = String(rounded);
  }

  const hz = (value: number | null): string => (value === null ? '–' : formatNumber(value, t.locale, 1));
  const signed = (value: number | null): string =>
    value === null ? '–' : `${value > 0 ? '+' : ''}${formatNumber(value, t.locale, 0)}`;
</script>

<div class="scroll">
<table class="tuning">
  <thead>
    <tr>
      <th>{t.note}</th><th>{t.fingering}</th><th>{t.target}</th><th>{t.predicted}</th><th>{t.cents}</th><th title={t.weightHelp}>{t.weight}</th>
      <th><span class="sr-only">{t.removeNote}</span></th>
    </tr>
  </thead>
  <tbody>
    {#each tuning as note, i (note)}
      {@const n = valid ? notes[i] : undefined}
      {@const noRange =
        n !== undefined && n.target !== null && (n.frequencyMin === null || n.frequencyMax === null)}
      <tr class:silent={noRange}>
        <th scope="row">
          <input
            class="name"
            type="text"
            value={t.noteName(note.name)}
            aria-label="{t.note} {i + 1}"
            onchange={(e) => nameChanged(note, e)}
          />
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
          <input
            class="weight"
            type="number"
            step="1"
            inputmode="numeric"
            placeholder="1"
            value={note.optimizationWeight ?? ''}
            aria-label="{t.weight} {i + 1}"
            title={t.weightHelp}
            onchange={(e) => weightChanged(note, e)}
          />
        </td>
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
{#if weightRounded}<p class="rounded" role="alert">{t.weightInteger}</p>{/if}
<p>{t.fingeringHelp} {t.targetHelp} {t.weightHelp} {#if valid}{t.noRangeCount(silent)}{/if}</p>

<style>
  button {
    font: inherit;
    padding: 0.35rem 0.75rem;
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
  input {
    font: inherit;
    color: inherit;
    background: var(--paper);
    border: 1px solid var(--rule);
    box-sizing: border-box;
    padding: 0.15rem 0.25rem;
  }
  .scroll {
    position: relative;
    overflow-x: auto;
  }
  .name {
    width: 3.75rem;
  }
  .rounded {
    color: var(--warn, inherit);
    font-weight: 600;
  }
  .weight {
    width: 3.5rem;
    text-align: right;
  }
  .target {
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
  .silent {
    color: var(--alert);
  }
  .flag {
    display: block;
    font-size: 0.75rem;
  }
  @media print {
    .remove,
    .add {
      display: none;
    }
    input {
      border: none;
    }
    tr {
      break-inside: avoid;
    }
  }
</style>
