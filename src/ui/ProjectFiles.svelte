<!-- Project file (JSON) and WIDesigner XML: save, open, export, import. SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import type { TargetNote } from '../engine/design/design.ts';
  import { defaultHoleBounds, type HoleOptimizerMode } from '../engine/design/optimize.ts';
  import { parseProject, ProjectError, serializeProject, type Project } from '../engine/design/project.ts';
  import type { Air } from '../engine/design/provisional.ts';
  import type { Temperament } from '../engine/design/targetTuning.ts';
  import type { WhistleDimensions } from '../engine/design/whistle.ts';
  import {
    exportInstrumentXml,
    exportTuningXml,
    importInstrumentXml,
    importTuningXml,
    WhistleXmlError,
    type LostCode,
  } from '../engine/design/whistleXml.ts';
  import type { WhistleBoundProfile, WhistleBounds } from '../engine/optimization/whistleDefaults.ts';
  import type { Messages } from './i18n.ts';
  import type { EditableNote } from './TuningTable.svelte';

  let {
    name = $bindable(),
    whistle = $bindable(),
    keyMidi = $bindable(),
    temperament = $bindable(),
    tuning = $bindable(),
    air = $bindable(),
    blowingLevel = $bindable(),
    optMode = $bindable(),
    optBounds = $bindable(),
    optProfile = $bindable(),
    t,
    onloaded,
  }: {
    name: string;
    whistle: WhistleDimensions;
    keyMidi: number;
    temperament: Temperament;
    tuning: EditableNote[];
    air: Air;
    blowingLevel: number;
    optMode: HoleOptimizerMode;
    optBounds: WhistleBounds;
    optProfile: WhistleBoundProfile;
    t: Messages;
    /** Called after a load replaced the state, so that the fields are re-created. */
    onloaded: () => void;
  } = $props();

  interface Notice {
    kind: 'ok' | 'warn' | 'error';
    text: string;
    /** Lost fields (XML import). */
    lost?: LostCode[];
  }
  interface PendingTaper {
    text: string;
    file: string;
  }

  let notice = $state<Notice | null>(null);
  let pendingTaper = $state<PendingTaper | null>(null);

  const copyNote = (n: TargetNote): EditableNote => ({ ...n, openHole: [...n.openHole] });
  const plain = <T,>(v: T): T => $state.snapshot(v) as T;

  /** Message for an error thrown by the engine; never rethrows. */
  function describe(e: unknown): string {
    if (e instanceof ProjectError) {
      const detail = e.detail === undefined || e.code === 'notJson' || e.code === 'notProject' ? '' : ` « ${e.detail} »`;
      const where = e.path === '' ? '' : ` ${t.errorAt(e.path)}`;
      return `${t.projectErrors[e.code]}${detail}${where}`;
    }
    if (e instanceof WhistleXmlError) {
      const where = e.path === '' ? '' : ` ${t.errorAt(e.path)}`;
      const detail = e.detail === undefined ? '' : ` (${e.detail})`;
      return `${t.xmlErrors[e.code]}${where}${detail}`;
    }
    console.error(e);
    return t.fileUnknownError;
  }

  /** Message for an error while writing a file (save or export); never the "not loaded" message. */
  function describeWrite(e: unknown): string {
    if (e instanceof ProjectError || e instanceof WhistleXmlError) return describe(e);
    console.error(e);
    return t.exportFailed;
  }

  function download(file: string, text: string, type: string): void {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = file;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /** File-name stem from the project name: letters, digits, dash, underscore. */
  const stem = (): string => name.trim().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || 'whistle';

  const sameBounds = (a: WhistleBounds, b: WhistleBounds): boolean =>
    JSON.stringify(a) === JSON.stringify(b);

  function currentProject(): Project {
    const w = plain(whistle);
    const defaults = defaultHoleBounds(optMode, w.holes.length, optProfile);
    const bounds = plain(optBounds);
    return {
      name,
      whistle: w,
      key: { midi: keyMidi },
      temperament,
      tuning: plain(tuning),
      air: plain(air),
      blowingLevel,
      optimization: { mode: optMode, profile: optProfile, bounds: sameBounds(bounds, defaults) ? null : bounds },
    };
  }

  function save(): void {
    try {
      const file = `${stem()}.json`;
      download(file, serializeProject(currentProject()), 'application/json');
      notice = { kind: 'ok', text: t.projectSaved(file) };
    } catch (e) {
      notice = { kind: 'error', text: describeWrite(e) };
    }
  }

  async function readFile(event: Event & { currentTarget: HTMLInputElement }): Promise<{ file: string; text: string } | null> {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (file === undefined) return null;
    try {
      return { file: file.name, text: await file.text() };
    } catch {
      notice = { kind: 'error', text: t.fileReadFailed };
      return null;
    } finally {
      input.value = ''; // the same file can be chosen again
    }
  }

  async function openProject(event: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    pendingTaper = null;
    const read = await readFile(event);
    if (read === null) return;
    try {
      const p = parseProject(read.text);
      let bounds = p.optimization.bounds;
      let ignored = false;
      const count = p.whistle.holes.length;
      const expected = defaultHoleBounds(p.optimization.mode, count, p.optimization.profile);
      if (bounds === null) bounds = expected;
      else if (bounds.lowerBound.length !== expected.lowerBound.length) {
        bounds = expected;
        ignored = true;
      }
      name = p.name;
      whistle = p.whistle;
      keyMidi = p.key.midi;
      temperament = p.temperament;
      tuning = p.tuning.map(copyNote);
      air = p.air;
      blowingLevel = p.blowingLevel;
      optMode = p.optimization.mode;
      optBounds = bounds;
      optProfile = p.optimization.profile;
      onloaded();
      notice = ignored
        ? { kind: 'warn', text: `${t.projectOpened(read.file)} ${t.projectBoundsIgnored}` }
        : { kind: 'ok', text: t.projectOpened(read.file) };
    } catch (e) {
      notice = { kind: 'error', text: describe(e) };
    }
  }

  function exportInstrument(): void {
    try {
      const file = `${stem()}-instrument.xml`;
      download(file, exportInstrumentXml(plain(whistle), { name: name.trim() || 'whistle' }), 'application/xml');
      notice = { kind: 'ok', text: t.xmlExported(file) };
    } catch (e) {
      notice = { kind: 'error', text: describeWrite(e) };
    }
  }

  function exportTuning(): void {
    try {
      const file = `${stem()}-tuning.xml`;
      download(file, exportTuningXml(plain(tuning), whistle.holes.length, { name: name.trim() || 'whistle' }), 'application/xml');
      notice = { kind: 'ok', text: t.xmlExported(file) };
    } catch (e) {
      notice = { kind: 'error', text: describeWrite(e) };
    }
  }

  function applyInstrument(text: string, file: string, simplifyBore: boolean): void {
    try {
      const imported = importInstrumentXml(text, { simplifyBore });
      whistle = imported.whistle;
      if (imported.name !== '') name = imported.name;
      pendingTaper = null;
      onloaded();
      notice = { kind: 'ok', text: t.xmlImportedInstrument(file), lost: imported.lost };
    } catch (e) {
      if (e instanceof WhistleXmlError && e.code === 'boreNotCylindrical' && !simplifyBore) {
        pendingTaper = { text, file };
        notice = null;
        return;
      }
      pendingTaper = null;
      notice = { kind: 'error', text: describe(e) };
    }
  }

  async function importInstrument(event: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    pendingTaper = null;
    const read = await readFile(event);
    if (read !== null) applyInstrument(read.text, read.file, false);
  }

  async function importTuning(event: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    pendingTaper = null;
    const read = await readFile(event);
    if (read === null) return;
    try {
      const imported = importTuningXml(read.text);
      // Measured limits already in the table are kept (by index, same note count) for notes the
      // file gives no fmin/fmax for; with another note count they are dropped and flagged.
      const old = plain(tuning);
      const hadMeasures = old.some((n) => n.frequencyMin != null || n.frequencyMax != null);
      const sameCount = old.length === imported.notes.length;
      tuning = imported.notes.map((n, i) => {
        const c = copyNote(n);
        const o = old[i];
        if (sameCount && o !== undefined && c.frequencyMin == null && c.frequencyMax == null) {
          if (o.frequencyMin != null) c.frequencyMin = o.frequencyMin;
          if (o.frequencyMax != null) c.frequencyMax = o.frequencyMax;
        }
        return c;
      });
      onloaded();
      const dropped = hadMeasures && !sameCount ? ` ${t.measuresDropped}` : '';
      const text = t.xmlImportedTuning(read.file, String(imported.notes.length)) + dropped;
      const holes = whistle.holes.length;
      notice =
        imported.numberOfHoles !== holes || dropped !== ''
          ? { kind: 'warn', text: imported.numberOfHoles !== holes ? `${text} ${t.xmlTuningHoles(String(imported.numberOfHoles), String(holes))}` : text, lost: imported.lost }
          : { kind: 'ok', text, lost: imported.lost };
    } catch (e) {
      notice = { kind: 'error', text: describe(e) };
    }
  }
</script>

<h3>{t.filesTitle}</h3>
<p>{t.filesIntro}</p>
<label class="inline">
  {t.projectName}
  <input type="text" bind:value={name} />
</label>
<div class="row">
  <button type="button" onclick={save}>{t.projectSave}</button>
  <label class="button">
    {t.projectOpen}
    <input type="file" accept=".json,application/json" onchange={openProject} />
  </label>
</div>

<h4>{t.xmlTitle}</h4>
<p class="muted">{t.xmlIntro} {t.xmlReplaces}</p>
<div class="row">
  <button type="button" onclick={exportInstrument}>{t.xmlExportInstrument}</button>
  <button type="button" onclick={exportTuning}>{t.xmlExportTuning}</button>
</div>
<div class="row">
  <label class="button">
    {t.xmlImportInstrument}
    <input type="file" accept=".xml,application/xml,text/xml" onchange={importInstrument} />
  </label>
  <label class="button">
    {t.xmlImportTuning}
    <input type="file" accept=".xml,application/xml,text/xml" onchange={importTuning} />
  </label>
</div>

{#if pendingTaper !== null}
  {@const pending = pendingTaper}
  <div class="taper" role="alertdialog" aria-label={t.taperTitle}>
    <strong>{t.taperTitle} ({pending.file})</strong>
    <p>{t.taperText}</p>
    <div class="row">
      <button type="button" onclick={() => applyInstrument(pending.text, pending.file, true)}>{t.taperConfirm}</button>
      <button type="button" onclick={() => (pendingTaper = null)}>{t.taperCancel}</button>
    </div>
  </div>
{/if}

{#if notice !== null}
  <div class="notice {notice.kind}" role={notice.kind === 'error' ? 'alert' : 'status'}>
    <p>{notice.text}</p>
    {#if notice.lost !== undefined && notice.lost.length > 0}
      <p>{t.lostTitle}</p>
      <ul>
        {#each notice.lost as code (code)}<li>{t.lostItems[code]}</li>{/each}
      </ul>
    {/if}
  </div>
{/if}

<style>
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0.5rem 0;
  }
  .inline {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
    flex-wrap: wrap;
  }
  button,
  .button {
    font: inherit;
    padding: 0.35rem 0.75rem;
    border: 1px solid var(--rule);
    border-radius: 0.25rem;
    cursor: pointer;
  }
  /* A label that looks like a button; the real file input stays reachable by keyboard. */
  .button {
    position: relative;
    display: inline-block;
  }
  .button input[type='file'] {
    position: absolute;
    inset: 0;
    opacity: 0;
    width: 100%;
    cursor: pointer;
  }
  .button:focus-within {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
  input[type='text'] {
    font: inherit;
    color: inherit;
    background: var(--paper);
    border: 1px solid var(--rule);
    padding: 0.25rem;
    min-width: 0;
  }
  .notice,
  .taper {
    margin: 0.5rem 0;
    padding: 0.25rem 0.75rem;
    border-left: 4px solid var(--rule);
  }
  .notice.warn,
  .taper {
    border-left-color: var(--alert);
    color: var(--alert);
  }
  .notice.error {
    border-left-color: var(--alert);
    color: var(--alert);
    font-weight: bold;
  }
  .muted {
    color: var(--muted);
  }
  @media print {
    :global(.files) {
      display: none;
    }
  }
</style>
