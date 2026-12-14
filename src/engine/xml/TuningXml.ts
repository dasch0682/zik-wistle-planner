// Reader and writer of the Tuning XML of WIDesigner.
//
// Source: com/wwidesigner/note/bind/Tuning.xsd (types Tuning, Fingering, Note), the
// JAXB classes of com/wwidesigner/note/bind/ and com/wwidesigner/util/BindFactory.java,
// commit 786ca5b of https://github.com/edwardkort/WWIDesigner (copyright and authors
// of the WIDesigner program: Edward Kort, Antoine Lefebvre, Burton Patkau, GPL v3 or
// later).
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner (own XML
// parser instead of JAXB, hand-made checks instead of XSD validation).
// License: GPL-3.0-or-later.
//
// Only the root element <tuning> is read. Scale, temperament, scaleSymbolList and
// fingeringPattern roots are not used by the whistle.

import { Fingering } from '../note/Fingering.ts';
import { Note } from '../note/Note.ts';
import { Tuning } from '../note/Tuning.ts';
import { XmlError } from './XmlError.ts';
import { parseXml, type XmlElement } from './XmlParser.ts';
import {
  all,
  booleanOf,
  checkChildren,
  checkRoot,
  doubleOf,
  integerOf,
  optional,
  required,
  stringOf,
  XmlOut,
} from './xmlSupport.ts';

export const TUNING_NAMESPACE = 'http://www.wwidesigner.com/Tuning';

/** Reads a tuning. Throws XmlError if the XML is invalid. */
export function readTuning(xml: string): Tuning {
  const root = parseXml(xml);
  checkRoot(root, 'tuning', TUNING_NAMESPACE);
  checkChildren(root, 'tuning', ['name', 'comment', 'numberOfHoles', 'fingering']);

  const tuning = new Tuning();
  tuning.setName(stringOf(required(root, 'tuning', 'name'), 'tuning/name'));
  const comment = optional(root, 'tuning', 'comment');
  if (comment !== null) tuning.setComment(stringOf(comment, 'tuning/comment'));
  tuning.setNumberOfHoles(integerOf(required(root, 'tuning', 'numberOfHoles'), 'tuning/numberOfHoles', true));

  const fingerings = all(root, 'fingering');
  if (fingerings.length === 0) throw new XmlError('<tuning>: required element <fingering> is missing');
  fingerings.forEach((f, i) => tuning.addFingering(readFingering(f, `tuning/fingering[${i + 1}]`)));
  return tuning;
}

function readFingering(element: XmlElement, path: string): Fingering {
  checkChildren(element, path, ['note', 'openHole', 'openEnd', 'optimizationWeight']);
  const fingering = new Fingering();
  fingering.setNote(readNote(required(element, path, 'note'), `${path}/note`));
  all(element, 'openHole').forEach((e, i) => fingering.addOpenHole(booleanOf(e, `${path}/openHole[${i + 1}]`)));
  const openEnd = optional(element, path, 'openEnd');
  if (openEnd !== null) fingering.setOpenEnd(booleanOf(openEnd, `${path}/openEnd`));
  const weight = optional(element, path, 'optimizationWeight');
  if (weight !== null) fingering.setOptimizationWeight(integerOf(weight, `${path}/optimizationWeight`, false));
  return fingering;
}

function readNote(element: XmlElement, path: string): Note {
  checkChildren(element, path, ['name', 'frequency', 'frequencyMin', 'frequencyMax']);
  const note = new Note();
  note.setName(stringOf(required(element, path, 'name'), `${path}/name`));
  const value = (name: string): number | null => {
    const e = optional(element, path, name);
    return e === null ? null : doubleOf(e, `${path}/${name}`);
  };
  note.setFrequency(value('frequency'));
  note.setFrequencyMin(value('frequencyMin'));
  note.setFrequencyMax(value('frequencyMax'));
  return note;
}

/** Writes a tuning in the layout of the Java marshaller. Throws XmlError if a required part is missing. */
export function writeTuning(tuning: Tuning): string {
  const name = tuning.getName();
  if (name === null) throw new XmlError('<tuning/name> is required');
  if (tuning.getFingering().length === 0) throw new XmlError('<tuning/fingering> is required');

  const out = new XmlOut();
  out.open('ns2:tuning', ` xmlns:ns2="${TUNING_NAMESPACE}"`);
  out.text('name', name);
  out.optionalText('comment', tuning.getComment());
  out.text('numberOfHoles', String(tuning.getNumberOfHoles()));
  for (const fingering of tuning.getFingering()) {
    const note = fingering.getNote();
    if (note === null || note.getName() === null) throw new XmlError('<tuning/fingering/note/name> is required');
    out.open('fingering');
    out.open('note');
    out.text('name', note.getName()!);
    out.optionalDouble('frequency', note.getFrequency());
    out.optionalDouble('frequencyMin', note.getFrequencyMin());
    out.optionalDouble('frequencyMax', note.getFrequencyMax());
    out.close('note');
    for (const open of fingering.getOpenHole()) out.text('openHole', String(open));
    const openEnd = fingering.getOpenEnd();
    if (openEnd !== null) out.text('openEnd', String(openEnd));
    // getOptimizationWeight() would turn "unset" into 1: write the stored value instead.
    const weight = fingering.getStoredOptimizationWeight();
    if (weight !== null && !Number.isInteger(weight)) {
      throw new XmlError('<tuning/fingering/optimizationWeight> must be an integer');
    }
    if (weight !== null) out.text('optimizationWeight', String(weight));
    out.close('fingering');
  }
  out.close('ns2:tuning');
  return out.toString();
}
