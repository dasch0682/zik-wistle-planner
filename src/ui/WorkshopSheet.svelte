<!-- Printed workshop sheet: table of dimensions, then the cutting steps. Hidden on screen; this is
     what "print the workshop sheet" and Ctrl+P give. Every value comes from the model.
     SPDX-License-Identifier: GPL-3.0-or-later -->
<!-- Created 2026-12-14 (phase 7, U12). -->
<!-- Modified 2026-12-14: paper thickness note (phase 7 review). -->
<script lang="ts">
  import type { WhistleDimensions } from '../engine/design/whistle.ts';
  import DimensionTable from './DimensionTable.svelte';
  import type { Messages } from './i18n.ts';
  import StepsPlate from './plate/StepsPlate.svelte';

  let {
    whistle,
    source,
    errors,
    outerMismatch,
    t,
  }: {
    whistle: WhistleDimensions;
    /** Where the dimensions come from (plan and page). */
    source: string;
    /** Why there is nothing to draw; empty when the dimensions are valid. */
    errors: readonly string[];
    outerMismatch: boolean;
    t: Messages;
  } = $props();
</script>

<div class="workshop print-only">
  <h1>{t.sheetTitle}</h1>
  <p>{source}</p>
  {#if errors.length > 0}
    {#each errors as error, i (i)}<p class="problem">{error}</p>{/each}
  {:else}
    {#if outerMismatch}<p class="problem">{t.outerMismatch}</p>{/if}
    <DimensionTable {whistle} {t} />
    <p>{t.templatePaperNote}</p>
    <section class="steps">
      <h2>{t.stepsTitle}</h2>
      <p>{t.stepsNote} {t.diagramNote}</p>
      <StepsPlate {whistle} {t} />
    </section>
  {/if}
</div>

<style>
  h1 {
    margin: 0;
    font-size: 1.4rem;
  }
  h2 {
    margin: 0 0 0.5rem;
    font-size: 1.1rem;
  }
  .problem,
  .workshop :global(.alert) {
    padding-left: 0.5rem;
    border-left: 3px solid var(--alert);
    font-weight: bold;
  }
  @media print {
    .steps {
      break-before: page;
    }
    /* Bounded height: the drawing, its notes and the credit line hold on one A4 page. */
    .steps :global(svg) {
      max-width: 100%;
      height: 205mm;
    }
  }
</style>
