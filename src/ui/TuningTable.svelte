<!-- Target tuning table: names, fingerings, target frequencies and predicted tuning. SPDX-License-Identifier: GPL-3.0-or-later -->
<!-- Modified 2026-12-14: targets, weights, adding and removing notes are folded by default (phase 7, U10). -->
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

  // Folded columns are only hidden on screen: they stay mounted and are always printed.
  let open = $state(false);
  /** A target the calculation refuses; the fold button tells when the field is hidden. */
  const badTarget = (note: EditableNote): boolean =>
    note.frequency !== null && !(Number.isFinite(note.frequency) && note.frequency > 0);
  const hiddenError = $derived(tuning.some(badTarget));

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

<button type="button" class="fold" aria-expanded={open} aria-controls="tuning-table" onclick={() => (open = !open)}>
  <span aria-hidden="true">{open ? '▾' : '▸'}</span>
  {t.tuningMore}
  {#if !open && hiddenError}<span class="badge">{t.foldError}</span>{/if}
</button>
<div class="scroll">
<table class="tuning" class:folded={!open} id="tuning-table">
  <thead>
    <tr>
      <th>{t.note}</th><th>{t.fingering}</th><th class="more">{t.target}</th><th class="more">{t.predicted}</th><th>{t.cents}</th><th class="more" title={t.weightHelp}>{t.weight}</th>
      <th class="more"><span class="sr-only">{t.removeNote}</span></th>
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
          <div class="holes">
            {#each note.openHole as open, h (h)}
              <button
                type="button"
                class="hole"
                aria-label={t.holeToggle(i + 1, h + 1, open)}
                title={t.holeToggle(i + 1, h + 1, open)}
                onclick={() => (note.openHole[h] = !open)}>{open ? '○' : '●'}</button
              >
            {/each}
          </div>
        </td>
        <td class="more">
          <span class="cell-label" aria-hidden="true">{t.target}</span>
          <input
            class="target"
            type="number"
            step="any"
            min="0"
            inputmode="decimal"
            value={note.frequency === null ? '' : Number(note.frequency.toFixed(2))}
            aria-label="{t.target} {i + 1}"
            aria-invalid={badTarget(note) || undefined}
            onchange={(e) => (note.frequency = numberOrNull(e))}
          />
        </td>
        <td class="more"><span class="cell-label" aria-hidden="true">{t.predicted}</span> {hz(n?.predicted ?? null)}</td>
        <td class="cents">{signed(n?.cents ?? null)}{#if noRange}<span class="flag">{t.noRange}</span>{/if}</td>
        <td class="more">
          <span class="cell-label" aria-hidden="true">{t.weight}</span>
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
        <td class="more last">
          <button type="button" class="remove" aria-label="{t.removeNote} {i + 1}" onclick={() => tuning.splice(i, 1)}
            >×</button
          >
        </td>
      </tr>
    {/each}
  </tbody>
</table>
</div>
<p class="add" class:folded={!open}><button type="button" onclick={addNote}>{t.addNote}</button></p>
{#if weightRounded}<p class="rounded" role="alert">{t.weightInteger}</p>{/if}
<p>
  {t.fingeringHelp} {t.centsHelp}
  <span class="more-help" class:folded={!open}>{t.targetHelp} {t.weightHelp}</span>
  {#if valid}{t.noRangeCount(silent)}{/if}
</p>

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
  th:nth-child(2),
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
  .cell-label {
    display: none;
  }
  .fold {
    margin-bottom: 0.4rem;
  }
  .badge {
    margin-left: 0.4rem;
    padding: 0 0.4rem;
    border: 1px solid var(--alert);
    border-radius: 0.25rem;
    color: var(--alert);
    font-size: 0.8rem;
    font-weight: bold;
  }
  .scroll {
    container-type: inline-size;
  }
  @media screen {
    .folded .more,
    .add.folded,
    .more-help.folded {
      display: none;
    }
    input[aria-invalid='true'] {
      border: 2px solid var(--alert);
    }
    .holes {
      display: flex;
      flex-wrap: wrap;
      gap: 2px;
    }
    /* Round keys, so that the fingering reads as something to press. */
    .hole {
      width: 1.9rem;
      height: 1.9rem;
      padding: 0;
      border: 1px solid var(--rule);
      border-radius: 50%;
      background: var(--paper);
    }
    .hole:hover {
      background: var(--cut);
      border-color: var(--ink);
    }
    .hole:focus-visible {
      outline: 2px solid var(--ink);
      outline-offset: 1px;
    }
    .remove {
      min-width: 1.9rem;
      min-height: 1.9rem;
    }
    /* Unfolded in a narrow column: two lines per note instead of a horizontal scroll. */
    @container (max-width: 34rem) {
      .tuning:not(.folded) thead .more {
        display: none;
      }
      .tuning:not(.folded) tr {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        column-gap: 0.5rem;
        border-bottom: 1px solid var(--rule);
      }
      .tuning:not(.folded) :is(th, td) {
        border: none;
      }
      .tuning:not(.folded) tr::after {
        content: '';
        order: 1;
        flex-basis: 100%;
      }
      .tuning:not(.folded) .more {
        order: 2;
      }
      .tuning:not(.folded) .cents,
      .tuning:not(.folded) thead th:nth-child(5),
      .tuning:not(.folded) .last {
        margin-left: auto;
      }
      .tuning:not(.folded) .cell-label {
        display: block;
        text-align: left;
        font-size: 0.75rem;
        color: var(--muted);
      }
    }
  }
  @media print {
    .fold,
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
