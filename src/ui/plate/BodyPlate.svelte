<!-- Plate "body and holes". Every dimension comes from the model. SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import { plugPosition, type Dim, type WhistleDimensions } from '../../engine/design/whistle.ts';
  import { formatNumber, type Messages } from '../i18n.ts';
  import { originLegend, withMark } from '../marks.ts';
  import { layoutBody } from './bodyLayout.ts';

  let { whistle, t }: { whistle: WhistleDimensions; t: Messages } = $props();

  const l = $derived(layoutBody(whistle));
  const plug = $derived(plugPosition(whistle));
  const left = $derived(l.axis - l.outerRadius);
  const right = $derived(l.axis + l.outerRadius);
  const labelX = $derived(Math.max(right, l.axis + 20) + 34);
  const widthDimY = $derived(l.plugY - 28);

  /** Value, followed by its mark when the origin is flagged. */
  function label(dim: Dim): string {
    return withMark(formatNumber(dim.value, t.locale), dim, t);
  }
  const legend = $derived(
    originLegend(
      [
      whistle.length,
      whistle.windowLength,
      whistle.windowWidth,
      whistle.innerDiameter,
      whistle.outerDiameter,
      ...whistle.holes.flatMap((h) => [h.position, h.diameter]),
    ],
      t,
    ),
  );
</script>

{#snippet arrow(x: number, y: number, angle: number)}
  <path class="arrow" d="M0 0 L-7 -2.6 L-7 2.6 Z" transform="translate({x} {y}) rotate({angle})" />
{/snippet}

<svg viewBox="0 0 {l.width} {l.height}" role="img" aria-label={t.plateTitle}>
  <!-- Tube: the beak above the plug is not modelled, shown as a broken stub. -->
  <path class="stub" d="M{left} {l.plugY} V{l.plugY - 16} M{right} {l.plugY} V{l.plugY - 16}" />
  <rect class="tube" x={left} y={l.plugY} width={2 * l.outerRadius} height={l.footY - l.plugY} />
  <path
    class="hidden"
    d="M{l.axis - l.innerRadius} {l.plugY} V{l.footY} M{l.axis + l.innerRadius} {l.plugY} V{l.footY}"
  />
  <path class="axis" d="M{l.axis} {l.plugY - 8} V{l.footY + 8}" />
  <rect class="cut" {...l.window} />
  <path class="blade" d="M{l.window.x} {l.bladeY} h{l.window.width}" />

  <!-- Dimensions from the blade. -->
  <path class="thin" d="M{(l.fromBlade[l.fromBlade.length - 1]?.x ?? left) - 8} {l.bladeY} H{l.window.x}" />
  <circle class="arrow" cx={l.axis} cy={l.bladeY} r="2.6" />
  <text x="4" y={l.bladeY - 6}>0 = {t.blade}</text>
  {#each l.fromBlade as d (d.x)}
    <path class="thin" d="M{d.x - 6} {d.y} H{l.axis}" />
    <path class="thin" d="M{d.x} {l.bladeY} V{d.y}" />
    {@render arrow(d.x, d.y, 90)}
    <text transform="translate({d.x - 3} {d.y - 10}) rotate(-90)">{label(d.dim)}</text>
  {/each}

  <!-- Holes. -->
  {#each l.holes as hole (hole.number)}
    <circle class="cut" cx={l.axis} cy={hole.y} r={hole.radius} />
    <path
      class="thin"
      d="M{l.axis + hole.radius * 0.7} {hole.y - hole.radius * 0.7} L{labelX - 14} {hole.labelY} H{labelX - 3}"
    />
    <text x={labelX} y={hole.labelY + 4}>{t.hole} {hole.number}</text>
    <text x={labelX} y={hole.labelY + 18}>Ø {label(hole.diameter)}</text>
  {/each}

  <!-- Window width, above the plug. -->
  <path
    class="thin"
    d="M{l.window.x} {l.window.y} V{widthDimY - 5} M{l.window.x + l.window.width} {l.window.y} V{widthDimY - 5}
      M{l.window.x - 12} {widthDimY} H{l.window.x + l.window.width + 12}"
  />
  {@render arrow(l.window.x, widthDimY, 0)}
  {@render arrow(l.window.x + l.window.width, widthDimY, 180)}
  <text text-anchor="middle" x={l.axis} y={widthDimY - 8}>{t.windowWidthShort} {label(whistle.windowWidth)}</text>

  <!-- Window length, right of the tube. -->
  <path
    class="thin"
    d="M{l.window.x + l.window.width} {l.window.y} H{right + 18} M{l.window.x + l.window.width} {l.bladeY} H{right + 18}
      M{right + 12} {l.window.y - 12} V{l.bladeY + 12}"
  />
  {@render arrow(right + 12, l.window.y, 90)}
  {@render arrow(right + 12, l.bladeY, -90)}
  <text x={right + 22} y={(l.window.y + l.bladeY) / 2 + 4}>{t.windowLengthShort} {label(whistle.windowLength)}</text>

  <!-- Diameters, under the foot. -->
  <path
    class="thin"
    d="M{left} {l.footY} V{l.footY + 56} M{right} {l.footY} V{l.footY + 56}
      M{l.axis - l.innerRadius} {l.footY} V{l.footY + 30} M{l.axis + l.innerRadius} {l.footY} V{l.footY + 30}
      M{l.axis - l.innerRadius} {l.footY + 24} H{right + 16}
      M{left} {l.footY + 50} H{right + 16}"
  />
  {@render arrow(l.axis - l.innerRadius, l.footY + 24, 180)}
  {@render arrow(l.axis + l.innerRadius, l.footY + 24, 0)}
  {@render arrow(left, l.footY + 50, 180)}
  {@render arrow(right, l.footY + 50, 0)}
  <text x={right + 20} y={l.footY + 28}>{t.boreShort} Ø {label(whistle.innerDiameter)}</text>
  <text x={right + 20} y={l.footY + 54}>{t.outerShort} Ø {label(whistle.outerDiameter)}</text>

  <text x="4" y={l.footY + 28}>{t.plugToFoot}</text>
  <text x="4" y={l.footY + 44}>{label(l.total)}</text>
  <text x="4" y={l.footY + 60}>{t.plugAt} {label(plug)}</text>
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
    stroke-width: 1.4;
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
