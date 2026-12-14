<!-- Plate "cuts and drilling by step". Every dimension comes from the model. SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import type { Dim, WhistleDimensions } from '../../engine/design/whistle.ts';
  import { formatNumber, type Messages } from '../i18n.ts';
  import { originLegend, withMark } from '../marks.ts';
  import { layoutSteps, type HDim } from './stepsLayout.ts';

  let { whistle, t }: { whistle: WhistleDimensions; t: Messages } = $props();

  const l = $derived(layoutSteps(whistle));

  function label(dim: Dim): string {
    return withMark(formatNumber(dim.value, t.locale), dim, t);
  }
  const legend = $derived(
    originLegend(
      [
      whistle.length,
      whistle.windowLength,
      whistle.windowWidth,
      whistle.windowHeight,
      whistle.plugRecess,
      ...whistle.holes.flatMap((h) => [h.position, h.diameter]),
    ],
      t,
    ),
  );
</script>

{#snippet arrow(x: number, y: number, angle: number)}
  <path class="arrow" d="M0 0 L-7 -2.6 L-7 2.6 Z" transform="translate({x} {y}) rotate({angle})" />
{/snippet}

{#snippet hdim(d: HDim, text: string, anchor: 'start' | 'middle' | 'end', textX: number)}
  <path class="thin" d="M{d.x1} {d.y - 6} V{d.y + 6} M{d.x2} {d.y - 6} V{d.y + 6} M{d.x1} {d.y} H{d.x2}" />
  {@render arrow(d.x1, d.y, d.x1 <= d.x2 ? 180 : 0)}
  {@render arrow(d.x2, d.y, d.x1 <= d.x2 ? 0 : 180)}
  <text x={textX} y={d.y - 5} text-anchor={anchor}>{text}</text>
{/snippet}

<svg viewBox="0 0 {l.width} {l.height}" role="img" aria-label={t.stepsTitle}>
  <!-- Step 1: cut the tube to length. -->
  <text x="4" y={l.cut.titleY} class="head">1 · {t.stepCut}</text>
  <path class="stub" d="M{l.cut.tube.x} {l.cut.tube.y} H{l.cut.tube.x + 6} M{l.cut.tube.x} {l.cut.tube.y + l.cut.tube.height} H{l.cut.tube.x + 6}" />
  <rect class="tube" x={l.cut.tube.x + 6} y={l.cut.tube.y} width={l.cut.tube.width - 6} height={l.cut.tube.height} />
  <path class="cutline" d="M{l.cut.footX} {l.cut.tube.y - 4} V{l.cut.tube.y + l.cut.tube.height + 6}" />
  <path class="blade" d="M{l.cut.bladeX} {l.cut.tube.y - 4} V{l.cut.tube.y + l.cut.tube.height}" />
  <text x={l.cut.bladeX} y={l.cut.tube.y - 8}>0 = {t.blade}</text>
  <text x={l.cut.footX} y={l.cut.tube.y - 8} text-anchor="end">{t.footLabel}</text>
  <path class="thin" d="M{l.cut.footX} {l.cut.tube.y + l.cut.tube.height} V{l.cut.total.y + 6} M{l.cut.bladeX} {l.cut.tube.y + l.cut.tube.height} V{l.cut.total.y + 6}" />
  {@render hdim(l.cut.total, `${t.bladeToFoot} ${label(l.cut.total.dim)}`, 'middle', (l.cut.total.x1 + l.cut.total.x2) / 2)}
  <text x="4" y={l.cut.beakNoteY}>{t.stepBeakNotModelled}</text>

  <!-- Step 2: cut the window. -->
  <text x="4" y={l.window.titleY} class="head">2 · {t.stepWindow}</text>
  <rect class="tube" {...l.window.tube} />
  <rect class="cut" {...l.window.window} />
  <path class="blade" d="M{l.window.bladeX} {l.window.window.y} V{l.window.window.y + l.window.window.height}" />
  <path class="axis" d="M{l.window.tube.x} {l.window.axisY} H{l.window.tube.x + l.window.tube.width}" />
  <text x={l.window.bladeX + 4} y={l.window.tube.y + l.window.tube.height - 6}>0 = {t.blade}</text>
  <path class="thin" d="M{l.window.length.x1} {l.window.window.y} V{l.window.length.y - 6} M{l.window.length.x2} {l.window.window.y} V{l.window.length.y - 6}" />
  {@render hdim(l.window.length, `${t.windowLengthShort} ${label(l.window.length.dim)}`, 'end', l.window.length.x2 - 8)}
  <path class="thin" d="M{l.window.bladeX} {l.window.widthDim.y1} H{l.window.widthDim.x + 6} M{l.window.bladeX} {l.window.widthDim.y2} H{l.window.widthDim.x + 6} M{l.window.widthDim.x} {l.window.widthDim.y1} V{l.window.widthDim.y2}" />
  {@render arrow(l.window.widthDim.x, l.window.widthDim.y1, -90)}
  {@render arrow(l.window.widthDim.x, l.window.widthDim.y2, 90)}
  <text transform="translate({l.window.widthDim.x - 4} {l.window.axisY}) rotate(-90)" text-anchor="middle">{t.windowWidthShort} {label(l.window.widthDim.dim)}</text>

  <!-- Step 3: place the plug. -->
  <text x="4" y={l.plug.titleY} class="head">3 · {t.stepPlug}</text>
  <rect class="tube" {...l.plug.tube} />
  <path class="hidden" d="M{l.plug.tube.x} {l.plug.axisY - l.plug.innerRadius} H{l.plug.tube.x + l.plug.tube.width} M{l.plug.tube.x} {l.plug.axisY + l.plug.innerRadius} H{l.plug.tube.x + l.plug.tube.width}" />
  <rect class="cut" {...l.plug.window} />
  <rect class="cut dashed" {...l.plug.plugBody} />
  <path class="blade" d="M{l.plug.plugX} {l.plug.axisY - l.plug.innerRadius} V{l.plug.axisY + l.plug.innerRadius}" />
  <path class="thin" d="M{l.plug.bladeX} {l.plug.tube.y + l.plug.tube.height} V{l.plug.fromBlade.y + 6} M{l.plug.plugX} {l.plug.tube.y + l.plug.tube.height} V{l.plug.fromBlade.y + 6}" />
  {@render hdim(l.plug.fromBlade, '', 'start', 0)}
  <text x="4" y={l.plug.fromBlade.y + 18}>{t.plugFace} {label(l.plug.fromBlade.dim)}</text>
  <text x={l.plug.bladeX + 4} y={l.plug.tube.y - 4}>0 = {t.blade}</text>
  <text x="4" y={l.plug.textY}>{t.plugRecessShort} {label(l.plug.recess)} · {t.plugBodyNotModelled}</text>

  <!-- Step 4: drill the holes, from the blade towards the foot. -->
  <text x="4" y={l.holes.titleY} class="head">4 · {t.stepHoles}</text>
  <rect class="tube" {...l.holes.tube} />
  <rect class="cut" {...l.holes.window} />
  <path class="blade" d="M{l.holes.bladeX} {l.holes.tube.y - 3} V{l.holes.tube.y + l.holes.tube.height}" />
  <text x={l.holes.bladeX} y={l.holes.tube.y - 7}>0 = {t.blade}</text>
  {#each l.holes.holes as h (h.number)}
    <circle class="cut" cx={h.x} cy={l.holes.axisY} r={h.radius} />
    <path class="thin" d="M{h.x} {l.holes.axisY + h.radius} V{h.position.y}" />
    <path class="thin" d="M{h.position.x1} {h.position.y - 6} V{h.position.y + 6} M{h.x} {h.position.y - 6} V{h.position.y + 6} M{h.position.x1} {h.position.y} H{h.x}" />
    {@render arrow(h.position.x2, h.position.y, 0)}
    <text x={h.x - 6} y={h.position.y - 5} text-anchor="end">{h.number} · {label(h.position.dim)} · Ø {label(h.diameter)}</text>
  {/each}
  <path class="thin" d="M{l.holes.bladeX} {l.holes.tube.y + l.holes.tube.height} V{l.holes.holes.at(-1)?.position.y ?? 0}" />

  {#if legend}<text class="print-only" x="4" y={l.legendY}>{legend}</text>{/if}
</svg>
<p class="caveats">{t.stepsHoleOrder}</p>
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
  .hidden,
  .axis,
  .blade,
  .thin,
  .stub,
  .cutline {
    fill: none;
    stroke: var(--ink);
  }
  .tube {
    stroke-width: 1.6;
  }
  .stub {
    stroke-width: 1.6;
    stroke-dasharray: 3 2;
  }
  .cut {
    stroke-width: 1.2;
    fill: var(--cut);
  }
  .dashed {
    stroke-dasharray: 4 3;
  }
  .blade,
  .cutline {
    stroke-width: 3;
  }
  .cutline {
    stroke-width: 2;
    stroke-dasharray: 5 3;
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
  .head {
    font-weight: bold;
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
