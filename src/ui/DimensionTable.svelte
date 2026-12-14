<!-- Workshop table of the dimensions, in mm, with origin marks and reservations. Read only; every value
     comes from the model. SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import { plugPosition, type Dim, type DimensionKey, type WhistleDimensions } from '../engine/design/whistle.ts';
  import { formatNumber, type Messages } from './i18n.ts';
  import { allDims, originLegend, withMark } from './marks.ts';

  let { whistle, t }: { whistle: WhistleDimensions; t: Messages } = $props();

  /** Dimensions that are not positions from the blade. */
  const OTHERS: readonly DimensionKey[] = [
    'innerDiameter',
    'outerDiameter',
    'wallThickness',
    'windowLength',
    'windowWidth',
    'plugRecess',
    'windwayLength',
    'windwayHeight',
  ];

  const label = (dim: Dim): string => withMark(formatNumber(dim.value, t.locale), dim, t);
  /** Marked "*" when it rests on our reading of the plan. */
  const starred = (dim: Dim): string => (dim.caveat === undefined ? label(dim) : `${label(dim)} *`);
  const footnotes = $derived(
    OTHERS.flatMap((key) => {
      const caveat = whistle[key].caveat;
      return caveat === undefined ? [] : [t.caveats[caveat]];
    }),
  );
  // Window height and beta are calculation parameters: not listed, so not in the legend either.
  const legend = $derived(
    originLegend(
      allDims(whistle).filter((d) => d !== whistle.windowHeight && d !== whistle.beta),
      t,
    ),
  );
</script>

<div class="dimensions">
  <h3>{t.tableTitle}</h3>
  {#if whistle.outerDiameter.origin === 'hypothese'}
    <p class="alert">{t.templateOuterAssumed}</p>
  {/if}
  <table class="from-blade">
    <thead>
      <tr>
        <th scope="col">{t.tableMark}</th>
        <th scope="col" class="value">{t.tableFromBlade}</th>
        <th scope="col" class="value">{t.diameter}</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">{t.plugFace}</th>
        <td class="value">{label(plugPosition(whistle))}</td>
        <td></td>
      </tr>
      <tr>
        <th scope="row">{t.blade}</th>
        <td class="value">{formatNumber(0, t.locale)}</td>
        <td></td>
      </tr>
      {#each whistle.holes as hole, i (i)}
        <tr>
          <th scope="row">{t.hole} {i + 1}</th>
          <td class="value">{label(hole.position)}</td>
          <td class="value">{label(hole.diameter)}</td>
        </tr>
      {/each}
      <tr>
        <th scope="row">{t.footLabel}</th>
        <td class="value">{label(whistle.length)}</td>
        <td></td>
      </tr>
    </tbody>
  </table>
  <table class="others">
    <thead>
      <tr>
        <th scope="col">{t.tableOther}</th>
        <th scope="col" class="value">mm</th>
      </tr>
    </thead>
    <tbody>
      {#each OTHERS as key (key)}
        <tr>
          <th scope="row">{t.labels[key]}</th>
          <td class="value">{starred(whistle[key])}</td>
        </tr>
      {/each}
    </tbody>
  </table>
  <!-- On screen the legend is shown once, above the plates. -->
  {#if legend}<p class="note print-only">{legend}</p>{/if}
  {#each footnotes as note (note)}<p class="note">* {note}</p>{/each}
</div>

<style>
  .dimensions {
    max-width: 34rem;
    margin: 0.75rem auto;
  }
  h3 {
    margin: 0 0 0.5rem;
    font-size: 1rem;
  }
  table {
    width: 100%;
    margin-bottom: 0.75rem;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    padding: 0.2rem 0.25rem;
    border-bottom: 1px solid var(--rule);
    text-align: left;
  }
  tbody th {
    font-weight: normal;
  }
  tbody th::first-letter {
    text-transform: uppercase;
  }
  .value {
    text-align: right;
    white-space: nowrap;
  }
  .alert {
    margin: 0.5rem 0;
    color: var(--alert);
  }
  .note {
    margin: 0.25rem 0;
    color: var(--muted);
    font-size: 0.85rem;
  }
</style>
