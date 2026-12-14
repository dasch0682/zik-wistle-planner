<!-- Plate "window and windway": top view and cross-section. Every dimension comes from the model. SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import type { Dim, WhistleDimensions } from '../../engine/design/whistle.ts';
  import { formatNumber, type Messages } from '../i18n.ts';
  import { originLegend, withMark } from '../marks.ts';
  import { layoutWindow } from './windowLayout.ts';

  let { whistle, t }: { whistle: WhistleDimensions; t: Messages } = $props();

  const l = $derived(layoutWindow(whistle));
  const top = $derived(l.top);
  const s = $derived(l.section);

  function label(dim: Dim): string {
    return withMark(formatNumber(dim.value, t.locale), dim, t);
  }
  const caveats = $derived([whistle.windowLength, whistle.windowWidth].flatMap((d) => (d.caveat ? [t.caveats[d.caveat]] : [])));
  const legend = $derived(
    originLegend(
      [
      whistle.windowLength,
      whistle.windowWidth,
      whistle.windowHeight,
      whistle.windwayHeight,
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

<svg viewBox="0 0 {l.width} {l.height}" role="img" aria-label={t.windowTitle}>
  <text x="4" y="14" class="head">{t.topView}</text>
  <rect class="tube" {...top.outer} />
  <rect class="cut" {...top.window} />
  <path class="axis" d="M{top.outer.x} {top.axisY} H{top.outer.x + top.outer.width}" />
  <path class="blade" d="M{top.bladeX} {top.window.y} V{top.window.y + top.window.height}" />
  <path class="hidden" d="M{top.plugX} {top.outer.y} V{top.outer.y + top.outer.height}" />
  <text x={top.plugX + 3} y={top.outer.y + top.outer.height - 6}>{t.plugFace}</text>
  <text x={top.bladeX + 4} y={top.outer.y + top.outer.height - 22}>0 = {t.blade}</text>

  <!-- Window length, above. -->
  <path class="thin" d="M{top.length.x1} {top.window.y} V{top.length.y - 6} M{top.length.x2} {top.window.y} V{top.length.y - 6}" />
  <path class="thin" d="M{top.length.x1} {top.length.y} H{top.length.x2}" />
  {@render arrow(top.length.x1, top.length.y, 180)}
  {@render arrow(top.length.x2, top.length.y, 0)}
  <text x={top.length.x1 - 6} y={top.length.y - 6} text-anchor="end">{t.windowLengthShort} {label(top.length.dim)}</text>

  <!-- Window width, right. -->
  <path class="thin" d="M{top.bladeX} {top.widthDim.y1} H{top.widthDim.x + 6} M{top.bladeX} {top.widthDim.y2} H{top.widthDim.x + 6} M{top.widthDim.x} {top.widthDim.y1} V{top.widthDim.y2}" />
  {@render arrow(top.widthDim.x, top.widthDim.y1, -90)}
  {@render arrow(top.widthDim.x, top.widthDim.y2, 90)}
  <text transform="translate({top.widthDim.x - 4} {top.axisY}) rotate(-90)" text-anchor="middle">{t.windowWidthShort} {label(top.widthDim.dim)}</text>

  <!-- Cross-section through the windway. -->
  <text x="4" y={s.cy - s.outerRadius - 20} class="head">{t.crossSection}</text>
  <circle class="tube" cx={s.cx} cy={s.cy} r={s.outerRadius} />
  <circle class="tube" cx={s.cx} cy={s.cy} r={s.innerRadius} />
  <rect class="cut dashed" x={s.windway.x1} y={s.windway.y} width={s.windway.x2 - s.windway.x1} height={s.windway.height} />
  <text x={s.cx} y={s.cy - s.innerRadius + s.windway.height + 34} text-anchor="middle">{t.windwayWidthNotModelled}</text>
  <path class="thin" d="M{s.windwayHeight.x} {s.windwayHeight.y1} V{s.windwayHeight.y2} M{s.windway.x2} {s.windwayHeight.y1} H{s.windwayHeight.x + 6} M{s.windway.x2} {s.windwayHeight.y2} H{s.windwayHeight.x + 6}" />
  {@render arrow(s.windwayHeight.x, s.windwayHeight.y1, -90)}
  {@render arrow(s.windwayHeight.x, s.windwayHeight.y2, 90)}
  <text x={s.windwayHeight.x + 8} y={s.windwayHeight.y2 + 14}>{t.windwayHeightShort} {label(s.windwayHeight.dim)}</text>

  {#each [s.inner, s.outer] as d, i (i)}
    <path class="thin" d="M{d.x1} {d.y} H{d.x2} M{d.x1} {d.y - 6} V{d.y + 6} M{d.x2} {d.y - 6} V{d.y + 6}" />
    {@render arrow(d.x1, d.y, 180)}
    {@render arrow(d.x2, d.y, 0)}
    <text x={s.cx} y={d.y - 4} text-anchor="middle">Ø {i === 0 ? t.boreShort : t.outerShort} {label(d.dim)}</text>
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
  .dashed {
    stroke-dasharray: 4 3;
  }
  .blade {
    stroke-width: 3;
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
