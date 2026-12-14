<!-- Calibration of window height and beta from measured playing limits, in a Web Worker. SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import { onDestroy } from 'svelte';
  import { defaultCalibrationBounds, type CalibrateResult, type CalibrationMode } from '../engine/design/calibrate.ts';
  import type { Design } from '../engine/design/design.ts';
  import type { Air } from '../engine/design/provisional.ts';
  import type { Progress } from '../engine/design/study.ts';
  import { toDesign, type Dim, type WhistleDimensions } from '../engine/design/whistle.ts';
  import type { CalibrateReply, CalibrateRequest } from './calibrateWorker.ts';
  import { describeEngineError, formatNumber, type EngineErrorInfo, type Messages } from './i18n.ts';
  import type { EditableNote } from './TuningTable.svelte';

  let {
    whistle,
    tuning = $bindable(),
    air,
    blowingLevel,
    valid,
    t,
    onchange,
  }: {
    whistle: WhistleDimensions;
    tuning: EditableNote[];
    air: Air;
    blowingLevel: number;
    valid: boolean;
    t: Messages;
    /** Called after the dimensions were replaced, so that the fields show the new values. */
    onchange: () => void;
  } = $props();

  const MODES: readonly CalibrationMode[] = ['window', 'beta', 'both'];
  const ROUND_HEIGHT = 100; // window height: 0.01 mm
  const ROUND_BETA = 1000; // beta: 0.001

  type State = 'idle' | 'running' | 'stopped' | 'failed' | 'invalid';
  interface Measure {
    fmin: number | null;
    fmax: number | null;
  }
  interface Snapshot {
    windowHeight: Dim;
    beta: Dim;
  }

  let mode = $state<CalibrationMode>('both');
  let status = $state<State>('idle');
  let progress = $state<Progress | null>(null);
  let result = $state<CalibrateResult | null>(null);
  let resultKey = $state('');
  /** Window height and beta of the design the result was computed from (the fields change on Apply). */
  let startValues = $state({ windowHeight: 0, beta: 0 });
  let errorInfo = $state<EngineErrorInfo>({ message: '' });
  let previous = $state<Snapshot | null>(null);
  let applied = $state(false);
  let worker: Worker | null = null;

  /**
   * The measures are the fmin/fmax of the tuning (as in the Java Tuning), so they are saved in the
   * project and filled by an imported tuning file. One row per note.
   */
  const measures = $derived<Measure[]>(
    tuning.map((n) => ({ fmin: n.frequencyMin ?? null, fmax: n.frequencyMax ?? null })),
  );

  function setMeasure(i: number, side: 'fmin' | 'fmax', event: Event & { currentTarget: HTMLInputElement }): void {
    const note = tuning[i];
    if (note === undefined) return;
    const raw = event.currentTarget.value.trim();
    // A partial entry such as "1e" reads as '' in a number input: keep the stored value then.
    if (raw === '' && !event.currentTarget.validity.valid) return;
    const value = raw === '' ? null : Number(raw);
    const v = value !== null && Number.isFinite(value) ? value : null;
    if (side === 'fmin') note.frequencyMin = v;
    else note.frequencyMax = v;
  }

  const usesMin = $derived(mode !== 'window');
  const usesMax = $derived(mode !== 'beta');
  const isNum = (v: number | null): v is number => typeof v === 'number' && Number.isFinite(v);
  const hasMeasure = $derived(
    measures.some((m) => (usesMin && isNum(m.fmin) && m.fmin > 0) || (usesMax && isNum(m.fmax) && m.fmax > 0)),
  );
  const measuresBad = $derived(measures.some((m) => (isNum(m.fmin) && m.fmin <= 0) || (isNum(m.fmax) && m.fmax <= 0)));

  const request = (): CalibrateRequest => ({
    design: $state.snapshot(toDesign(whistle, tuning)) as Design,
    mode,
    measured: measures.map((m) => ({ fmin: isNum(m.fmin) ? m.fmin : null, fmax: isNum(m.fmax) ? m.fmax : null })),
    air: $state.snapshot(air) as Air,
    blowingLevel,
  });
  /** Everything the result depends on; a change makes it stale. */
  const inputsKey = (): string => JSON.stringify(request());
  const stale = $derived(result !== null && inputsKey() !== resultKey);

  function run(): void {
    stop();
    status = 'running';
    progress = null;
    result = null;
    applied = false;
    const req = request();
    const key = JSON.stringify(req);
    const start = { windowHeight: whistle.windowHeight.value, beta: whistle.beta.value };
    const w = new Worker(new URL('./calibrateWorker.ts', import.meta.url), { type: 'module' });
    worker = w;
    w.onmessage = (event: MessageEvent<CalibrateReply>) => {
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
        startValues = start;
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

  function apply(): void {
    if (result === null || !result.succeeded || stale) return;
    previous = { windowHeight: copy(whistle.windowHeight), beta: copy(whistle.beta) };
    // Only the parameters the chosen calibrator fits are written. They get the origin
    // "calibration": computed from the measured frequencies, not measured themselves.
    const set = (dim: Dim, value: number, factor: number): void => {
      const v = Math.round(value * factor) / factor;
      if (v === dim.value) return;
      dim.value = v;
      dim.origin = 'calibration';
      delete dim.caveat;
    };
    if (mode !== 'beta') set(whistle.windowHeight, result.windowHeight, ROUND_HEIGHT);
    if (mode !== 'window') set(whistle.beta, result.beta, ROUND_BETA);
    applied = true;
    onchange();
  }

  function undo(): void {
    if (previous === null) return;
    Object.assign(whistle.windowHeight, previous.windowHeight);
    Object.assign(whistle.beta, previous.beta);
    previous = null;
    applied = false;
    onchange();
  }

  const num = (v: number, d?: number): string => formatNumber(v, t.locale, d);
  const hz = (v: number | null): string => (v === null ? '–' : num(v, 1));
  const boundsText = $derived.by(() => {
    const b = defaultCalibrationBounds(mode);
    const range = (i: number): string => `${num(b.lowerBound[i]!)} – ${num(b.upperBound[i]!)}`;
    return t.calibrateBounds(mode === 'beta' ? '–' : range(0), mode === 'window' ? '–' : range(mode === 'both' ? 1 : 0));
  });
</script>

<h3>{t.calibrateTitle}</h3>
<p>{t.calibrateIntro}</p>

<div class="settings">
  <label class="inline">
    {t.calibrateMode}
    <select bind:value={mode} disabled={status === 'running'}>
      {#each MODES as m (m)}<option value={m}>{t.calibrateModes[m]}</option>{/each}
    </select>
  </label>
</div>
<p class="muted">{t.calibrateModeUses[mode]} {boundsText}</p>

<details>
  <summary>{t.measuresTitle}</summary>
  <p>{t.measuresHelp}</p>
  <div class="scroll">
    <table class="measures">
      <thead>
        <tr>
          <th>{t.note}</th>
          <th>{t.target}</th>
          <th class:off={!usesMin}>{t.measuredMin}</th>
          <th class:off={!usesMax}>{t.measuredMax}</th>
        </tr>
      </thead>
      <tbody>
        {#each tuning as note, i (i)}
          <tr>
            <th scope="row">{t.noteName(note.name)}</th>
            <td>{note.frequency === null ? '–' : num(note.frequency, 1)}</td>
            {#each ['fmin', 'fmax'] as const as side (side)}
              <td class:off={side === 'fmin' ? !usesMin : !usesMax}>
                {#if measures[i]}
                  <input
                    type="number"
                    step="any"
                    min="0"
                    inputmode="decimal"
                    value={measures[i][side] ?? ''}
                    oninput={(e) => setMeasure(i, side, e)}
                    aria-label="{t.noteName(note.name)} · {side === 'fmin' ? t.measuredMin : t.measuredMax}"
                    disabled={status === 'running' || (side === 'fmin' ? !usesMin : !usesMax)}
                  />
                {/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</details>
{#if !hasMeasure}<p class="warning">{t.measuredNone}</p>{/if}
{#if measuresBad}<p class="error" role="alert">{t.measuredPositive}</p>{/if}

<p class="actions">
  <button type="button" onclick={run} disabled={!valid || !hasMeasure || measuresBad || status === 'running'}>
    {t.optimizeRun}
  </button>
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
{#if status === 'failed'}<p class="error" role="alert">{t.calibrateFailed} {describeEngineError(errorInfo, t)}</p>{/if}

{#if result !== null}
  <h4>{t.resultTitle}</h4>
  {#if !result.succeeded}
    <p class="warning">{t.calibrateNotConverged}</p>
  {/if}
  <h5>{t.calibrateParams}</h5>
  <div class="scroll">
    <table class="params">
      <thead><tr><th></th><th>{t.paramBefore}</th><th>{t.paramAfter}</th></tr></thead>
      <tbody>
        {#if mode !== 'beta'}
          <tr>
            <th scope="row">{t.paramWindowHeight}</th>
            <td>{num(startValues.windowHeight, 3)}</td>
            <td>{num(result.windowHeight, 3)}</td>
          </tr>
        {/if}
        {#if mode !== 'window'}
          <tr>
            <th scope="row">{t.paramBeta}</th>
            <td>{num(startValues.beta, 4)}</td>
            <td>{num(result.beta, 4)}</td>
          </tr>
        {/if}
      </tbody>
    </table>
  </div>
  <dl>
    <dt>{t.normBefore}</dt><dd>{num(result.initialNorm, 1)}</dd>
    <dt>{t.normAfter}</dt><dd>{num(result.finalNorm, 1)}</dd>
    <dt>{t.evaluationsLabel}</dt><dd>{num(result.evaluations)}</dd>
  </dl>
  <p class="muted norm-note">{t.normHelp}</p>
  <div class="scroll">
    <table class="result">
      <thead>
        <tr>
          <th>{t.note}</th>
          {#if usesMin}<th>{t.measuredMin}</th><th>{t.fminBefore}</th><th>{t.fminAfter}</th>{/if}
          {#if usesMax}<th>{t.measuredMax}</th><th>{t.fmaxBefore}</th><th>{t.fmaxAfter}</th>{/if}
        </tr>
      </thead>
      <tbody>
        {#each result.after as n, i (i)}
          <tr>
            <th scope="row">{t.noteName(n.name)}</th>
            {#if usesMin}
              <td>{hz(isNum(measures[i]?.fmin ?? null) ? (measures[i]?.fmin ?? null) : null)}</td>
              <td>{hz(result.before[i]?.frequencyMin ?? null)}</td>
              <td>{hz(n.frequencyMin)}</td>
            {/if}
            {#if usesMax}
              <td>{hz(isNum(measures[i]?.fmax ?? null) ? (measures[i]?.fmax ?? null) : null)}</td>
              <td>{hz(result.before[i]?.frequencyMax ?? null)}</td>
              <td>{hz(n.frequencyMax)}</td>
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if stale}<p class="warning" role="status">{t.calibrateStale}</p>{/if}
  <p class="actions">
    <button type="button" onclick={apply} disabled={!result.succeeded || stale || applied}>{t.calibrateApply}</button>
  </p>
  <p class="muted">{t.calibrateRounding} {t.calibrateOrigin}</p>
{/if}
{#if applied}<p role="status">{t.calibrateApplied}</p>{/if}
{#if previous !== null}
  <p class="actions"><button type="button" onclick={undo}>{t.calibrateUndo}</button></p>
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
    width: 5.5rem;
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
  .off {
    opacity: 0.45;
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
    :global(.calibrate) {
      display: none;
    }
  }
</style>
