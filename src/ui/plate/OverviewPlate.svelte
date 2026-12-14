<!-- Plate "overview". Every dimension comes from the model. SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import type { Dim, WhistleDimensions } from '../../engine/design/whistle.ts';
  import { formatNumber, type Messages } from '../i18n.ts';
  import { originLegend, withMark } from '../marks.ts';
  import { layoutOverview, type VerticalDimension } from './overviewLayout.ts';

  let { whistle, t }: { whistle: WhistleDimensions; t: Messages } = $props();

  const l = $derived(layoutOverview(whistle));
  const left = $derived(l.axis - l.outerRadius);
  const right = $derived(l.axis + l.outerRadius);
  const mouthX = $derived(l.mouth.window.x);

  /** Value, followed by its mark when the origin is flagged. */
  function label(dim: Dim): string {
    return withMark(formatNumber(dim.value, t.locale), dim, t);
  }
  const legend = $derived(
    originLegend(
      [whistle.length, whistle.windwayLength, whistle.windowLength, whistle.innerDiameter, whistle.outerDiameter],
      t,
    ),
  );
</script>

{#snippet arrow(x: number, y: number, angle: number)}
  <path class="arrow" d="M0 0 L-7 -2.6 L-7 2.6 Z" transform="translate({x} {y}) rotate({angle})" />
{/snippet}

{#snippet vertical(d: VerticalDimension)}
  {@render arrow(d.x, d.y1, -90)}
  {@render arrow(d.x, d.y2, 90)}
  <path class="thin" d="M{d.x} {d.y1} V{d.y2}" />
{/snippet}

<svg viewBox="0 0 {l.width} {l.height}" role="img" aria-label={t.overviewTitle}>
  <!-- Beak: not in the model, shown as a broken stub. -->
  <path class="stub" d="M{left} {l.windwayTopY} V{l.stubTopY} M{right} {l.windwayTopY} V{l.stubTopY}" />
  <text text-anchor="middle" x={l.axis} y={l.stubTopY - 8}>{t.beakNotModelled}</text>

  <!-- Tube and bore. -->
  <rect class="tube" x={left} y={l.windwayTopY} width={2 * l.outerRadius} height={l.footY - l.windwayTopY} />
  <path
    class="hidden"
    d="M{l.axis - l.innerRadius} {l.plugY} V{l.footY} M{l.axis + l.innerRadius} {l.plugY} V{l.footY}
      M{l.axis - l.innerRadius} {l.plugY} H{l.axis + l.innerRadius}"
  />
  <path class="axis" d="M{l.axis} {l.stubTopY + 6} V{l.footY + 8}" />
  <rect class="cut" {...l.window} />
  <path class="blade" d="M{l.window.x} {l.bladeY} h{l.window.width}" />

  <!-- Holes, numbered; details on the "body and holes" plate. -->
  {#each l.holes as hole (hole.number)}
    <circle class="cut" cx={l.axis} cy={hole.y} r={hole.radius} />
    <text x={right + 8} y={hole.y + 4}>{hole.number}</text>
  {/each}

  <!-- Lengths, left of the tube. -->
  {#each l.lengths as d (d.x)}
    <path class="thin" d="M{d.x - 6} {d.y1} H{left}" />
    <path class="thin" d="M{d.x - 6} {d.y2} H{left}" />
    {@render vertical(d)}
  {/each}
  <text transform="translate({l.lengths[0]!.x - 4} {(l.lengths[0]!.y1 + l.lengths[0]!.y2) / 2}) rotate(-90)" text-anchor="middle">
    {t.bladeToFoot} {label(l.lengths[0]!.dim)}
  </text>
  <text transform="translate({l.lengths[1]!.x - 4} {(l.lengths[1]!.y1 + l.lengths[1]!.y2) / 2}) rotate(-90)" text-anchor="middle">
    {t.plugToFoot} {label(l.lengths[1]!.dim)}
  </text>

  <!-- Windway and window, right of the tube. -->
  <path class="thin" d="M{right} {l.mouth.windway.y1} H{mouthX + 6} M{right} {l.plugY} H{mouthX + 6} M{right} {l.bladeY} H{mouthX + 6}" />
  <path class="thin" d="M{l.window.x + l.window.width} {l.mouth.window.y1} H{right}" />
  {@render vertical(l.mouth.windway)}
  {@render vertical(l.mouth.window)}
  <text x={mouthX + 8} y={(l.mouth.windway.y1 + l.mouth.windway.y2) / 2 - 4}>{t.windwayShort} {label(l.mouth.windway.dim)}</text>
  <text x={mouthX + 8} y={l.bladeY + 14}>{t.windowLengthShort} {label(l.mouth.window.dim)}</text>
  <text x={mouthX + 8} y={l.bladeY + 28}>0 = {t.blade}</text>

  <!-- Diameters, under the foot. -->
  <path
    class="thin"
    d="M{left} {l.footY} V{l.footY + 52} M{right} {l.footY} V{l.footY + 52}
      M{l.axis - l.innerRadius} {l.footY} V{l.footY + 28} M{l.axis + l.innerRadius} {l.footY} V{l.footY + 28}
      M{l.axis - l.innerRadius} {l.footY + 22} H{right + 14}
      M{left} {l.footY + 46} H{right + 14}"
  />
  {@render arrow(l.axis - l.innerRadius, l.footY + 22, 180)}
  {@render arrow(l.axis + l.innerRadius, l.footY + 22, 0)}
  {@render arrow(left, l.footY + 46, 180)}
  {@render arrow(right, l.footY + 46, 0)}
  <text x={right + 18} y={l.footY + 26}>{t.boreShort} Ø {label(whistle.innerDiameter)}</text>
  <text x={right + 18} y={l.footY + 50}>{t.outerShort} Ø {label(whistle.outerDiameter)}</text>

  <text x="4" y={l.footY + 76}>{t.plugAt} {label(l.plug)}</text>
  {#if legend}<text class="print-only" x="4" y={l.height - 8}>{legend}</text>{/if}
</svg>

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
  .thin {
    fill: none;
    stroke: var(--ink);
  }
  .tube {
    stroke-width: 1.6;
  }
  .cut {
    stroke-width: 1.2;
    fill: var(--cut);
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
  @media print {
    svg {
      width: auto;
      max-width: 100%;
      height: 255mm;
    }
    text {
      stroke: none;
    }
  }
</style>
