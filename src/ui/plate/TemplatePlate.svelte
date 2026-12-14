<!-- 1:1 template on A4 pages. Units are real millimetres. SPDX-License-Identifier: GPL-3.0-or-later -->
<!-- Modified 2026-12-14: paper thickness note on the printed first page (phase 7 review). -->
<script lang="ts">
  import type { Dim, WhistleDimensions } from '../../engine/design/whistle.ts';
  import { formatNumber, type Messages } from '../i18n.ts';
  import { originLegend, withMark } from '../marks.ts';
  import {
    AREA_HEIGHT,
    AREA_TOP,
    layoutTemplate,
    PAGE_HEIGHT,
    PAGE_WIDTH,
    RULER,
    RULER_LENGTH,
  } from './templateLayout.ts';

  let { whistle, t }: { whistle: WhistleDimensions; t: Messages } = $props();

  const l = $derived(layoutTemplate(whistle));
  const left = $derived(l.strip.x);
  const right = $derived(l.strip.x + l.strip.width);
  const TICK = { mm: 1.2, five: 2.2, ten: 4 };
  // Both "*" marks share one footnote block: one line per distinct reservation.
  const footnotes = $derived([...new Set([l.window.length, l.window.width].flatMap((d) => (d.caveat ? [t.caveats[d.caveat]] : [])))]);
  const rulerTicks = Array.from({ length: RULER_LENGTH + 1 }, (_, mm) => mm);

  const num = (v: number): string => formatNumber(v, t.locale);
  /** Value in mm, followed by its mark when the origin is flagged. */
  const label = (dim: Dim, decimals?: number): string =>
    withMark(formatNumber(dim.value, t.locale, decimals), dim, t);
  const legend = $derived(
    originLegend(
      [
        whistle.length,
        whistle.windowLength,
        whistle.windowWidth,
        whistle.outerDiameter,
        ...whistle.holes.flatMap((h) => [h.position, h.diameter]),
      ],
      t,
    ),
  );
</script>

<div class="sheets">
  {#each l.pages as p (p.number)}
    <svg
      class="sheet"
      width="{PAGE_WIDTH}mm"
      height="{PAGE_HEIGHT}mm"
      viewBox="0 0 {PAGE_WIDTH} {PAGE_HEIGHT}"
      role="img"
      aria-label="{t.templateTitle} · {t.templatePage(p.number, p.count)}"
    >
      <defs>
        <clipPath id="area-{p.number}"><rect x="0" y={AREA_TOP} width={PAGE_WIDTH} height={AREA_HEIGHT} /></clipPath>
      </defs>

      <!-- Header: complete on the first page, one reminder line on the others. -->
      {#if p.number === 1}
        <text class="head" x="10" y="14">{t.templateTitle} · {t.templatePage(p.number, p.count)}</text>
        <text x="10" y="19">{t.templateInstruction}</text>
        <text x="10" y="23">{t.templateAssembly(p.count, num(l.overlap))}</text>
        <text x="10" y="27">{#if legend}<tspan class="print-only">{`${legend} · `}</tspan>{/if}{t.templateFromBlade}<tspan class="print-only">{` · ${t.templatePaperNote}`}</tspan></text>
        <text x={l.strip.axisX} y="32" text-anchor="middle">
          {t.templateWrap(label(l.outerDiameter), `${label(l.perimeter, 1)}`)}
        </text>
        <path class="thin" d="M{left} 34.5 H{right} M{left} 33 V36 M{right} 33 V36" />
        {#if !l.fits}<text class="head" x="10" y="36">{t.templateNoFit}</text>{/if}
      {:else}
        <text class="head" x="10" y="14">100 % · {t.templateCheck} · {t.templatePage(p.number, p.count)}</text>
      {/if}

      <g clip-path="url(#area-{p.number})">
        <!-- Zones shared with the neighbouring pages. -->
        {#each [p.overlapTop, p.overlapBottom] as zone, i (i)}
          {#if zone}<rect class="overlap" x="0" y={zone.y} width={PAGE_WIDTH} height={zone.height} />{/if}
        {/each}

        <!-- Band: the outer surface unrolled. -->
        <rect class="band" x={left} y={p.top} width={l.strip.width} height={p.bottom - p.top} />
        <path class="axis" d="M{l.strip.axisX} {p.top} V{p.bottom}" />

        {#if p.window}
          <rect class="cut" x={l.strip.axisX - l.window.width.value / 2} y={p.window.y} width={l.window.width.value} height={p.window.height} />
        {/if}
        {#if p.bladeY !== null}
          <path class="blade" d="M{left} {p.bladeY} H{right}" />
        {/if}
        {#if p.footY !== null}
          <path class="foot" d="M{left} {p.footY} H{right}" />
        {/if}

        {#each p.holes as h (h.number)}
          <circle class="cut" cx={l.strip.axisX} cy={h.y} r={h.radius} />
          <path class="thin" d="M{l.strip.axisX - 2} {h.y} h4 M{l.strip.axisX} {h.y - 2} v4" />
          {#if h.centreHere}
            <path class="thin dotted" d="M{l.strip.axisX + h.radius} {h.y} H{right + 3}" />
          {/if}
        {/each}

        <!-- Graduations along both edges, from the blade. -->
        {#each p.ticks as tick (tick.mm)}
          <path class="tick" d="M{left - TICK[tick.size]} {tick.y} H{left} M{right} {tick.y} h{TICK[tick.size]}" />
          {#if tick.label}
            <text class="tiny" x={left - 5} y={tick.y + 1} text-anchor="end">{num(tick.mm)}</text>
          {/if}
        {/each}
      </g>

      <!-- Join marks, from the blade (computed). -->
      {#each p.joins as j (j.direction)}
        <path class="join" d="M{left - 12} {j.y} H{PAGE_WIDTH - 10}" />
        <text class="tiny" x={PAGE_WIDTH - 10} y={j.y - 1} text-anchor="end">
          {j.direction === 'next' ? t.templateJoinNext(j.page) : t.templateJoinPrevious(j.page)} · {num(j.mm)}
        </text>
      {/each}
      <!-- Labels (dimensions from the blade). -->
      {#if p.bladeY !== null}
        <text class="head" x={right + 4} y={p.bladeY + 1}>{t.blade} 0</text>
      {/if}
      {#if p.window}
        <text x={right + 4} y={p.window.y - 3.5}>{t.templateWindow} {num(-l.window.length.value)} → 0</text>
        <text x={right + 4} y={p.window.y + 0.5}>{t.labels.windowLength} {label(l.window.length)}{l.window.length.caveat ? ' *' : ''}</text>
        <text x={right + 4} y={p.window.y + 4.5}>{t.labels.windowWidth} {label(l.window.width)}{l.window.width.caveat ? ' *' : ''}</text>
      {/if}
      {#if p.footY !== null}
        <text class="head" x={right + 4} y={p.footY + 1}>{t.footLabel} {label(l.foot)}</text>
      {/if}
      {#each p.holes as h (h.number)}
        {#if h.centreHere}
          <text class="head" x={right + 4} y={h.y - 0.5}>{t.hole} {h.number} · {label(h.position)}</text>
          <text x={right + 4} y={h.y + 3.5}>Ø {label(h.diameter)}</text>
        {/if}
      {/each}

      <text class="tiny" x={l.strip.axisX} y={AREA_TOP + AREA_HEIGHT + 4} text-anchor="middle">{t.templateAxis}</text>

      {#if p.number === 1}
        {#each footnotes as note, i (note)}
          <text class="tiny print-only" x="10" y={AREA_TOP + AREA_HEIGHT + 7.5 + 3 * i}>* {note}</text>
        {/each}
      {/if}

      <!-- 100 mm ruler: check it after printing. -->
      <g>
        <path class="rule" d="M{RULER.x} {RULER.y} H{RULER.x + RULER_LENGTH}" />
        {#each rulerTicks as mm (mm)}
          {@const size = mm % 10 === 0 ? 4 : mm % 5 === 0 ? 2.5 : 1.5}
          <path class="rule" d="M{RULER.x + mm} {RULER.y} v{-size}" />
          {#if mm % 10 === 0}
            <text class="tiny" x={RULER.x + mm} y={RULER.y + 4} text-anchor="middle">{mm}</text>
          {/if}
        {/each}
        <text class="head" x={RULER.x + RULER_LENGTH / 2} y={RULER.y - 6} text-anchor="middle">{t.templateCheck}</text>
      </g>
    </svg>
  {/each}
</div>

<style>
  .sheets {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
  .sheet {
    /* Preview: reduced on screen. Print rules below restore real size. */
    width: min(100%, 22rem);
    height: auto;
    background: var(--paper);
    border: 1px solid var(--rule);
    font-size: 2.8px;
    fill: var(--ink);
    stroke-linecap: butt;
  }
  .band,
  .cut,
  .overlap,
  .axis,
  .blade,
  .foot,
  .thin,
  .tick,
  .join,
  .rule {
    fill: none;
    stroke: var(--ink);
    stroke-width: 0.25;
  }
  .band {
    stroke-width: 0.35;
  }
  .overlap {
    fill: var(--cut);
    stroke: none;
    opacity: 0.6;
  }
  .cut {
    fill: var(--cut);
    stroke-width: 0.35;
  }
  .blade {
    stroke-width: 0.6;
  }
  .foot {
    stroke-width: 0.5;
    stroke-dasharray: 2 1;
  }
  .axis {
    stroke-width: 0.15;
    stroke-dasharray: 3 1 0.6 1;
  }
  .dotted {
    stroke-dasharray: 0.6 0.8;
  }
  .join {
    stroke-width: 0.2;
    stroke-dasharray: 4 1.5;
  }
  .rule {
    stroke-width: 0.2;
  }
  .head {
    font-weight: bold;
  }
  .tiny {
    font-size: 2.4px;
  }
  text {
    /* Paper-coloured halo, so that lines never strike through a label. */
    paint-order: stroke;
    stroke: var(--paper);
    stroke-width: 0.8px;
  }

  /* On screen a single thumbnail is enough; every page is printed. */
  @media screen {
    .sheet ~ .sheet {
      display: none;
    }
  }

  @media print {
    .sheets {
      display: block;
    }
    .sheet {
      display: block;
      width: 210mm;
      height: 297mm;
      border: 0;
      page: template;
      break-after: page;
      break-inside: avoid;
    }
    .sheet:last-child {
      break-after: auto;
    }
  }
  @page template {
    size: A4 portrait;
    margin: 0;
  }
</style>
