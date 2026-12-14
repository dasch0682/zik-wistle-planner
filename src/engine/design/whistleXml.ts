// Conversion between the editable whistle model (WhistleDimensions + target notes) and
// the WIDesigner Instrument and Tuning XML, through the reader/writer of src/engine/xml/.
// Written for zik-wistle-planner, created 2026-12-14. License: GPL-3.0-or-later.
// Modified 2026-12-14: holes are sorted by position on import.
//
// Mapping, export (same layout as toInstrument in predictTuning.ts): the bore has two
// points, the plug face at -(windowLength + plugRecess) and the foot at `length`, both of
// diameter innerDiameter; every hole has height wallThickness; the flange diameter is
// outerDiameter; the mouthpiece is at position 0.
//
// Not in the model, so not read back (reported in `lost`): fippleFactor, hole names and
// innerCurvatureRadius, bore point names, intermediate bore points, a tapered bore (only
// with `simplifyBore`), per-hole heights (error), mouthpiece position other than 0
// (error), Tuning openEnd. The origin of a value is not in the XML: imported values get
// the origin 'saisie'. Values are compared at 1e-9 mm for plugRecess (derived by a
// subtraction).

import { BorePoint } from '../geometry/BorePoint.ts';
import { Fipple } from '../geometry/Fipple.ts';
import { Hole } from '../geometry/Hole.ts';
import { Instrument } from '../geometry/Instrument.ts';
import { Mouthpiece } from '../geometry/Mouthpiece.ts';
import { Termination } from '../geometry/Termination.ts';
import { Fingering } from '../note/Fingering.ts';
import { Note } from '../note/Note.ts';
import { Tuning } from '../note/Tuning.ts';
import { getMultiplierToMetres } from '../util/Constants.ts';
import { readInstrument, writeInstrument } from '../xml/InstrumentXml.ts';
import { readTuning, writeTuning } from '../xml/TuningXml.ts';
import { XmlError } from '../xml/XmlError.ts';
import type { TargetNote } from './design.ts';
import type { Dim, WhistleDimensions } from './whistle.ts';

export type WhistleXmlErrorCode =
  | 'xml' // not valid WIDesigner XML (detail: the reader's message)
  | 'noMouthpiece'
  | 'missingField' // an element the model needs is absent (path)
  | 'mouthpiecePosition' // mouthpiece not at position 0
  | 'noHoles' // wall thickness comes from the hole height
  | 'holeHeights' // holes of different heights
  | 'boreStart' // first bore point inside the window (plugRecess would be negative)
  | 'boreNotCylindrical' // diameters differ; retry with simplifyBore
  | 'noteName'
  | 'noNotes'
  | 'fingeringLength'; // a fingering does not have numberOfHoles entries

export class WhistleXmlError extends Error {
  readonly code: WhistleXmlErrorCode;
  readonly path: string;
  readonly detail?: string;

  constructor(code: WhistleXmlErrorCode, path: string, detail?: string) {
    super(`${code} at ${path}${detail === undefined ? '' : `: ${detail}`}`);
    this.name = 'WhistleXmlError';
    this.code = code;
    this.path = path;
    if (detail !== undefined) this.detail = detail;
  }
}

/** What the file holds that the model cannot keep. */
export type LostCode =
  | 'fippleFactor'
  | 'holeName'
  | 'holeInnerCurvatureRadius'
  | 'borePointName'
  | 'intermediateBorePoints'
  | 'boreTaper' // simplifyBore: the foot diameter was kept for the whole bore
  | 'openEnd';

const EPS = 1e-9;

// ---------------------------------------------------------------- instrument

export interface InstrumentMeta {
  name: string;
  description?: string | null;
}

/** The instrument of a whistle, in mm, as the writer takes it. */
export function whistleToInstrument(w: WhistleDimensions, meta: InstrumentMeta): Instrument {
  const instrument = new Instrument();
  instrument.setName(meta.name);
  if (meta.description !== undefined && meta.description !== null) instrument.setDescription(meta.description);
  instrument.setLengthType('MM');

  const fipple = new Fipple();
  fipple.setWindowLength(w.windowLength.value);
  fipple.setWindowWidth(w.windowWidth.value);
  fipple.setWindowHeight(w.windowHeight.value);
  fipple.setWindwayLength(w.windwayLength.value);
  fipple.setWindwayHeight(w.windwayHeight.value);
  const mouthpiece = new Mouthpiece();
  mouthpiece.setPosition(0);
  mouthpiece.setBeta(w.beta.value);
  mouthpiece.setFipple(fipple);
  instrument.setMouthpiece(mouthpiece);

  instrument.addBorePoint(new BorePoint(-(w.windowLength.value + w.plugRecess.value), w.innerDiameter.value));
  instrument.addBorePoint(new BorePoint(w.length.value, w.innerDiameter.value));
  for (const h of w.holes) instrument.addHole(new Hole(h.position.value, h.diameter.value, w.wallThickness.value));
  const termination = new Termination();
  termination.setFlangeDiameter(w.outerDiameter.value);
  instrument.setTermination(termination);
  return instrument;
}

export interface InstrumentImportOptions {
  /**
   * Accept a bore whose diameter changes (taper, head): keep the diameter of the foot
   * for the whole bore and report 'boreTaper'. Default false: error 'boreNotCylindrical'.
   */
  simplifyBore?: boolean;
}

export interface InstrumentImport {
  whistle: WhistleDimensions;
  name: string;
  description: string | null;
  /** Distinct codes of what the file holds and the model dropped. */
  lost: LostCode[];
}

/** Dimensions of an Instrument (any length unit) as a whistle in mm. Throws WhistleXmlError. */
export function instrumentToWhistle(instrument: Instrument, options: InstrumentImportOptions = {}): InstrumentImport {
  const lost = new Set<LostCode>();
  const unit = instrument.getLengthType();
  const factor = unit === 'MM' ? 1 : getMultiplierToMetres(unit) / 0.001;
  const mm = (v: number): number => (factor === 1 ? v : v * factor);
  const dim = (v: number): Dim => ({ value: v, origin: 'saisie' });
  const need = (v: number | null, path: string): number => {
    if (v === null) throw new WhistleXmlError('missingField', path);
    return mm(v);
  };

  const mouthpiece = instrument.getMouthpiece();
  const fipple = mouthpiece?.getFipple() ?? null;
  if (mouthpiece === null || fipple === null) throw new WhistleXmlError('noMouthpiece', 'instrument/mouthpiece');
  if (mouthpiece.getPosition() !== 0) throw new WhistleXmlError('mouthpiecePosition', 'instrument/mouthpiece/position');
  if (fipple.getFippleFactor() !== null) lost.add('fippleFactor');

  const windowLength = mm(fipple.getWindowLength());
  const windowWidth = mm(fipple.getWindowWidth());
  const windowHeight = need(fipple.getWindowHeight(), 'instrument/mouthpiece/fipple/windowHeight');
  const windwayLength = need(fipple.getWindwayLength(), 'instrument/mouthpiece/fipple/windwayLength');
  const windwayHeight = need(fipple.getWindwayHeight(), 'instrument/mouthpiece/fipple/windwayHeight');
  const beta = mouthpiece.getBeta();
  if (beta === null) throw new WhistleXmlError('missingField', 'instrument/mouthpiece/beta');

  const bore = [...instrument.getBorePoint()].sort((a, b) => a.getBorePosition() - b.getBorePosition());
  const first = bore[0];
  const last = bore[bore.length - 1];
  if (first === undefined || last === undefined || first === last) {
    throw new WhistleXmlError('missingField', 'instrument/borePoint');
  }
  if (bore.length > 2) lost.add('intermediateBorePoints');
  if (bore.some((p) => p.getName() !== null)) lost.add('borePointName');
  if (bore.some((p) => Math.abs(p.getBoreDiameter() - last.getBoreDiameter()) > EPS)) {
    if (options.simplifyBore !== true) throw new WhistleXmlError('boreNotCylindrical', 'instrument/borePoint');
    lost.add('boreTaper');
  }
  // Plug face = -(windowLength + plugRecess); rounded because it comes from a subtraction.
  const plugRecess = Math.round((-mm(first.getBorePosition()) - windowLength) * 1e9) / 1e9;
  if (plugRecess < 0) throw new WhistleXmlError('boreStart', 'instrument/borePoint[1]/borePosition');

  // Sorted by position, as Instrument.updateComponents does (makePositionList(hole)).
  const holes = [...instrument.getHole()].sort((a, b) => a.getBorePosition() - b.getBorePosition());
  const firstHole = holes[0];
  if (firstHole === undefined) throw new WhistleXmlError('noHoles', 'instrument/hole');
  if (holes.some((h) => h.getHeight() !== firstHole.getHeight())) {
    throw new WhistleXmlError('holeHeights', 'instrument/hole/height');
  }
  if (holes.some((h) => h.getName() !== null)) lost.add('holeName');
  if (holes.some((h) => h.getInnerCurvatureRadius() !== null)) lost.add('holeInnerCurvatureRadius');

  const termination = instrument.getTermination();
  if (termination === null) throw new WhistleXmlError('missingField', 'instrument/termination');

  const whistle: WhistleDimensions = {
    innerDiameter: dim(mm(last.getBoreDiameter())),
    length: dim(mm(last.getBorePosition())),
    wallThickness: dim(mm(firstHole.getHeight())),
    outerDiameter: dim(mm(termination.getFlangeDiameter())),
    windowLength: dim(windowLength),
    windowWidth: dim(windowWidth),
    windowHeight: dim(windowHeight),
    windwayHeight: dim(windwayHeight),
    windwayLength: dim(windwayLength),
    plugRecess: dim(plugRecess),
    beta: dim(beta),
    holes: holes.map((h) => ({ position: dim(mm(h.getBorePosition())), diameter: dim(mm(h.getDiameter())) })),
  };
  return { whistle, name: instrument.getName() ?? '', description: instrument.getDescription(), lost: [...lost] };
}

/** Instrument XML text of a whistle. */
export function exportInstrumentXml(w: WhistleDimensions, meta: InstrumentMeta): string {
  return writeInstrument(whistleToInstrument(w, meta));
}

/** Reads an Instrument XML file as a whistle. Throws WhistleXmlError (code 'xml' for bad XML). */
export function importInstrumentXml(xml: string, options: InstrumentImportOptions = {}): InstrumentImport {
  let instrument: Instrument;
  try {
    instrument = readInstrument(xml);
  } catch (e) {
    throw asXmlError(e);
  }
  return instrumentToWhistle(instrument, options);
}

// -------------------------------------------------------------------- tuning

export interface TuningMeta {
  name: string;
  comment?: string | null;
}

/** The Tuning of target notes; `holes` is numberOfHoles. Throws WhistleXmlError. */
export function notesToTuning(notes: readonly TargetNote[], holes: number, meta: TuningMeta): Tuning {
  if (notes.length === 0) throw new WhistleXmlError('noNotes', 'tuning/fingering');
  const tuning = new Tuning();
  tuning.setName(meta.name);
  if (meta.comment !== undefined && meta.comment !== null) tuning.setComment(meta.comment);
  tuning.setNumberOfHoles(holes);
  notes.forEach((target, i) => {
    if (target.openHole.length !== holes) {
      throw new WhistleXmlError('fingeringLength', `tuning/fingering[${i + 1}]`, `${target.openHole.length} of ${holes}`);
    }
    const note = new Note();
    note.setName(target.name);
    note.setFrequency(target.frequency);
    note.setFrequencyMin(target.frequencyMin ?? null);
    note.setFrequencyMax(target.frequencyMax ?? null);
    const fingering = new Fingering();
    fingering.setNote(note);
    fingering.setOpenHole([...target.openHole]);
    fingering.setOptimizationWeight(target.optimizationWeight ?? null);
    tuning.addFingering(fingering);
  });
  return tuning;
}

export interface TuningImport {
  notes: TargetNote[];
  name: string;
  comment: string | null;
  numberOfHoles: number;
  lost: LostCode[];
}

/** Target notes of a Tuning. Absent min, max and weight stay absent (not null). Throws WhistleXmlError. */
export function tuningToNotes(tuning: Tuning): TuningImport {
  const lost = new Set<LostCode>();
  const holes = tuning.getNumberOfHoles();
  const notes = tuning.getFingering().map((fingering, i): TargetNote => {
    const path = `tuning/fingering[${i + 1}]`;
    const note = fingering.getNote();
    const name = note?.getName() ?? null;
    if (note === null || name === null) throw new WhistleXmlError('noteName', `${path}/note/name`);
    const openHole = [...fingering.getOpenHole()];
    if (openHole.length !== holes) throw new WhistleXmlError('fingeringLength', path, `${openHole.length} of ${holes}`);
    if (fingering.getOpenEnd() !== null) lost.add('openEnd');
    const target: TargetNote = { name, frequency: note.getFrequency(), openHole };
    if (note.getFrequencyMin() !== null) target.frequencyMin = note.getFrequencyMin();
    if (note.getFrequencyMax() !== null) target.frequencyMax = note.getFrequencyMax();
    const weight = fingering.getStoredOptimizationWeight();
    if (weight !== null) target.optimizationWeight = weight;
    return target;
  });
  if (notes.length === 0) throw new WhistleXmlError('noNotes', 'tuning/fingering');
  return { notes, name: tuning.getName() ?? '', comment: tuning.getComment(), numberOfHoles: holes, lost: [...lost] };
}

/** Tuning XML text of target notes; `holes` is numberOfHoles. */
export function exportTuningXml(notes: readonly TargetNote[], holes: number, meta: TuningMeta): string {
  return writeTuning(notesToTuning(notes, holes, meta));
}

/** Reads a Tuning XML file. Throws WhistleXmlError (code 'xml' for bad XML). */
export function importTuningXml(xml: string): TuningImport {
  let tuning: Tuning;
  try {
    tuning = readTuning(xml);
  } catch (e) {
    throw asXmlError(e);
  }
  return tuningToNotes(tuning);
}

function asXmlError(e: unknown): unknown {
  return e instanceof XmlError ? new WhistleXmlError('xml', '', e.message) : e;
}

/** Both files of a project: the whistle and its target tuning. */
export function exportWhistleXml(
  w: WhistleDimensions,
  notes: readonly TargetNote[],
  instrument: InstrumentMeta,
  tuning: TuningMeta,
): { instrument: string; tuning: string } {
  return {
    instrument: exportInstrumentXml(w, instrument),
    tuning: exportTuningXml(notes, w.holes.length, tuning),
  };
}
