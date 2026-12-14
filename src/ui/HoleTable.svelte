<!-- Holes as a table, one row per hole, from the blade to the foot. SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import type { Dim, WhistleDimensions } from '../engine/design/whistle.ts';
  import { positive } from './dimIssues.ts';
  import { enterValue } from './DimField.svelte';
  import type { Messages } from './i18n.ts';
  import { originLegend } from './marks.ts';

  let {
    holes,
    t,
    misplaced = [],
  }: {
    holes: WhistleDimensions['holes'];
    t: Messages;
    /** Hole numbers (1 = nearest the blade) whose position is refused. */
    misplaced?: readonly number[];
  } = $props();

  const columns = $derived([
    { key: 'position' as const, title: t.position },
    { key: 'diameter' as const, title: t.diameter },
  ]);
  const name = (hole: number, title: string): string => `${t.hole} ${hole} · ${title}`;
  const spoken = (dim: Dim, label: string): string => {
    const origin = t.origin[dim.origin];
    return origin === undefined ? label : `${label} · ${origin}`;
  };
  const legend = $derived(originLegend(holes.flatMap((h) => [h.position, h.diameter]), t));
  const caveats = $derived(
    holes.flatMap((h, i) =>
      columns.flatMap(({ key, title }) => {
        const caveat = h[key].caveat;
        return caveat === undefined ? [] : [t.captioned(name(i + 1, title), t.caveats[caveat])];
      }),
    ),
  );
</script>

<table>
  <thead>
    <tr>
      <th scope="col" class="number">{t.holeNumber}</th>
      {#each columns as column (column.key)}
        <th scope="col">{column.title}</th>
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each holes as hole, i (i)}
      <tr>
        <th scope="row" class="number">{i + 1}</th>
        {#each columns as { key, title } (key)}
          {@const dim = hole[key]}
          <td>
            <span class="cell">
              <input
                type="number"
                step="any"
                inputmode="decimal"
                value={dim.value}
                aria-label={spoken(dim, name(i + 1, title))}
                aria-invalid={!positive(dim) || (key === 'position' && misplaced.includes(i + 1)) || undefined}
                onchange={(e) => enterValue(dim, e.currentTarget.valueAsNumber)}
              />
              <span class="mark {dim.origin}" title={t.origin[dim.origin]} aria-hidden="true">
                {t.originMark[dim.origin] ?? ''}
              </span>
            </span>
          </td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>
{#if legend}<p>{legend}</p>{/if}
{#each caveats as caveat (caveat)}<p>{caveat}</p>{/each}

<style>
  table {
    width: 100%;
    max-width: 26rem;
    table-layout: fixed;
    border-collapse: collapse;
  }
  th,
  td {
    padding: 0.2rem 0.25rem;
    text-align: left;
  }
  .number {
    width: 2.5rem;
    text-align: center;
  }
  .cell {
    display: flex;
    gap: 0.25rem;
    align-items: center;
  }
  input {
    flex: 1;
    min-width: 0;
    box-sizing: border-box;
    font: inherit;
    padding: 0.25rem;
    color: inherit;
    background: var(--paper);
    border: 1px solid var(--rule);
  }
  input[aria-invalid='true'] {
    border: 2px solid var(--alert);
  }
  /* Keeps the same width with or without a mark, so that the inputs stay aligned. */
  .mark {
    flex: 0 0 1.5rem;
    box-sizing: border-box;
    font-size: 0.8rem;
    text-align: center;
  }
  .hypothese {
    border: 1px dashed var(--ink);
  }
  .calibration {
    border: 3px double var(--ink);
    font-weight: bold;
  }
  p {
    margin: 0.25rem 0;
    color: var(--muted);
    font-size: 0.85rem;
  }
</style>
