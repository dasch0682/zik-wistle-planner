// Reader and writer of the Instrument XML of WIDesigner.
//
// Source: com/wwidesigner/geometry/bind/Instrument.xsd, the JAXB classes of
// com/wwidesigner/geometry/bind/ and com/wwidesigner/util/BindFactory.java, commit
// 786ca5b of https://github.com/edwardkort/WWIDesigner (copyright and authors of the
// WIDesigner program: Edward Kort, Antoine Lefebvre, Burton Patkau, GPL v3 or later).
// Modified 2026-12-14: rewritten in TypeScript for zik-wistle-planner (own XML
// parser instead of JAXB, no Dozer copy, hand-made checks instead of XSD validation).
// License: GPL-3.0-or-later.
//
// As in Java, the file unit (lengthType) is kept and values are not converted.
// Supported: fipple mouthpiece. Rejected with an explicit error: embouchureHole,
// singleReed, doubleReed, lipReed and hole <key>, which the whistle does not use.

import { BorePoint } from '../geometry/BorePoint.ts';
import { Fipple } from '../geometry/Fipple.ts';
import { Hole } from '../geometry/Hole.ts';
import { Instrument } from '../geometry/Instrument.ts';
import { Mouthpiece } from '../geometry/Mouthpiece.ts';
import { Termination } from '../geometry/Termination.ts';
import type { LengthType } from '../util/Constants.ts';
import { XmlError } from './XmlError.ts';
import { parseXml, type XmlElement } from './XmlParser.ts';
import {
  all,
  checkChildren,
  checkRoot,
  doubleOf,
  optional,
  required,
  stringOf,
  XmlOut,
} from './xmlSupport.ts';

export const INSTRUMENT_NAMESPACE = 'http://www.wwidesigner.com/Instrument';

const LENGTH_TYPES: readonly LengthType[] = ['MM', 'IN', 'M', 'CM', 'FT'];
const UNSUPPORTED_MOUTHPIECES = ['embouchureHole', 'singleReed', 'doubleReed', 'lipReed'];

/** Reads an instrument, in the unit of the file. Throws XmlError if the XML is invalid. */
export function readInstrument(xml: string): Instrument {
  const root = parseXml(xml);
  checkRoot(root, 'instrument', INSTRUMENT_NAMESPACE);
  checkChildren(root, 'instrument', [
    'name',
    'description',
    'lengthType',
    'mouthpiece',
    'borePoint',
    'hole',
    'termination',
  ]);

  const instrument = new Instrument();
  instrument.setName(stringOf(required(root, 'instrument', 'name'), 'instrument/name'));
  const description = optional(root, 'instrument', 'description');
  if (description !== null) instrument.setDescription(stringOf(description, 'instrument/description'));

  const lengthText = stringOf(required(root, 'instrument', 'lengthType'), 'instrument/lengthType').trim();
  const lengthType = lengthText.toUpperCase() as LengthType;
  if (lengthText !== lengthText.toLowerCase() || !LENGTH_TYPES.includes(lengthType)) {
    throw new XmlError(`<instrument/lengthType>: '${lengthText}' is not one of mm, in, m, cm, ft`);
  }
  instrument.setLengthType(lengthType);

  const mouthpiece = optional(root, 'instrument', 'mouthpiece');
  if (mouthpiece !== null) instrument.setMouthpiece(readMouthpiece(mouthpiece));

  const borePoints = all(root, 'borePoint');
  if (borePoints.length === 0) throw new XmlError('<instrument>: required element <borePoint> is missing');
  borePoints.forEach((p, i) => instrument.addBorePoint(readBorePoint(p, `instrument/borePoint[${i + 1}]`)));
  all(root, 'hole').forEach((h, i) => instrument.addHole(readHole(h, `instrument/hole[${i + 1}]`)));

  const termination = required(root, 'instrument', 'termination');
  checkChildren(termination, 'instrument/termination', ['flangeDiameter']);
  const flange = required(termination, 'instrument/termination', 'flangeDiameter');
  const t = new Termination();
  t.setFlangeDiameter(doubleOf(flange, 'instrument/termination/flangeDiameter', 'zeroOrMore'));
  instrument.setTermination(t);
  return instrument;
}

function readMouthpiece(element: XmlElement): Mouthpiece {
  const path = 'instrument/mouthpiece';
  checkChildren(element, path, ['position', 'fipple', 'beta', ...UNSUPPORTED_MOUTHPIECES]);
  for (const name of UNSUPPORTED_MOUTHPIECES) {
    if (optional(element, path, name) !== null) {
      throw new XmlError(`<${path}>: <${name}> is not supported, only <fipple>`);
    }
  }
  const mouthpiece = new Mouthpiece();
  mouthpiece.setPosition(doubleOf(required(element, path, 'position'), `${path}/position`));

  const f = required(element, path, 'fipple');
  const fp = `${path}/fipple`;
  checkChildren(f, fp, [
    'windowLength',
    'windowWidth',
    'fippleFactor',
    'windowHeight',
    'windwayLength',
    'windwayHeight',
  ]);
  const fipple = new Fipple();
  const positive = (name: string): number | null => {
    const e = optional(f, fp, name);
    return e === null ? null : doubleOf(e, `${fp}/${name}`, 'moreThanZero');
  };
  fipple.setWindowLength(doubleOf(required(f, fp, 'windowLength'), `${fp}/windowLength`, 'moreThanZero'));
  fipple.setWindowWidth(doubleOf(required(f, fp, 'windowWidth'), `${fp}/windowWidth`, 'moreThanZero'));
  fipple.setFippleFactor(positive('fippleFactor'));
  fipple.setWindowHeight(positive('windowHeight'));
  fipple.setWindwayLength(positive('windwayLength'));
  fipple.setWindwayHeight(positive('windwayHeight'));

  const beta = optional(element, path, 'beta');
  let betaValue: number | null = null;
  if (beta !== null) {
    betaValue = doubleOf(beta, `${path}/beta`);
    if (!(betaValue >= -1)) throw new XmlError(`<${path}/beta>: ${betaValue} must be -1 or more`);
  }
  // Same order as the minimal test reader; the gain factor depends on both.
  mouthpiece.setBeta(betaValue);
  mouthpiece.setFipple(fipple);
  return mouthpiece;
}

function readBorePoint(element: XmlElement, path: string): BorePoint {
  checkChildren(element, path, ['name', 'borePosition', 'boreDiameter']);
  const point = new BorePoint(
    doubleOf(required(element, path, 'borePosition'), `${path}/borePosition`),
    doubleOf(required(element, path, 'boreDiameter'), `${path}/boreDiameter`, 'zeroOrMore'),
  );
  const name = optional(element, path, 'name');
  if (name !== null) point.setName(stringOf(name, `${path}/name`));
  return point;
}

function readHole(element: XmlElement, path: string): Hole {
  checkChildren(element, path, ['name', 'borePosition', 'diameter', 'height', 'innerCurvatureRadius', 'key']);
  if (optional(element, path, 'key') !== null) {
    throw new XmlError(`<${path}>: <key> is not supported`);
  }
  const hole = new Hole(
    doubleOf(required(element, path, 'borePosition'), `${path}/borePosition`),
    doubleOf(required(element, path, 'diameter'), `${path}/diameter`, 'moreThanZero'),
    doubleOf(required(element, path, 'height'), `${path}/height`, 'moreThanZero'),
  );
  const name = optional(element, path, 'name');
  if (name !== null) hole.setName(stringOf(name, `${path}/name`));
  const radius = optional(element, path, 'innerCurvatureRadius');
  if (radius !== null) {
    hole.setInnerCurvatureRadius(doubleOf(radius, `${path}/innerCurvatureRadius`, 'zeroOrMore'));
  }
  return hole;
}

/**
 * Writes an instrument in the unit it holds (lengthType), in the layout of the
 * Java marshaller. Throws XmlError if a required part is missing.
 */
export function writeInstrument(instrument: Instrument): string {
  const name = instrument.getName();
  if (name === null) throw new XmlError('<instrument/name> is required');
  const termination = instrument.getTermination();
  if (termination === null) throw new XmlError('<instrument/termination> is required');
  if (instrument.getBorePoint().length === 0) throw new XmlError('<instrument/borePoint> is required');

  const out = new XmlOut();
  out.open('ns2:instrument', ` xmlns:ns2="${INSTRUMENT_NAMESPACE}"`);
  out.text('name', name);
  out.optionalText('description', instrument.getDescription());
  out.text('lengthType', instrument.getLengthType().toLowerCase());

  const mouthpiece = instrument.getMouthpiece();
  if (mouthpiece !== null) {
    const fipple = mouthpiece.getFipple();
    if (fipple === null) throw new XmlError('<instrument/mouthpiece/fipple> is required');
    out.open('mouthpiece');
    out.double('position', mouthpiece.getPosition());
    out.open('fipple');
    out.double('windowLength', fipple.getWindowLength());
    out.double('windowWidth', fipple.getWindowWidth());
    out.optionalDouble('fippleFactor', fipple.getFippleFactor());
    out.optionalDouble('windowHeight', fipple.getWindowHeight());
    out.optionalDouble('windwayLength', fipple.getWindwayLength());
    out.optionalDouble('windwayHeight', fipple.getWindwayHeight());
    out.close('fipple');
    out.optionalDouble('beta', mouthpiece.getBeta());
    out.close('mouthpiece');
  }

  for (const point of instrument.getBorePoint()) {
    out.open('borePoint');
    out.optionalText('name', point.getName());
    out.double('borePosition', point.getBorePosition());
    out.double('boreDiameter', point.getBoreDiameter());
    out.close('borePoint');
  }
  for (const hole of instrument.getHole()) {
    out.open('hole');
    out.optionalText('name', hole.getName());
    out.double('borePosition', hole.getBorePosition());
    out.double('diameter', hole.getDiameter());
    out.double('height', hole.getHeight());
    out.optionalDouble('innerCurvatureRadius', hole.getInnerCurvatureRadius());
    out.close('hole');
  }
  out.open('termination');
  out.double('flangeDiameter', termination.getFlangeDiameter());
  out.close('termination');
  out.close('ns2:instrument');
  return out.toString();
}
