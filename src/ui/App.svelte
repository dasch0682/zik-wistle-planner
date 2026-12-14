<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!-- Modified 2026-12-14: the plan sets the key and is saved in the project (phase 7, U8). -->
<!-- Modified 2026-12-14: table of dimensions; four plates folded on screen (phase 7, U11). -->
<!-- Modified 2026-12-14: printed workshop sheet; folded plates moved last (phase 7, U12). -->
<!-- Modified 2026-12-14: confirmation before a key, temperament or plan change loses input (phase 7 review). -->
<!-- Modified 2026-12-14: design is the main path, key in step 1 and optimization in step 2 (phase 7, U16). -->
<!-- Modified 2026-12-14: scaled starting dimensions for another key (point-de-depart, option 1). -->
<script lang="ts">
  import type { Issue } from '../engine/design/design.ts';
  import { DesignError, predictTuning, type PredictedNote } from '../engine/design/predictTuning.ts';
  import { BLOWING_LEVEL, PROVISIONAL_AIR, type Air } from '../engine/design/provisional.ts';
  import {
    keyLabel,
    KEYS,
    referenceFrequency,
    type Temperament,
  } from '../engine/design/targetTuning.ts';
  import {
    gonzatoLowD,
    toDesign,
    type DimensionKey,
    type WhistleDimensions,
  } from '../engine/design/whistle.ts';
  import { PLAN_IDS, type PlanId, type Project } from '../engine/design/project.ts';
  import { boundsForStart, scaledStart, scaleRatio } from '../engine/design/scaledStart.ts';
  import AirSettings from './AirSettings.svelte';
  import { browserStorage, createAutosave } from './autosave.ts';
  import DimensionTable from './DimensionTable.svelte';
  import DimField from './DimField.svelte';
  import { badDimensions, MOUTH_KEYS, mouthSigns, positive } from './dimIssues.ts';
  import HoleTable from './HoleTable.svelte';
  import { formatNumber, MESSAGES, type Lang } from './i18n.ts';
  import { allDims, originLegend, withMark } from './marks.ts';
  import BodyPlate from './plate/BodyPlate.svelte';
  import MouthPlate from './plate/MouthPlate.svelte';
  import OverviewPlate from './plate/OverviewPlate.svelte';
  import StepsPlate from './plate/StepsPlate.svelte';
  import TemplatePlate from './plate/TemplatePlate.svelte';
  import CalibratePanel from './CalibratePanel.svelte';
  import OptimizePanel from './OptimizePanel.svelte';
  import { carryMeasures, dimensionsEdited, generateTuning, hasMeasures, PLANS, tuningEdited } from './plans.ts';
  import ProjectFiles from './ProjectFiles.svelte';
  import { defaultHoleBounds, type HoleOptimizerMode } from '../engine/design/optimize.ts';
  import type { WhistleBoundProfile } from '../engine/optimization/whistleDefaults.ts';
  import TuningTable, { type EditableNote } from './TuningTable.svelte';
  import WindowPlate from './plate/WindowPlate.svelte';
  import WorkshopSheet from './WorkshopSheet.svelte';

  const TEMPERAMENTS: readonly Temperament[] = ['just', 'equal'];
  const PPM = 1e-6;
  const TUBE_KEYS: readonly DimensionKey[] = ['innerDiameter', 'outerDiameter'];
  const BODY_KEYS: readonly DimensionKey[] = ['wallThickness', 'length'];
  /** Parts of step 1; each dimension error is shown once, under the part it comes from. */
  type Group = 'tube' | 'body' | 'mouth' | 'holes';
  const DIMENSION_ISSUES: readonly Issue['code'][] = ['notPositive', 'boreOrder', 'holeOrder', 'holeOutside'];

  let lang = $state<Lang>(navigator.language.startsWith('fr') ? 'fr' : 'en');
  // null: no plan goes with the dimensions (older project, imported instrument).
  let plan = $state<PlanId | null>('D');
  /** A change that sets a new target tuning. "reset" reloads the current plan. */
  type Change =
    | { kind: 'plan'; id: PlanId; reset: boolean }
    | { kind: 'key'; midi: number }
    | { kind: 'temperament'; temperament: Temperament };
  /** Change waiting for a confirmation. */
  let pending = $state.raw<Change | null>(null);
  /** Control that asked for it: gets the focus back. */
  let opener: HTMLElement | null = null;
  let whistle = $state(gonzatoLowD());
  let keyMidi = $state(PLANS.D.midi);
  let temperament = $state<Temperament>('just');
  let tuning = $state<EditableNote[]>(generateTuning(PLANS.D.midi, 'just'));
  let air = $state<Air>({ ...PROVISIONAL_AIR });
  let blowingLevel = $state(BLOWING_LEVEL);
  let projectName = $state('whistle');
  let optMode = $state<HoleOptimizerMode>('both');
  let optBounds = $state(defaultHoleBounds('both', PLANS.D.make().holes.length));
  // Bound profile of the opened project: kept for the help text and when saving again.
  let optProfile = $state<WhistleBoundProfile>('lowWhistle');
  // Changes when a project or file was loaded (the optimization bound fields are re-created).
  let loadToken = $state(0);
  // Re-creates the XML block when a project file is opened, which clears its messages.
  let openCount = $state(0);
  // Re-creates the fields on reset, so that they show the plan values again.
  let version = $state(0);

  const t = $derived(MESSAGES[lang]);
  /** Where the corresponding source is offered (GPL 3, section 6). */
  const SOURCE_URL = 'https://github.com/dasch0682/zik-wistle-planner';
  const result = $derived.by((): { notes: PredictedNote[]; issues: Issue[]; failed: boolean } => {
    try {
      return { notes: predictTuning(toDesign(whistle, tuning), air, blowingLevel), issues: [], failed: false };
    } catch (e) {
      if (e instanceof DesignError) return { notes: [], issues: e.issues, failed: false };
      console.error(e);
      return { notes: [], issues: [], failed: true };
    }
  });
  const legend = $derived(originLegend(allDims(whistle), t));
  const valid = $derived(result.issues.length === 0 && !result.failed);
  const outerMismatch = $derived(
    Math.abs(whistle.outerDiameter.value - whistle.innerDiameter.value - 2 * whistle.wallThickness.value) > 1e-9,
  );

  // Window and beak fields are folded on screen; they stay mounted and are always printed.
  let mouthOpen = $state(false);
  const bad = $derived(badDimensions(whistle));
  const signs = $derived(mouthSigns(whistle));
  const dimensionIssues = $derived(result.issues.filter((i) => DIMENSION_ISSUES.includes(i.code)));
  const tuningIssues = $derived(result.issues.filter((i) => !DIMENSION_ISSUES.includes(i.code)));
  const misplaced = $derived(dimensionIssues.flatMap((i) => (i.hole === undefined ? [] : [i.hole])));

  const sheetSource = $derived(
    t.sheetSource(plan === null ? null : t.plans[plan], plan !== null && dimensionsEdited(whistle)),
  );
  /** Untouched dimensions of a plan, with the target of another key. */
  const offPlan = $derived(
    plan !== null && keyMidi !== PLANS[plan].midi && !dimensionsEdited(whistle) ? plan : null,
  );
  /** Plan the scaled start is computed from. */
  const scalePlan = $derived<PlanId>(plan ?? 'D');
  /** Scaled dimensions offered for the chosen key; null at the key of the plan. */
  const scaled = $derived.by((): WhistleDimensions | null => {
    const source = PLANS[scalePlan];
    const reference = source.make();
    if (keyMidi === source.midi || whistle.holes.length !== reference.holes.length) return null;
    return scaledStart(whistle, reference, source.midi, keyMidi);
  });
  const lengths = (w: WhistleDimensions): number[] => [w.length.value, ...w.holes.map((h) => h.position.value)];
  const scaledLoaded = $derived(scaled !== null && lengths(scaled).join() === lengths(whistle).join());
  let confirmScale = $state(false);

  /** Asks first when the length or a position did not come from a plan. */
  function requestScale(from: HTMLElement): void {
    opener = from;
    pending = null;
    if ([whistle.length, ...whistle.holes.map((h) => h.position)].some((d) => d.origin !== 'plan')) confirmScale = true;
    else applyScale();
  }

  function applyScale(): void {
    confirmScale = false;
    if (scaled === null) return;
    whistle = scaled;
    optBounds = boundsForStart($state.snapshot(optBounds), optMode, whistle);
    version += 1;
    loadToken += 1;
  }

  function cancelScale(): void {
    confirmScale = false;
    opener?.focus();
  }

  const issueText = (issue: Issue): string =>
    `${t.issues[issue.code]}${issue.hole ? ` (${t.hole} ${issue.hole})` : ''}`;
  const sheetErrors = $derived(result.failed ? [t.calculationFailed] : result.issues.map(issueText));

  function groupOf(issue: Issue): Group {
    if (issue.hole !== undefined) return 'holes';
    if (TUBE_KEYS.some((k) => bad.has(k))) return 'tube';
    if (BODY_KEYS.some((k) => bad.has(k))) return 'body';
    if (MOUTH_KEYS.some((k) => bad.has(k))) return 'mouth';
    return whistle.holes.every((h) => positive(h.position) && positive(h.diameter)) ? 'body' : 'holes';
  }

  $effect(() => {
    document.documentElement.lang = lang;
    document.title = t.title;
  });

  /** Set when a new target tuning had to drop measured limits. */
  let measuresDropped = $state(false);

  /**
   * Target tuning after a change. Measured fmin/fmax follow the notes that stay the same; they
   * never pass to another plan or key. `lost` is true when some are dropped.
   */
  function nextTuning(change: Change): { notes: EditableNote[]; lost: boolean } {
    const old = $state.snapshot(tuning) as EditableNote[];
    const notes = generateTuning(
      change.kind === 'plan' ? PLANS[change.id].midi : change.kind === 'key' ? change.midi : keyMidi,
      change.kind === 'temperament' ? change.temperament : temperament,
    );
    if (change.kind === 'plan' && change.id !== plan) return { notes, lost: old.some(hasMeasures) };
    return { notes, lost: carryMeasures(old, notes) };
  }

  /** What a change would erase. */
  function losses(change: Change): { dimensions: boolean; tuning: boolean; measures: boolean; key: string | null } {
    // A key other than the one the plan brought was chosen by the user: a plan would replace it.
    const chosenKey =
      change.kind === 'plan' && keyMidi !== PLANS[change.id].midi && (plan === null || keyMidi !== PLANS[plan].midi);
    return {
      key: chosenKey ? keyText(keyMidi) : null,
      dimensions: change.kind === 'plan' && dimensionsEdited(whistle),
      tuning: tuningEdited(tuning, keyMidi, temperament),
      measures: nextTuning(change).lost,
    };
  }

  /**
   * A change asked by a control. Asks first when input would be lost; "reset" is itself a
   * request to drop the dimensions.
   */
  function request(change: Change, from: HTMLElement): void {
    const lost = losses(change);
    const reset = change.kind === 'plan' && change.reset;
    opener = from;
    confirmScale = false;
    if (lost.tuning || lost.measures || lost.key !== null || (!reset && lost.dimensions)) pending = change;
    else apply(change);
  }

  /** A select keeps showing what is loaded: the choice shows once it is applied. */
  function chosen(event: Event & { currentTarget: HTMLSelectElement }, loadedValue: string): [string, HTMLSelectElement] {
    const select = event.currentTarget;
    const value = select.value;
    select.value = loadedValue;
    return [value, select];
  }

  /** Applies a change: the generated target tuning, and for a plan its dimensions and key. */
  function apply(change: Change): void {
    const { notes, lost } = nextTuning(change);
    pending = null;
    measuresDropped = lost;
    tuning = notes;
    if (change.kind === 'key') keyMidi = change.midi;
    else if (change.kind === 'temperament') temperament = change.temperament;
    else loadDimensions(change.id);
  }

  function loadDimensions(id: PlanId): void {
    plan = id;
    whistle = PLANS[id].make();
    keyMidi = PLANS[id].midi;
    optProfile = 'lowWhistle';
    optBounds = defaultHoleBounds(optMode, whistle.holes.length, optProfile);
    fitBounds();
    version += 1;
    loadToken += 1;
  }

  /** Closes the confirmation, applying the change or not. */
  function answer(accepted: Change | null): void {
    if (accepted === null) pending = null;
    else apply(accepted);
    opener?.focus();
  }

  const focus = (element: HTMLElement): void => element.focus();

  function changeAction(change: Change): string {
    if (change.kind === 'plan') return t.changeAction.plan(t.plans[change.id]);
    if (change.kind === 'key') return t.changeAction.key(keyText(change.midi));
    return t.changeAction.temperament(t.temperaments[change.temperament]);
  }

  /** Profile bounds, raised where the dimensions exceed them. */
  const startBounds = (mode: HoleOptimizerMode, w: WhistleDimensions, profile: WhistleBoundProfile) =>
    boundsForStart(defaultHoleBounds(mode, w.holes.length, profile), mode, w);

  /** Puts the profile bounds back when the held ones no longer fit the mode and the number of holes. */
  function fitBounds(): void {
    const expected = startBounds(optMode, whistle, optProfile);
    if (optBounds.lowerBound.length !== expected.lowerBound.length || optBounds.upperBound.length !== expected.upperBound.length) {
      optBounds = expected;
    }
  }

  /** The whole state as saved to a file or in the browser. */
  function currentProject(): Project {
    const w = $state.snapshot(whistle) as WhistleDimensions;
    const defaults = startBounds(optMode, w, optProfile);
    const bounds = $state.snapshot(optBounds);
    return {
      name: projectName,
      plan,
      whistle: w,
      key: { midi: keyMidi },
      temperament,
      tuning: $state.snapshot(tuning) as EditableNote[],
      air: $state.snapshot(air),
      blowingLevel,
      optimization: {
        mode: optMode,
        profile: optProfile,
        bounds: JSON.stringify(bounds) === JSON.stringify(defaults) ? null : bounds,
      },
    };
  }

  /**
   * Called after a load replaced the state, so that the fields are re-created. An imported
   * instrument belongs to no plan.
   */
  function loaded(instrument = false): void {
    if (instrument) plan = null;
    pending = null;
    confirmScale = false;
    fitBounds();
    version += 1;
    loadToken += 1;
  }

  /** Replaces the state by a project. True when its bounds did not fit and were replaced. */
  function applyProject(p: Project): boolean {
    let bounds = p.optimization.bounds;
    let ignored = false;
    const expected = startBounds(p.optimization.mode, p.whistle, p.optimization.profile);
    if (bounds === null) bounds = expected;
    else if (bounds.lowerBound.length !== expected.lowerBound.length) {
      bounds = expected;
      ignored = true;
    }
    projectName = p.name;
    plan = p.plan;
    whistle = p.whistle;
    keyMidi = p.key.midi;
    temperament = p.temperament;
    tuning = p.tuning.map((n) => ({ ...n, openHole: [...n.openHole] }));
    air = p.air;
    blowingLevel = p.blowingLevel;
    optMode = p.optimization.mode;
    optBounds = bounds;
    optProfile = p.optimization.profile;
    loaded();
    return ignored;
  }

  // Created before any change: the kept project is read once, the startup state is the reference.
  const autosave = createAutosave(browserStorage(), currentProject());
  /** Kept project still offered; null once used. */
  let resumable = $state.raw(autosave.saved);
  let resumeBoundsIgnored = $state(false);
  $effect(() => autosave.update(currentProject));

  function resume(): void {
    if (resumable === null) return;
    resumeBoundsIgnored = applyProject(resumable);
    resumable = null;
  }

  /** Plates repeating dimensions of the steps plate: folded on screen, not printed. */
  const otherPlates = $derived([
    { id: 'overview' as const, title: t.overviewTitle, note: t.overviewNote, Plate: OverviewPlate },
    { id: 'mouth' as const, title: t.mouthTitle, note: t.mouthNote, Plate: MouthPlate },
    { id: 'window' as const, title: t.windowTitle, note: t.windowNote, Plate: WindowPlate },
    { id: 'body' as const, title: t.plateTitle, note: t.plateNote, Plate: BodyPlate },
  ]);
  let openPlates = $state({ overview: false, mouth: false, window: false, body: false });

  /** Prints the workshop sheet, the default print. The attribute may be left by a browser that
      never sent "afterprint". */
  function printSheet(): void {
    delete document.documentElement.dataset.print;
    window.print();
  }

  /** Prints only the template pages: the page is told through an attribute on <html>. */
  function printTemplate(): void {
    const root = document.documentElement;
    root.dataset.print = 'template';
    window.addEventListener('afterprint', () => delete root.dataset.print, { once: true });
    window.print();
  }

  /** Opens a project file: the pending XML confirmation and messages no longer apply. */
  function openFile(p: Project): boolean {
    const ignored = applyProject(p);
    openCount += 1;
    return ignored;
  }

  const keyText = (midi: number): string =>
    t.keyName(keyLabel({ midi }), formatNumber(referenceFrequency({ midi }), t.locale, 1));
</script>

{#snippet fields(keys: readonly DimensionKey[])}
  {#each keys as key (key)}
    <DimField dim={whistle[key]} label={t.labels[key]} invalid={bad.has(key)} {t} />
  {/each}
{/snippet}

<!-- Confirmation, next to the control that asked. The focus goes to "cancel"; Escape cancels. -->
{#snippet confirmation(kind: Change['kind'])}
  {#if pending !== null && pending.kind === kind}
    {@const asked = pending}
    {@const lost = losses(asked)}
    {#key asked}
      <div
        class="confirm"
        role="alertdialog"
        tabindex="-1"
        aria-label={t.changeTitle[kind]}
        aria-describedby="confirm-text"
        onkeydown={(e) => e.key === 'Escape' && answer(null)}
      >
        <p id="confirm-text">{t.changeConfirm(changeAction(asked), lost.dimensions, lost.tuning, lost.measures, lost.key)}</p>
        <button type="button" onclick={() => answer(asked)}>{t.changeAccept[kind]}</button>
        <button type="button" onclick={() => answer(null)} {@attach focus}>{t.planCancel}</button>
      </div>
    {/key}
  {/if}
{/snippet}

{#snippet errors(group: Group)}
  {#each dimensionIssues.filter((i) => groupOf(i) === group) as issue, i (i)}
    <p class="error" role="alert">{issueText(issue)}</p>
  {/each}
{/snippet}

<header>
  <h1>{t.title}</h1>
  <p>{t.subtitle}</p>
  <nav>
    <button type="button" onclick={() => (lang = lang === 'fr' ? 'en' : 'fr')}>
      {lang === 'fr' ? 'English' : 'Français'}
    </button>
  </nav>
  <!-- Project file: acts on the whole page, so it stays at the top, next to "resume". -->
  <div class="files project" role="group" aria-label={t.filesTitle}>
    <ProjectFiles
      part="project"
      bind:name={projectName}
      bind:whistle
      bind:tuning
      {currentProject}
      onopen={openFile}
      {t}
      onloaded={loaded}
    />
  </div>
  {#if resumable !== null}
    <p class="resume">
      <button type="button" onclick={resume}>{t.resume}</button>
      <span>{t.resumeNote}</span>
    </p>
  {/if}
  {#if resumeBoundsIgnored}<p class="resume warning" role="status">{t.projectBoundsIgnored}</p>{/if}
</header>

<main>
  <section>
    <h2>1. {t.stepPlanTitle}</h2>
    <div class="settings">
      <label class="inline">
        {t.keyLabel}
        <select
          value={keyMidi}
          onchange={(e) => {
            const [midi, select] = chosen(e, String(keyMidi));
            request({ kind: 'key', midi: Number(midi) }, select);
          }}
        >
          {#each KEYS as key (key.midi)}
            <option value={key.midi}>{keyText(key.midi)}</option>
          {/each}
        </select>
      </label>
    </div>
    {@render confirmation('key')}
    <p>{t.keyNote} <a href="#optimize">{t.keyOptimizeLink}</a></p>
    {#if offPlan !== null}
      <p class="off-plan" role="status">{t.keyOffPlan(t.plans[offPlan], keyText(PLANS[offPlan].midi))}</p>
    {/if}
    {#if scaled !== null}
      <p>
        <button type="button" class="scale" disabled={scaledLoaded} onclick={(e) => requestScale(e.currentTarget)}
          >{t.scaleButton(t.plans[scalePlan])}</button
        >
      </p>
      <p class="muted">{t.scaleHelp(formatNumber(scaleRatio(PLANS[scalePlan].midi, keyMidi), t.locale, 3))}</p>
      {#if scaledLoaded}<p role="status">{t.scaleDone} <a href="#optimize">{t.keyOptimizeLink}</a></p>{/if}
      {#if confirmScale}
        <div
          class="confirm"
          role="alertdialog"
          tabindex="-1"
          aria-label={t.scaleTitle}
          aria-describedby="scale-confirm-text"
          onkeydown={(e) => e.key === 'Escape' && cancelScale()}
        >
          <p id="scale-confirm-text">{t.scaleConfirm}</p>
          <button type="button" onclick={applyScale}>{t.scaleAccept}</button>
          <button type="button" onclick={cancelScale} {@attach focus}>{t.planCancel}</button>
        </div>
      {/if}
    {/if}
    <div class="settings">
      <label class="inline">
        {t.planLabel}
        <select
          value={plan ?? ''}
          onchange={(e) => {
            const [id, select] = chosen(e, plan ?? '');
            request({ kind: 'plan', id: id as PlanId, reset: false }, select);
          }}
        >
          {#if plan === null}<option value="" disabled>{t.planNone}</option>{/if}
          {#each PLAN_IDS as id (id)}
            <option value={id}>{t.plans[id]}</option>
          {/each}
        </select>
      </label>
      <button
        type="button"
        disabled={plan === null}
        onclick={(e) => plan !== null && request({ kind: 'plan', id: plan, reset: true }, e.currentTarget)}
        >{t.reset}</button
      >
    </div>
    {#if plan === null}<p>{t.planNoneNote}</p>{/if}
    <p class="muted">{t.planHelp}</p>
    {@render confirmation('plan')}
    <h3>{t.dimensions}</h3>
    <p>{t.provisionalWarning}</p>
    {#key version}
      <div class="tube">
        <h4>{t.measureTitle}</h4>
        {@render fields(TUBE_KEYS)}
      </div>
      {@render errors('tube')}
      {@render fields(BODY_KEYS)}
      {#if outerMismatch}<p class="warning">{t.outerMismatch}</p>{/if}
      {@render errors('body')}

      <button
        type="button"
        class="fold"
        aria-expanded={mouthOpen}
        aria-controls="mouth-fields"
        onclick={() => (mouthOpen = !mouthOpen)}
      >
        <span aria-hidden="true">{mouthOpen ? '▾' : '▸'}</span>
        {t.mouthDimensions}
        {#if !mouthOpen}
          {#if signs.error}<span class="badge alert">{t.foldError}</span>{/if}
          {#if signs.assumed > 0}<span class="badge">{t.foldAssumed(signs.assumed)}</span>{/if}
          {#if signs.readings > 0}<span class="badge">{t.foldReadings(signs.readings)}</span>{/if}
        {/if}
      </button>
      <div id="mouth-fields" class:folded={!mouthOpen}>
        {@render fields(MOUTH_KEYS)}
      </div>
      {@render errors('mouth')}

      <h3>{t.holes}</h3>
      <HoleTable holes={whistle.holes} {misplaced} {t} />
      {@render errors('holes')}
    {/key}
    {#if result.failed}<p class="error" role="alert">{t.calculationFailed}</p>{/if}
  </section>

  <section>
    <h2>2. {t.stepTuningTitle}</h2>
    <h3>{t.tuning}</h3>
    <div class="settings">
      <label class="inline">
        {t.temperamentLabel}
        <select
          value={temperament}
          onchange={(e) => {
            const [value, select] = chosen(e, temperament);
            request({ kind: 'temperament', temperament: value as Temperament }, select);
          }}
        >
          {#each TEMPERAMENTS as temp (temp)}
            <option value={temp}>{t.temperaments[temp]}</option>
          {/each}
        </select>
      </label>
    </div>
    {@render confirmation('temperament')}
    {#if measuresDropped}<p class="warning" role="status">{t.measuresDropped}</p>{/if}
    <p>{t.tuningSource(keyText(keyMidi), t.temperaments[temperament])} {t.keyChangeNote}</p>
    <p>
      {t.airNote(
        formatNumber(air.temperature, t.locale),
        formatNumber(air.pressure, t.locale),
        formatNumber(air.relativeHumidity, t.locale),
        formatNumber(air.xCO2 / PPM, t.locale, 0),
        formatNumber(blowingLevel, t.locale),
      )}
    </p>
    {#each tuningIssues as issue, i (i)}
      <p class="error" role="alert">{t.issues[issue.code]}</p>
    {/each}
    <TuningTable bind:tuning notes={result.notes} {valid} holeCount={whistle.holes.length} {t} />
    <div class="optimize" id="optimize">
      <OptimizePanel {whistle} {tuning} {air} {blowingLevel} {valid} {t} onchange={() => (version += 1)} bind:mode={optMode} bind:bounds={optBounds} {loadToken} profile={optProfile} />
    </div>
  </section>

  <div class="step-make">
    <h2>3. {t.stepMakeTitle}</h2>
    <button type="button" onclick={printSheet}>{t.print}</button>
  </div>

  <!-- Notes common to all plates: once on screen. -->
  <div class="plate-notes">
    <p>{t.diagramNote}</p>
    {#if legend}<p class="muted">{legend}</p>{/if}
    {#if valid}
      <p>
        {t.windowHeightNote(withMark(formatNumber(whistle.windowHeight.value, t.locale), whistle.windowHeight, t))}
      </p>
    {/if}
  </div>

  <section>
    <h2>{t.stepsTitle}</h2>
    <p>{t.stepsNote}</p>
    {#if valid}
      <StepsPlate {whistle} {t} />
      <DimensionTable {whistle} {t} />
    {/if}
  </section>

  <section class="template-section">
    <h2>{t.templateTitle}</h2>
    <p>{t.templateNote}</p>
    <p>{t.templatePaperNote}</p>
    {#if valid}
      <button type="button" onclick={printTemplate}>{t.printTemplate}</button>
      <TemplatePlate {whistle} {t} />
    {/if}
  </section>

  {#each otherPlates as { id, title, note, Plate } (id)}
    <section class="other">
      <h3>
        <button
          type="button"
          class="fold"
          aria-expanded={openPlates[id]}
          aria-controls="plate-{id}"
          onclick={() => (openPlates[id] = !openPlates[id])}
        >
          <span aria-hidden="true">{openPlates[id] ? '▾' : '▸'}</span>
          {title}
        </button>
      </h3>
      <div id="plate-{id}" class:folded={!openPlates[id]}>
        <p>{note}</p>
        {#if valid}
          <Plate {whistle} {t} />
        {/if}
      </div>
    </section>
  {/each}
</main>

<!-- Folding keeps the panels mounted: workers, results and messages survive. The summary shows
     a sign for what happens inside while it is closed. -->
<details class="advanced">
  <summary>
    <h2>{t.advancedSection}</h2>
    <span class="contents">{t.advancedContents}</span>
    <span class="sign sign-running">{t.signRunning}</span>
    <span class="sign sign-error">{t.signError}</span>
    <span class="sign sign-confirm">{t.signConfirm}</span>
    <span class="sign sign-result">{t.signResult}</span>
    <span class="sign sign-file">{t.signFile}</span>
  </summary>
  <div class="calibrate">
    <CalibratePanel {whistle} bind:tuning {air} {blowingLevel} {valid} {t} onchange={() => (version += 1)} />
  </div>
  <div class="files xml">
    {#key openCount}
      <ProjectFiles
        part="xml"
        bind:name={projectName}
        bind:whistle
        bind:tuning
        {currentProject}
        onopen={openFile}
        {t}
        onloaded={loaded}
      />
    {/key}
  </div>
  <AirSettings bind:air bind:blowingLevel {t} />
</details>

<WorkshopSheet {whistle} source={sheetSource} errors={sheetErrors} {outerMismatch} {t} />

<footer>
  <p>
    {t.footerLicence}
    <span class="screen-only">
      <a href={SOURCE_URL}>{t.footerSource}</a> ·
      <a href="./LICENSE">{t.footerLicenceText}</a> ·
      <a href="https://github.com/edwardkort/WWIDesigner">WIDesigner</a>
    </span>
    <!-- On paper a link is useless: the address is written out. -->
    <span class="print-only">{t.captioned(t.footerSource, SOURCE_URL)}</span>
  </p>
</footer>

<style>
  footer {
    margin-top: 2rem;
    border-top: 1px solid var(--rule);
    color: var(--muted);
    font-size: 0.85rem;
  }
  footer a {
    color: inherit;
  }
  :global(:root) {
    --paper: #fff;
    --ink: #111;
    --muted: #555;
    --rule: #999;
    --cut: #e4e4e4;
    --alert: #9a4a00;
    color-scheme: light dark;
  }
  @media (prefers-color-scheme: dark) {
    :global(:root) {
      --paper: #16181b;
      --ink: #e8e8e8;
      --muted: #aaa;
      --rule: #666;
      --cut: #3a3f46;
      --alert: #ffb366;
    }
  }
  :global(body) {
    margin: 0 auto;
    padding: 0.75rem;
    max-width: 76rem;
    background: var(--paper);
    color: var(--ink);
    font-family: system-ui, sans-serif;
  }
  h1 {
    font-size: 1.4rem;
    margin: 0;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  button {
    font: inherit;
    padding: 0.35rem 0.75rem;
  }
  .resume {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
    margin: 0.5rem 0 0;
  }
  main {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
    gap: 1.5rem;
    align-items: start;
  }
  .inline {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
  }
  .settings {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
    margin: 0.5rem 0;
  }
  select {
    font: inherit;
    color: inherit;
    background: var(--paper);
    border: 1px solid var(--rule);
  }
  /* Lets a grid column shrink below its content, so the table scrolls instead. */
  main > section {
    min-width: 0;
  }
  /* The negative margin keeps the framed fields aligned with the ones below. */
  .tube {
    padding: 0.5rem 0.5rem 0.1rem;
    margin: 0 calc(-0.5rem - 2px) 0.4rem;
    border: 2px solid var(--ink);
    border-radius: 0.25rem;
  }
  h4 {
    margin: 0 0 0.4rem;
  }
  .fold {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.5rem;
    align-items: center;
    width: 100%;
    margin-bottom: 0.4rem;
    text-align: left;
  }
  .badge {
    padding: 0 0.4rem;
    border: 1px solid var(--rule);
    border-radius: 0.25rem;
    font-size: 0.8rem;
  }
  .alert {
    color: var(--alert);
    border-color: var(--alert);
    font-weight: bold;
  }
  @media screen {
    .folded {
      display: none;
    }
  }
  .warning,
  .error {
    color: var(--alert);
  }
  .confirm {
    margin: 0.5rem 0;
    padding: 0 0.75rem 0.5rem;
    border-left: 4px solid var(--alert);
  }
  a {
    color: inherit;
  }
  /* Information, not an alert: the alert colour is kept for points that need a fix. */
  .off-plan {
    padding-left: 0.75rem;
    border-left: 4px solid var(--ink);
  }
  .other {
    grid-column: 1 / -1;
  }
  .other h3 {
    margin: 0;
    font-size: 1rem;
  }
  .other .fold {
    margin: 0;
  }
  /* The folded titles read as one list. */
  .other + .other {
    margin-top: -1rem;
  }
  .plate-notes {
    grid-column: 1 / -1;
  }
  .plate-notes p {
    margin: 0.25rem 0;
  }
  .muted {
    color: var(--muted);
    font-size: 0.85rem;
  }
  .project {
    margin-top: 0.5rem;
  }
  .step-make {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
    align-items: center;
  }
  .step-make h2 {
    margin: 0;
  }
  .advanced {
    margin-top: 1.5rem;
    border-top: 1px solid var(--rule);
  }
  .advanced summary {
    cursor: pointer;
    padding: 0.5rem 0;
  }
  .advanced summary h2 {
    display: inline;
    margin-right: 0.5rem;
  }
  .contents {
    color: var(--muted);
    font-size: 0.85rem;
  }
  /* Signs of the closed section, read from what the panels currently show. */
  .sign {
    display: none;
    margin-left: 0.5rem;
    padding: 0 0.4rem;
    border: 1px solid var(--rule);
    border-radius: 0.25rem;
    font-size: 0.85rem;
    white-space: nowrap;
  }
  .sign-error,
  .sign-confirm {
    color: var(--alert);
    border-color: var(--alert);
    font-weight: bold;
  }
  :global(.advanced:not([open]):has(progress) .sign-running),
  :global(.advanced:not([open]):has([role='alert']) .sign-error),
  :global(.advanced:not([open]):has([role='alertdialog']) .sign-confirm),
  :global(.advanced:not([open]):has(table.result) .sign-result),
  :global(.advanced:not([open]):has(.notice:not(.error)) .sign-file) {
    display: inline-block;
  }
  /* Mentions said once on screen but needed on each printed page. */
  @media screen {
    :global(.print-only) {
      display: none;
    }
  }
  /* Both panels carry the same notes: the second copy is dropped when the first one is shown. */
  :global(main:has(.optimize .stop-note) ~ .advanced .calibrate .stop-note),
  :global(main:has(.optimize .invalid-note) ~ .advanced .calibrate .invalid-note),
  :global(main:has(.optimize .norm-note) ~ .advanced .calibrate .norm-note) {
    display: none;
  }
  .error {
    font-weight: bold;
  }
  @media print {
    :global(:root) {
      --paper: #fff;
      --ink: #000;
      --muted: #333;
      --rule: #777;
      --cut: #ddd;
      --alert: #000;
      color-scheme: light;
    }
    :global(body) {
      padding: 0;
      font-size: 10pt;
    }
    /* The default print is the workshop sheet: the page itself is left out. */
    header,
    main,
    .advanced,
    .screen-only {
      display: none;
    }
    footer {
      margin-top: 0.75rem;
      font-size: 8pt;
    }
    footer p {
      margin: 0.25rem 0;
    }
    /* The template print leaves everything else out. */
    :global(html[data-print='template']) footer,
    :global(html[data-print='template'] .workshop),
    :global(html[data-print='template']) main > :not(.template-section),
    :global(html[data-print='template']) .template-section > :not(:global(.sheets)) {
      display: none;
    }
    :global(html[data-print='template']) main,
    :global(html[data-print='template']) .template-section {
      display: block;
    }
    :global(html[data-print='template'] body) {
      max-width: none;
      margin: 0;
      padding: 0;
    }
  }
</style>
