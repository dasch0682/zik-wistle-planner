<!-- Hole optimization: mode, bounds, run in a Web Worker, result, apply and undo. SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Design } from '../engine/design/design.ts';
  import { defaultHoleBounds, type HoleOptimizerMode, type OptimizeHolesResult } from '../engine/design/optimize.ts';
  import type { Air } from '../engine/design/provisional.ts';
  import { boundsForStart } from '../engine/design/scaledStart.ts';
  import type { Progress } from '../engine/design/study.ts';
  import { toDesign, type Dim, type WhistleDimensions } from '../engine/design/whistle.ts';
  import type { WhistleBoundProfile, WhistleBounds } from '../engine/optimization/whistleDefaults.ts';
  import { describeEngineError, formatNumber, type EngineErrorInfo, type Messages } from './i18n.ts';
  import type { OptimizeReply, OptimizeRequest } from './optimizeWorker.ts';
  import type { EditableNote } from './TuningTable.svelte';

  let {
    whistle,
    tuning,
    air,
    blowingLevel,
    valid,
    t,
    onchange,
    mode = $bindable('both'),
    bounds = $bindable({ lowerBound: [], upperBound: [] }),
    loadToken = 0,
    profile = 'lowWhistle',
  }: {
    whistle: WhistleDimensions;
    tuning: EditableNote[];
    air: Air;
    blowingLevel: number;
    valid: boolean;
    t: Messages;
    /** Called after the dimensions were replaced, so that the fields show the new values. */
    onchange: () => void;
    /** Mode and bounds live in the page so that the project file can save and restore them. */
    mode?: HoleOptimizerMode;
    bounds?: WhistleBounds;
    /** Changes when a project was loaded: the bound fields are re-created. */
    loadToken?: number;
    /** Bound profile of the opened project (the page keeps the bounds in step with the number of holes). */
    profile?: WhistleBoundProfile;
  } = $props();

  const MODES: readonly HoleOptimizerMode[] = ['size', 'position', 'both'];
  const ROUND = 100; // applied values are rounded to 0.01 mm
  const UNCHANGED = 1e-9; // mm: below this, the optimizer did not change a value (float noise only)

  type State = 'idle' | 'running' | 'stopped' | 'failed' | 'invalid';
  interface Snapshot {
    length: Dim;
    holes: { position: Dim; diameter: Dim }[];
  }

  const holeCount = $derived(whistle.holes.length);
  let boundsVersion = $state(0);
  let status = $state<State>('idle');
  let progress = $state<Progress | null>(null);
  let result = $state<OptimizeHolesResult | null>(null);
  let resultKey = $state('');
  let errorInfo = $state<EngineErrorInfo>({ message: '' });
  let previous = $state<Snapshot | null>(null);
  let applied = $state(false);
  let worker: Worker | null = null;

  /** Puts the bounds of the profile back and re-creates the fields (mode change, "default" button). */
  function resetBounds(): void {
    bounds = boundsForStart(defaultHoleBounds(mode, holeCount, profile), mode, whistle);
    boundsVersion += 1;
  }

  /** Number of bounds the mode needs (size: n, position: n + 1, both: 2n + 1). */
  const expectedCount = (m: HoleOptimizerMode, n: number): number => (m === 'size' ? n : m === 'position' ? n + 1 : 2 * n + 1);
  const expected = $derived(expectedCount(mode, holeCount));
  const boundsOk = $derived(
    bounds.lowerBound.length === expected &&
      bounds.upperBound.length === expected &&
      bounds.lowerBound.every((lo, i) => Number.isFinite(lo) && Number.isFinite(bounds.upperBound[i]) && lo < bounds.upperBound[i]!),
  );

  /** Row labels, in the order of the bound arrays of the mode. */
  const rows = $derived.by((): string[] => {
    const n = holeCount;
    const gaps = Array.from({ length: n }, (_, i) => t.boundGap(i + 1, i === n - 1));
    const diameters = Array.from({ length: n }, (_, i) => t.boundDiameter(i + 1));
    if (mode === 'size') return diameters;
    if (mode === 'position') return [t.boundLength, ...gaps];
    return [t.boundLength, ...gaps, ...diameters];
  });

  const request = (): OptimizeRequest => ({
    design: $state.snapshot(toDesign(whistle, tuning)) as Design,
    mode,
    bounds: $state.snapshot(bounds) as WhistleBounds,
    air: $state.snapshot(air) as Air,
    blowingLevel,
  });
  /** Everything the result depends on; a change makes it stale. */
  // fmin/fmax are left out for notes with a target frequency: the optimization only reads fmax
  // when the frequency is null (LinearVInstrumentTuner), so typing a calibration measure does not
  // make the result stale.
  const inputsKey = (): string => {
    const req = request();
    req.design = {
      ...req.design,
      tuning: req.design.tuning.map((n) => {
        if (n.frequency === null) return n;
        const { frequencyMin: _min, frequencyMax: _max, ...rest } = n;
        return rest;
      }),
    };
    return JSON.stringify(req);
  };
  const stale = $derived(result !== null && inputsKey() !== resultKey);

  function run(): void {
    stop();
    status = 'running';
    progress = null;
    result = null;
    applied = false;
    const req = request();
    const key = JSON.stringify(req);
    const w = new Worker(new URL('./optimizeWorker.ts', import.meta.url), { type: 'module' });
    worker = w;
    w.onmessage = (event: MessageEvent<OptimizeReply>) => {
      const m = event.data;
      if (m.type === 'progress') {
        progress = m.progress;
        return;
      }
      w.terminate();
      worker = null;
      if (m.type === 'done') {
        result = m.result;
        resultKey = key;
        status = 'idle';
      } else {
        status = m.invalid ? 'invalid' : 'failed';
        errorInfo = m;
      }
    };
    w.onerror = (event) => {
      w.terminate();
      worker = null;
      status = 'failed';
      errorInfo = { message: event.message };
    };
    w.postMessage(req);
  }

  /** Cancels by terminating the worker (decision E1, provisional): a new one is created at the next run. */
  function stop(): void {
    if (worker === null) return;
    worker.terminate();
    worker = null;
    status = 'stopped';
  }

  onDestroy(() => worker?.terminate());

  const copy = (d: Dim): Dim => ({ ...d });
  const rounded = (v: number): number => Math.round(v * ROUND) / ROUND;

  function apply(): void {
    if (result === null || !result.succeeded || stale) return;
    previous = {
      length: copy(whistle.length),
      holes: whistle.holes.map((h) => ({ position: copy(h.position), diameter: copy(h.diameter) })),
    };
    const design = result.design;
    const set = (dim: Dim, value: number): void => {
      // A value the optimizer left as it was (up to the mm to m round trip) is not touched,
      // so that its origin and its digits stay as the user entered them.
      if (Math.abs(value - dim.value) <= UNCHANGED) return;
      const v = rounded(value);
      if (v === dim.value) return;
      dim.value = v;
      dim.origin = 'calcul';
      delete dim.caveat;
    };
    set(whistle.length, design.bore[design.bore.length - 1]!.position);
    design.holes.forEach((h, i) => {
      set(whistle.holes[i]!.position, h.position);
      set(whistle.holes[i]!.diameter, h.diameter);
    });
    applied = true;
    onchange();
  }

  function undo(): void {
    if (previous === null) return;
    Object.assign(whistle.length, previous.length);
    previous.holes.forEach((h, i) => {
      Object.assign(whistle.holes[i]!.position, h.position);
      Object.assign(whistle.holes[i]!.diameter, h.diameter);
    });
    previous = null;
    applied = false;
    onchange();
  }

  const num = (v: number, d?: number): string => formatNumber(v, t.locale, d);

  const TOUCH = 0.01; // mm: a value within 0.01 mm of a bound counts as touching it (E4, provisional)
  /**
   * Values of the optimized design in the layout of the bounds (mm): bore length, gaps (hole to next
   * hole, last hole to foot, as in HolePositionObjectiveFunction.getGeometryPoint), diameters.
   * Only a re-reading of the result, nothing is optimized or rounded here.
   */
  function layoutValues(design: Design, m: HoleOptimizerMode): number[] {
    const end = design.bore[design.bore.length - 1]!.position;
    const pos = design.holes.map((h) => h.position);
    const gaps = pos.map((p, i) => (i === pos.length - 1 ? end : pos[i + 1]!) - p);
    const diameters = design.holes.map((h) => h.diameter);
    return m === 'size' ? diameters : m === 'position' ? [end, ...gaps] : [end, ...gaps, ...diameters];
  }
  /** Bounds touched by the result (lower or upper, within TOUCH). */
  const touched = $derived.by(() => {
    if (result === null || !result.succeeded || stale) return [];
    const values = layoutValues(result.design, mode);
    const found: { label: string; side: 'min' | 'max'; value: number; bound: number }[] = [];
    values.forEach((v, i) => {
      const lo = result!.bounds.lowerBound[i];
      const hi = result!.bounds.upperBound[i];
      const label = rows[i];
      if (lo === undefined || hi === undefined || label === undefined) return;
      if (Math.abs(v - hi) <= TOUCH) found.push({ label, side: 'max', value: v, bound: hi });
      else if (Math.abs(v - lo) <= TOUCH) found.push({ label, side: 'min', value: v, bound: lo });
    });
    return found;
  });
  const signed = (v: number | null): string =>
    v === null ? '–' : `${v > 0 ? '+' : ''}${formatNumber(v, t.locale, 0)}`;
</script>

<h3>{t.optimizeTitle}</h3>
<p>{t.optimizeIntro}</p>

<div class="settings">
  <label class="inline">
    {t.optimizeMode}
    <select
      bind:value={mode}
      disabled={status === 'running'}
      onchange={resetBounds}
    >
      {#each MODES as m (m)}<option value={m}>{t.optimizeModes[m]}</option>{/each}
    </select>
  </label>
</div>

<details>
  <summary>{t.boundsTitle}</summary>
  <p>{profile === 'java' ? t.boundsHelpJava : t.boundsHelp}</p>
  {#key `${boundsVersion}-${loadToken}`}
    <div class="scroll">
      <table class="bounds">
        <thead><tr><th></th><th>{t.boundMin}</th><th>{t.boundMax}</th></tr></thead>
        <tbody>
          {#each rows as label, i (i)}
            <tr>
              <th scope="row">{label}</th>
              {#each ['lowerBound', 'upperBound'] as const as side (side)}
                <td>
                  <input
                    type="number"
                    step="any"
                    inputmode="decimal"
                    value={bounds[side][i]}
                    aria-label="{label} · {side === 'lowerBound' ? t.boundMin : t.boundMax}"
                    disabled={status === 'running'}
                    onchange={(e) => {
                      // An empty or unreadable field keeps the last valid value (shown again).
                      const v = e.currentTarget.valueAsNumber;
                      if (Number.isFinite(v)) bounds[side][i] = v;
                      else e.currentTarget.value = String(bounds[side][i]);
                    }}
                  />
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/key}
  <p>
    <button
      type="button"
      onclick={resetBounds}
      disabled={status === 'running'}>{t.boundsDefault}</button
    >
  </p>
</details>
{#if bounds.lowerBound.length === expected && !boundsOk}<p class="error" role="alert">{t.boundsBad}</p>{/if}

<p class="actions">
  <button type="button" onclick={run} disabled={!valid || !boundsOk || status === 'running'}>{t.optimizeRun}</button>
  <button type="button" onclick={stop} disabled={status !== 'running'}>{t.optimizeStop}</button>
  {#if status === 'running'}
    <progress
      max={progress?.maxEvaluations ?? 1}
      value={progress?.evaluations ?? 0}
      aria-label={t.optimizeRunning(num(progress?.evaluations ?? 0), num(progress?.maxEvaluations ?? 0))}
    ></progress>
    <span role="status">{t.optimizeRunning(num(progress?.evaluations ?? 0), num(progress?.maxEvaluations ?? 0))}</span>
  {/if}
</p>
{#if status === 'running'}<p class="muted stop-note">{t.optimizeStopNote}</p>{/if}
{#if !valid}<p class="warning invalid-note">{t.optimizeInvalid}</p>{/if}
{#if status === 'stopped'}<p role="status">{t.optimizeStopped}</p>{/if}
{#if status === 'invalid'}<p class="error" role="alert">{t.optimizeInvalid} {describeEngineError(errorInfo, t)}</p>{/if}
{#if status === 'failed'}<p class="error" role="alert">{t.optimizeFailed} {describeEngineError(errorInfo, t)}</p>{/if}

{#if result !== null}
  <h4>{t.resultTitle}</h4>
  {#if !result.succeeded}
    <p class="warning">{t.optimizeNotConverged}</p>
  {/if}
  <dl>
    <dt>{t.normBefore}</dt><dd>{num(result.initialNorm, 1)}</dd>
    <dt>{t.normAfter}</dt><dd>{num(result.finalNorm, 1)}</dd>
    <dt>{t.evaluationsLabel}</dt><dd>{num(result.evaluations)}</dd>
  </dl>
  <p class="muted"><span class="norm-note">{t.normHelp}</span> {t.optimizeClamp}</p>
  <div class="scroll">
    <table class="result">
      <thead>
        <tr><th>{t.note}</th><th>{t.target}</th><th>{t.centsBefore}</th><th>{t.centsAfter}</th><th>{t.predictedAfter}</th></tr>
      </thead>
      <tbody>
        {#each result.after as n, i (i)}
          <tr>
            <th scope="row">{t.noteName(n.name)}</th>
            <td>{n.target === null ? '–' : num(n.target, 1)}</td>
            <td>{signed(result.before[i]?.cents ?? null)}</td>
            <td>{signed(n.cents)}</td>
            <td>{n.predicted === null ? '–' : num(n.predicted, 1)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if touched.length > 0}
    <ul class="warning bound-warnings" role="status">
      {#each touched as w (w.label + w.side)}
        <li>{t.boundTouched(w.label, w.side, num(w.value, 2), num(w.bound, 2))}</li>
      {/each}
    </ul>
    <p class="muted">{t.boundTouchedNote}</p>
  {/if}
  {#if stale}<p class="warning" role="status">{t.optimizeStale}</p>{/if}
  <p class="actions">
    <button type="button" onclick={apply} disabled={!result.succeeded || stale || applied}>{t.optimizeApply}</button>
  </p>
  <p class="muted">{t.optimizeRounding}</p>
{/if}
{#if applied}<p role="status">{t.optimizeApplied}</p>{/if}
{#if previous !== null}
  <p class="actions"><button type="button" onclick={undo}>{t.optimizeUndo}</button></p>
{/if}

<style>
  button {
    font: inherit;
    padding: 0.35rem 0.75rem;
  }
  .settings {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
    margin: 0.5rem 0;
  }
  .inline {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
  }
  select,
  input {
    font: inherit;
    color: inherit;
    background: var(--paper);
    border: 1px solid var(--rule);
  }
  input {
    width: 5rem;
    box-sizing: border-box;
    padding: 0.15rem 0.25rem;
    text-align: right;
  }
  .scroll {
    overflow-x: auto;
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
  th:first-child {
    text-align: left;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
  }
  progress {
    flex: 1 1 8rem;
    min-width: 6rem;
  }
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.15rem 0.75rem;
    margin: 0.5rem 0;
  }
  dt {
    font-weight: bold;
  }
  dd {
    margin: 0;
    font-variant-numeric: tabular-nums;
  }
  .muted {
    color: var(--muted);
    font-size: 0.85rem;
  }
  .warning,
  .error {
    color: var(--alert);
  }
  .error {
    font-weight: bold;
  }
  @media print {
    :global(.optimize) {
      display: none;
    }
  }
</style>
