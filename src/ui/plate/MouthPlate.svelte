<!-- Plate "mouth": longitudinal section of the beak. Every dimension comes from the model. SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import type { Dim, WhistleDimensions } from '../../engine/design/whistle.ts';
  import { formatNumber, type Messages } from '../i18n.ts';
  import { originLegend, withMark } from '../marks.ts';
  import { layoutMouth, type HorizontalDimension } from './mouthLayout.ts';

  let { whistle, t }: { whistle: WhistleDimensions; t: Messages } = $props();

  const l = $derived(layoutMouth(whistle));

  function label(dim: Dim): string {
    return withMark(formatNumber(dim.value, t.locale), dim, t);
  }
  const caveats = $derived([whistle.windowLength, whistle.windowWidth].flatMap((d) => (d.caveat ? [t.caveats[d.caveat]] : [])));
  const legend = $derived(
    originLegend(
      [
      whistle.windowLength,
      whistle.windowHeight,
      whistle.windwayHeight,
      whistle.windwayLength,
      whistle.plugRecess,
      whistle.innerDiameter,
      whistle.outerDiameter,
    ],
      t,
    ),
  );
</script>

{#snippet arrow(x: number, y: number, angle: number)}
  <path class="arrow" d="M0 0 L-7 -2.6 L-7 2.6 Z" transform="translate({x} {y}) rotate({angle})" />
{/snippet}

{#snippet horizontal(d: HorizontalDimension)}
  {#if d.x2 - d.x1 > 16}
    {@render arrow(d.x1, d.y, 180)}
    {@render arrow(d.x2, d.y, 0)}
  {/if}
  <path class="thin" d="M{d.x1} {d.y} H{d.x2}" />
{/snippet}

<svg viewBox="0 0 {l.width} {l.height}" role="img" aria-label={t.mouthTitle}>
  <!-- Walls: top wall with the window gap, bottom wall. -->
  <path class="tube" d="M{l.windwayX1} {l.outerTopY} H{l.windowX1} M{l.bladeX} {l.outerTopY} H{l.endX} M{l.windwayX1} {l.outerBottomY} H{l.endX}" />
  <path class="tube" d="M{l.windwayX1} {l.innerTopY} H{l.windowX1} M{l.bladeX} {l.innerTopY} H{l.endX} M{l.windwayX1} {l.innerBottomY} H{l.endX}" />
  <!-- Beak block (not modelled) up to the plug face, with the windway slot. -->
  <path class="block" d="M{l.windwayX1} {l.innerTopY} H{l.plugX} V{l.innerBottomY} H{l.windwayX1} Z" />
  <rect class="cut" {...l.windway} />
  <path class="stub" d="M{l.windwayX1} {l.outerTopY} V{l.outerBottomY}" />
  <!-- Blade edge (angle not modelled) and plug face. -->
  <path class="blade" d="M{l.bladeX} {l.outerTopY} V{l.innerTopY}" />
  <path class="blade" d="M{l.windowX1} {l.outerTopY} V{l.innerTopY}" />
  <path class="axis" d="M{l.windwayX1} {l.axisY} H{l.endX}" />
  <path class="hidden" d="M{l.bladeX} {l.outerTopY - 30} V{l.outerBottomY + 6}" />
  <text x={l.bladeX + 4} y={l.outerTopY - 34}>0 = {t.blade}</text>
  <text x={l.windwayX1 + 4} y={l.innerBottomY - 6}>{t.beakNotModelled}</text>
  <text x={l.endX - 4} y={l.axisY + 18} text-anchor="end">{t.bladeAngleNotModelled}</text>

  <!-- Window length, above. -->
  <path class="thin" d="M{l.windowLength.x1} {l.outerTopY - 3} V{l.windowLength.y - 6} M{l.windowLength.x2} {l.outerTopY - 3} V{l.windowLength.y - 6}" />
  {@render horizontal(l.windowLength)}
  <text x={l.windowLength.x1 - 6} y={l.windowLength.y - 6} text-anchor="end">{t.windowLengthShort} {label(l.windowLength.dim)}</text>

  <!-- Recess and windway length, below. -->
  <path class="thin" d="M{l.windwayX1} {l.outerBottomY + 3} V{l.windwayLength.y + 6} M{l.plugX} {l.outerBottomY + 3} V{l.windwayLength.y + 6} M{l.windowX1} {l.outerBottomY + 3} V{l.recess.y + 6}" />
  {@render horizontal(l.recess)}
  {@render horizontal(l.windwayLength)}
  <text x={l.windowX1 + 6} y={l.recess.y - 5}>{t.plugRecessShort} {label(l.recess.dim)}</text>
  <text x={l.windwayX1} y={l.windwayLength.y + 18}>{t.windwayShort} {label(l.windwayLength.dim)}</text>
  <text x={l.plugX + 4} y={l.innerBottomY - 6}>{t.plugFace}</text>

  <!-- Windway height, left of the slot. -->
  <path class="thin" d="M{l.windwayHeight.x} {l.windwayHeight.y1} V{l.windwayHeight.y2}" />
  <path class="thin" d="M{l.windwayHeight.x - 5} {l.windwayHeight.y1} H{l.windwayHeight.x + 5} M{l.windwayHeight.x - 5} {l.windwayHeight.y2} H{l.windwayHeight.x + 5}" />
  <text x={l.windwayHeight.x + 6} y={l.windwayHeight.y2 + 16}>{t.windwayHeightShort} {label(l.windwayHeight.dim)}</text>

  <!-- Diameters, right. -->
  {#each [l.diameters.inner, l.diameters.outer] as d, i (i)}
    <path class="thin" d="M{d.x} {d.y1} V{d.y2} M{d.x - 6} {d.y1} H{d.x + 6} M{d.x - 6} {d.y2} H{d.x + 6}" />
    {@render arrow(d.x, d.y1, -90)}
    {@render arrow(d.x, d.y2, 90)}
    <text transform="translate({d.x - 4} {(d.y1 + d.y2) / 2}) rotate(-90)" text-anchor="middle">Ø {i === 0 ? t.boreShort : t.outerShort} {label(d.dim)}</text>
  {/each}

  {#if legend}<text class="print-only" x="4" y={l.height - 8}>{legend}</text>{/if}
</svg>
{#if caveats.length > 0}
  <ul class="caveats print-only">
    {#each caveats as c (c)}<li>{c}</li>{/each}
  </ul>
{/if}
<p class="caveats print-only">{t.windowHeightNote(label(whistle.windowHeight))}</p>

<style>
  svg {
    display: block;
    width: 100%;
    max-width: 34rem;
    height: auto;
    margin: 0 auto;
    font-size: 12px;
    fill: var(--ink);
  }
  .tube,
  .cut,
  .stub,
  .hidden,
  .axis,
  .blade,
  .block,
  .thin {
    fill: none;
    stroke: var(--ink);
  }
  .tube {
    stroke-width: 1.6;
  }
  .block {
    stroke-width: 0.8;
    fill: var(--cut);
  }
  .cut {
    stroke-width: 1.2;
    fill: var(--paper);
  }
  .blade {
    stroke-width: 3;
  }
  .stub {
    stroke-dasharray: 4 3;
  }
  .hidden {
    stroke-width: 0.7;
    stroke-dasharray: 5 4;
    opacity: 0.6;
  }
  .axis {
    stroke-width: 0.5;
    stroke-dasharray: 10 3 2 3;
    opacity: 0.6;
  }
  .thin {
    stroke-width: 0.6;
  }
  .arrow {
    fill: var(--ink);
  }
  text {
    paint-order: stroke;
    stroke: var(--paper);
    stroke-width: 3px;
  }
  .caveats {
    font-size: 0.85rem;
    max-width: 34rem;
    margin: 0.5rem auto;
  }
  @media print {
    text {
      stroke: none;
    }
  }
</style>
