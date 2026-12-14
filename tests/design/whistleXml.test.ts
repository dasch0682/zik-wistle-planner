// Tests of the conversion whistle model <-> WIDesigner XML (src/engine/design/whistleXml.ts).
// Written for zik-wistle-planner, created 2026-12-14. License: GPL-3.0-or-later.
// References: the 12 files of fixtures/inputs/ (WIDesigner, GPL-3.0-or-later) and
// round trips; no Java output is involved.
// Modified 2026-12-14: unordered holes are sorted on import.

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { TargetNote } from '../../src/engine/design/design.ts';
import { diatonicTuning } from '../../src/engine/design/targetTuning.ts';
import { gonzatoLowC, gonzatoLowD, type WhistleDimensions } from '../../src/engine/design/whistle.ts';
import {
  exportInstrumentXml,
  exportTuningXml,
  exportWhistleXml,
  importInstrumentXml,
  importTuningXml,
  WhistleXmlError,
  type WhistleXmlErrorCode,
} from '../../src/engine/design/whistleXml.ts';
import { readInstrument } from '../../src/engine/xml/InstrumentXml.ts';

const dir = new URL('../../fixtures/inputs/', import.meta.url);
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.xml'))
  .map((f) => ({ f, xml: readFileSync(new URL(f, dir), 'utf8') }));
const rootOf = (xml: string): string =>
  /<(?:\w+:)?(instrument|tuning|constraints)[\s>]/.exec(xml.replace(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->/g, ''))![1]!;
const ofKind = (k: string) => files.filter((x) => rootOf(x.xml) === k);

/** Values only: the XML carries no origin. */
function values(w: WhistleDimensions): unknown {
  return JSON.parse(
    JSON.stringify(w, (k, v) => (k === 'origin' || k === 'caveat' ? undefined : v)),
  );
}

function codeOf(fn: () => unknown): WhistleXmlErrorCode {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(WhistleXmlError);
    return (e as WhistleXmlError).code;
  }
  throw new Error('no error thrown');
}

describe('whistle -> Instrument XML -> whistle', () => {
  const tweaked = gonzatoLowD();
  tweaked.plugRecess = { value: 0.3, origin: 'saisie' };
  tweaked.windowLength = { value: 8.1, origin: 'saisie' };
  tweaked.beta = { value: 0.4123, origin: 'saisie' };
  tweaked.wallThickness = { value: 1.7, origin: 'saisie' };

  it.each([
    ['Gonzato low D', gonzatoLowD()],
    ['Gonzato low C', gonzatoLowC()],
    ['tweaked', tweaked],
  ])('loses no value of the model: %s', (_n, w) => {
    const xml = exportInstrumentXml(w, { name: 'Test', description: 'a "test" & <more>' });
    const back = importInstrumentXml(xml);
    expect(values(back.whistle)).toEqual(values(w));
    expect(back.name).toBe('Test');
    expect(back.description).toBe('a "test" & <more>');
    expect(back.lost).toEqual([]);
    expect(back.whistle.length.origin).toBe('saisie');
  });

  it('writes the layout of the model: plug face, foot, one height, flange', () => {
    const w = gonzatoLowD();
    w.plugRecess = { value: 2, origin: 'saisie' };
    const instrument = readInstrument(exportInstrumentXml(w, { name: 'T' }));
    expect(instrument.getLengthType()).toBe('MM');
    expect(instrument.getBorePoint().map((p) => [p.getBorePosition(), p.getBoreDiameter()])).toEqual([
      [-10, 22],
      [544, 22],
    ]);
    expect(instrument.getHole().map((h) => [h.getBorePosition(), h.getDiameter(), h.getHeight()])[0]).toEqual([245, 9, 1.5]);
    expect(instrument.getTermination()!.getFlangeDiameter()).toBe(25);
    expect(instrument.getMouthpiece()!.getPosition()).toBe(0);
  });

  it('sorts unordered holes by position on import', () => {
    const w = gonzatoLowD();
    const shuffled = { ...w, holes: [3, 0, 5, 1, 4, 2].map((i) => w.holes[i]!) };
    const back = importInstrumentXml(exportInstrumentXml(shuffled, { name: 'S' }));
    expect(values(back.whistle)).toEqual(values(w));
  });

  it('survives random values of up to 4 decimals', () => {
    let seed = 12345;
    const rnd = (a: number, b: number): number => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return Math.round((a + (seed / 2147483648) * (b - a)) * 1e4) / 1e4;
    };
    for (let i = 0; i < 200; i++) {
      const w = gonzatoLowD();
      w.windowLength = { value: rnd(3, 12), origin: 'saisie' };
      w.plugRecess = { value: rnd(0, 6), origin: 'saisie' };
      w.length = { value: rnd(300, 700), origin: 'saisie' };
      w.holes = w.holes.map((h) => ({ position: { ...h.position, value: rnd(100, 500) }, diameter: h.diameter }));
      // The import returns the holes sorted by position.
      const sorted = { ...w, holes: [...w.holes].sort((a, b) => a.position.value - b.position.value) };
      expect(values(importInstrumentXml(exportInstrumentXml(w, { name: 'R' })).whistle)).toEqual(values(sorted));
    }
  });
});

describe('import of the instruments of fixtures/inputs/', () => {
  const instruments = ofKind('instrument');
  it('finds 3 instruments, 6 tunings and 3 constraints', () => {
    expect([instruments.length, ofKind('tuning').length, ofKind('constraints').length]).toEqual([3, 6, 3]);
  });

  it('reads FeadogMk1 (cylindrical) without loss of model values', () => {
    const r = importInstrumentXml(files.find((x) => x.f === 'FeadogMk1.xml')!.xml);
    expect(r.name).toBe('Feadog Mk 1');
    expect(r.whistle.length.value).toBe(265.5);
    expect(r.whistle.innerDiameter.value).toBe(12);
    expect(r.whistle.windowLength.value).toBe(5.2);
    expect(r.whistle.plugRecess.value).toBe(0);
    expect(r.whistle.wallThickness.value).toBe(0.35);
    expect(r.whistle.outerDiameter.value).toBe(12);
    expect(r.whistle.beta.value).toBe(0.522);
    expect(r.whistle.holes.map((h) => h.position.value)).toEqual([117.5, 138, 161, 183.5, 201, 226.5]);
    expect(r.lost.sort()).toEqual(['holeName']);
  });

  it.each(['SamplePVC-Whistle.xml', 'Optimized-D-Whistle.xml'])('%s: tapered head needs simplifyBore', (f) => {
    const xml = files.find((x) => x.f === f)!.xml;
    expect(codeOf(() => importInstrumentXml(xml))).toBe('boreNotCylindrical');
    const r = importInstrumentXml(xml, { simplifyBore: true });
    expect(r.lost).toContain('boreTaper');
    expect(r.lost).toContain('holeName');
    // The foot diameter of the file (Optimized-D-Whistle holds 11.899999999999993).
    expect(r.whistle.innerDiameter.value).toBeCloseTo(11.9, 9);
    expect(r.whistle.plugRecess.value).toBe(0);
    expect(r.whistle.holes).toHaveLength(6);
    // The simplified whistle writes and reads back identically.
    const again = importInstrumentXml(exportInstrumentXml(r.whistle, { name: r.name }));
    expect(values(again.whistle)).toEqual(values(r.whistle));
  });

  it('reports fippleFactor and intermediate bore points of Optimized-D-Whistle', () => {
    const r = importInstrumentXml(files.find((x) => x.f === 'Optimized-D-Whistle.xml')!.xml, { simplifyBore: true });
    expect(r.lost.sort()).toEqual(['borePointName', 'boreTaper', 'fippleFactor', 'holeName', 'intermediateBorePoints']);
  });

  it('converts other units to mm', () => {
    const xml = exportInstrumentXml(gonzatoLowD(), { name: 'T' });
    // Same instrument, in cm: the file values divided by 10.
    const cm = xml
      .replace('<lengthType>mm</lengthType>', '<lengthType>cm</lengthType>')
      .replace(/<(\w+)>(-?[\d.]+(?:e-?\d+)?)<\/\1>/g, (m, tag: string, v: string) =>
        ['borePosition', 'boreDiameter', 'diameter', 'height', 'flangeDiameter', 'windowLength', 'windowWidth', 'windowHeight', 'windwayLength', 'windwayHeight'].includes(tag)
          ? `<${tag}>${Number(v) / 10}</${tag}>`
          : m,
      );
    const r = importInstrumentXml(cm);
    const ref = gonzatoLowD();
    expect(r.whistle.length.value).toBeCloseTo(ref.length.value, 9);
    expect(r.whistle.holes[2]!.diameter.value).toBeCloseTo(9, 9);
    expect(r.whistle.plugRecess.value).toBe(0);
  });
});

describe('instrument import errors', () => {
  const base = (): string => exportInstrumentXml(gonzatoLowD(), { name: 'T' });

  it.each([
    ['not XML', '<instrument', 'xml'],
    ['a tuning', readFileSync(new URL('D5-Just.xml', dir), 'utf8'), 'xml'],
    ['a constraints file', ofKind('constraints')[0]!.xml, 'xml'],
    ['no mouthpiece', base().replace(/<mouthpiece>[\s\S]*<\/mouthpiece>/, ''), 'noMouthpiece'],
    ['no window height', base().replace(/<windowHeight>.*<\/windowHeight>/, ''), 'missingField'],
    ['no beta', base().replace(/<beta>.*<\/beta>/, ''), 'missingField'],
    ['mouthpiece off 0', base().replace('<position>0.0</position>', '<position>2.0</position>'), 'mouthpiecePosition'],
    ['no holes', base().replace(/<hole>[\s\S]*<\/hole>/, ''), 'noHoles'],
    ['unequal heights', base().replace('<height>1.5</height>', '<height>2.5</height>'), 'holeHeights'],
    ['plug in the window', base().replace('<borePosition>-8.0</borePosition>', '<borePosition>-3.0</borePosition>'), 'boreStart'],
    ['key on a hole', base().replace('</hole>', '<key/></hole>'), 'xml'],
  ])('%s', (_n, xml, code) => {
    expect(codeOf(() => importInstrumentXml(xml))).toBe(code);
  });
});

describe('target notes <-> Tuning XML', () => {
  const notes = (): TargetNote[] => {
    const n = diatonicTuning({ midi: 62 }, 'just');
    n[1]!.optimizationWeight = 0;
    n[2]!.optimizationWeight = 5;
    n[3]!.frequencyMin = 290.5;
    n[3]!.frequencyMax = 300.25;
    n[4]!.frequency = null;
    return n;
  };

  it('round-trips without loss', () => {
    const xml = exportTuningXml(notes(), 6, { name: 'D tuning', comment: 'c & <d>' });
    const r = importTuningXml(xml);
    expect(r.notes).toEqual(notes());
    expect(r.name).toBe('D tuning');
    expect(r.comment).toBe('c & <d>');
    expect(r.numberOfHoles).toBe(6);
    expect(r.lost).toEqual([]);
    expect(r.notes[0]).not.toHaveProperty('optimizationWeight');
  });

  it.each(ofKind('tuning').map((x) => [x.f, x.xml] as const))('imports %s and rewrites it identically', (_f, xml) => {
    const r = importTuningXml(xml);
    expect(r.notes.length).toBeGreaterThan(0);
    const again = importTuningXml(exportTuningXml(r.notes, r.numberOfHoles, { name: r.name, comment: r.comment }));
    expect(again.notes).toEqual(r.notes);
    expect(again.comment).toBe(r.comment);
  });

  it('refuses a fingering of the wrong length, no note, or an unnamed note', () => {
    expect(codeOf(() => exportTuningXml(notes(), 5, { name: 'x' }))).toBe('fingeringLength');
    expect(codeOf(() => exportTuningXml([], 6, { name: 'x' }))).toBe('noNotes');
    const xml = exportTuningXml(notes(), 6, { name: 'x' });
    expect(codeOf(() => importTuningXml(xml.replace(/<numberOfHoles>6</, '<numberOfHoles>5<')))).toBe('fingeringLength');
    expect(codeOf(() => importTuningXml('<x'))).toBe('xml');
  });

  it('reports openEnd as lost', () => {
    const xml = exportTuningXml(notes(), 6, { name: 'x' }).replace('<openHole>true</openHole>', '<openHole>true</openHole><openEnd>true</openEnd>');
    expect(importTuningXml(xml).lost).toEqual(['openEnd']);
  });
});

describe('both files of a project', () => {
  it('exports a pair that imports back to the same whistle and notes', () => {
    const w = gonzatoLowD();
    const notes = diatonicTuning({ midi: 62 }, 'equal');
    const out = exportWhistleXml(w, notes, { name: 'Low D' }, { name: 'Low D tuning' });
    expect(values(importInstrumentXml(out.instrument).whistle)).toEqual(values(w));
    expect(importTuningXml(out.tuning).notes).toEqual(notes);
  });
});
