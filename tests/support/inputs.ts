// Test helper (not engine code): builds Instrument and Tuning objects from the XML
// files of fixtures/inputs/, as the Java fixtures program read them. The engine XML
// reader is a later task (docs/analyse-java.md §10, step 16); this minimal parser
// only knows the elements present in fixtures/inputs/. Numbers are parsed with
// Number(), which rounds decimal strings like Java Double.parseDouble.
// Instruments are returned in the file unit (mm), not yet converted to metres.
// Modified 2026-12-14: also reads the derived XML of fixtures/java/branches/.

import { readFileSync } from 'node:fs';
import { BorePoint } from '../../src/engine/geometry/BorePoint.ts';
import { Fipple } from '../../src/engine/geometry/Fipple.ts';
import { Hole } from '../../src/engine/geometry/Hole.ts';
import { Instrument } from '../../src/engine/geometry/Instrument.ts';
import { Mouthpiece } from '../../src/engine/geometry/Mouthpiece.ts';
import { Termination } from '../../src/engine/geometry/Termination.ts';
import { Fingering } from '../../src/engine/note/Fingering.ts';
import { Note } from '../../src/engine/note/Note.ts';
import { Tuning } from '../../src/engine/note/Tuning.ts';
import type { LengthType } from '../../src/engine/util/Constants.ts';

/** One entry of fixtures/java/index.json `cases`. */
export interface FixtureCase {
  id: string;
  note: string;
  instrument: string;
  tuning: string;
  tuningFixture: string;
  bricksFixture: string;
}

/** The 5 cases of fixtures/java/index.json, in file order. */
export const cases: FixtureCase[] = JSON.parse(
  readFileSync(new URL('../../fixtures/java/index.json', import.meta.url), 'utf8'),
).cases;

export const caseIds: string[] = cases.map((c) => c.id);

export function getCase(id: string): FixtureCase {
  const found = cases.find((c) => c.id === id);
  if (!found) throw new Error(`unknown fixture case ${id}`);
  return found;
}

function readInput(file: string): string {
  // Derived inputs written by the Java program (fixtures/java/branches/*.xml).
  if (file.startsWith('fixtures/java/')) {
    return readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
  }
  const name = file.replace(/^fixtures\/inputs\//, '');
  const withExt = name.endsWith('.xml') ? name : `${name}.xml`;
  return readFileSync(new URL(`../../fixtures/inputs/${withExt}`, import.meta.url), 'utf8');
}

function blocks(element: string, xml: string): string[] {
  return [...xml.matchAll(new RegExp(`<${element}>([\\s\\S]*?)</${element}>`, 'g'))].map((m) => m[1]!);
}

function text(element: string, xml: string): string | null {
  return blocks(element, xml)[0] ?? null;
}

function num(element: string, xml: string): number {
  const value = text(element, xml);
  if (value === null) throw new Error(`missing <${element}>`);
  return Number(value);
}

function optNum(element: string, xml: string): number | null {
  const value = text(element, xml);
  return value === null ? null : Number(value);
}

/** Removes the listed child elements, to read the top-level ones. */
function strip(xml: string, elements: string[]): string {
  return elements.reduce((acc, e) => acc.replace(new RegExp(`<${e}>[\\s\\S]*?</${e}>`, 'g'), ''), xml);
}

/**
 * Instrument from fixtures/inputs/<file> (name with or without `.xml`, or the
 * `fixtures/inputs/...` path of index.json). Lengths in the unit of the file.
 */
export function loadInstrument(file: string): Instrument {
  const xml = readInput(file);
  const top = strip(xml, ['mouthpiece', 'borePoint', 'hole', 'termination']);
  const instrument = new Instrument();
  instrument.setName(text('name', top));
  instrument.setDescription(text('description', top));
  const lengthType = text('lengthType', top);
  if (lengthType !== null) instrument.setLengthType(lengthType.trim().toUpperCase() as LengthType);

  const block = text('mouthpiece', xml)!;
  const f = text('fipple', block)!;
  const fipple = new Fipple();
  fipple.setWindowLength(num('windowLength', f));
  fipple.setWindowWidth(num('windowWidth', f));
  fipple.setFippleFactor(optNum('fippleFactor', f));
  fipple.setWindowHeight(optNum('windowHeight', f));
  fipple.setWindwayLength(optNum('windwayLength', f));
  fipple.setWindwayHeight(optNum('windwayHeight', f));
  const mouthpiece = new Mouthpiece();
  mouthpiece.setPosition(num('position', block));
  mouthpiece.setBeta(optNum('beta', block));
  mouthpiece.setFipple(fipple);
  instrument.setMouthpiece(mouthpiece);

  for (const point of blocks('borePoint', xml)) {
    instrument.addBorePoint(new BorePoint(num('borePosition', point), num('boreDiameter', point)));
  }
  for (const h of blocks('hole', xml)) {
    const hole = new Hole(num('borePosition', h), num('diameter', h), num('height', h));
    hole.setName(text('name', h));
    instrument.addHole(hole);
  }
  const termination = new Termination();
  termination.setFlangeDiameter(num('flangeDiameter', text('termination', xml)!));
  instrument.setTermination(termination);
  return instrument;
}

/** Tuning from fixtures/inputs/<file> (same naming rules as loadInstrument). */
export function loadTuning(file: string): Tuning {
  const xml = readInput(file);
  const top = strip(xml, ['fingering']);
  const tuning = new Tuning();
  tuning.setName(text('name', top));
  tuning.setComment(text('comment', top));
  tuning.setNumberOfHoles(num('numberOfHoles', top));
  for (const block of blocks('fingering', xml)) {
    const n = text('note', block)!;
    const note = new Note();
    note.setName(text('name', n));
    note.setFrequency(optNum('frequency', n));
    note.setFrequencyMin(optNum('frequencyMin', n));
    note.setFrequencyMax(optNum('frequencyMax', n));
    const fingering = new Fingering();
    fingering.setNote(note);
    const rest = strip(block, ['note']);
    for (const open of blocks('openHole', rest)) fingering.addOpenHole(open.trim() === 'true');
    const openEnd = text('openEnd', rest);
    if (openEnd !== null) fingering.setOpenEnd(openEnd.trim() === 'true');
    fingering.setOptimizationWeight(optNum('optimizationWeight', rest));
    tuning.addFingering(fingering);
  }
  return tuning;
}

/** Instrument and tuning of a case of fixtures/java/index.json. */
export function loadCase(id: string): { instrument: Instrument; tuning: Tuning } {
  const c = getCase(id);
  return { instrument: loadInstrument(c.instrument), tuning: loadTuning(c.tuning) };
}
