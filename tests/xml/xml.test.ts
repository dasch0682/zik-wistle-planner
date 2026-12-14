// Tests of the XML reader and writer (src/engine/xml). No Java fixture holds the
// output of the Java marshaller, so the references are: (1) the objects built by the
// minimal reader tests/support/inputs.ts, which the Java fixtures program matched;
// (2) read-write-read identity.
// Modified 2026-12-14: created.

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readInstrument, writeInstrument } from '../../src/engine/xml/InstrumentXml.ts';
import { readTuning, writeTuning } from '../../src/engine/xml/TuningXml.ts';
import { XmlError } from '../../src/engine/xml/XmlError.ts';
import { loadInstrument, loadTuning } from '../support/inputs.ts';

const inputsDir = new URL('../../fixtures/inputs/', import.meta.url);
const branchesDir = new URL('../../fixtures/java/branches/', import.meta.url);

interface XmlFile {
  /** Argument of loadInstrument / loadTuning. */
  ref: string;
  xml: string;
  kind: 'instrument' | 'tuning' | 'constraints';
}

function listFiles(dir: URL, refPrefix: string): XmlFile[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.xml'))
    .map((f) => {
      const xml = readFileSync(new URL(f, dir), 'utf8');
      const root = /<(?:\w+:)?(instrument|tuning|\w+)[\s>]/.exec(xml.replace(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->/g, ''))![1]!;
      const kind = root === 'instrument' || root === 'tuning' ? root : 'constraints';
      return { ref: `${refPrefix}${f}`, xml, kind } as XmlFile;
    });
}

const files = [...listFiles(inputsDir, ''), ...listFiles(branchesDir, 'fixtures/java/branches/')];
const instruments = files.filter((f) => f.kind === 'instrument');
const tunings = files.filter((f) => f.kind === 'tuning');

describe('XML files', () => {
  it('finds the 12 inputs and the derived files', () => {
    expect(files.filter((f) => !f.ref.includes('/'))).toHaveLength(12);
    expect(instruments.length).toBeGreaterThanOrEqual(12);
    expect(tunings.length).toBeGreaterThanOrEqual(5);
  });

  it.each(instruments.map((f) => [f.ref, f] as const))('reads the instrument %s like tests/support/inputs.ts', (_ref, f) => {
    // The minimal reader ignores <borePoint><name>; the engine reader keeps it.
    const read = readInstrument(f.xml);
    const names = read.getBorePoint().map((p) => p.getName());
    read.getBorePoint().forEach((p) => p.setName(null));
    expect(read).toEqual(loadInstrument(f.ref));
    expect(names).toEqual([...f.xml.matchAll(/<borePoint>\s*(?:<name>([^<]*)<\/name>)?/g)].map((m) => m[1] ?? null));
  });

  it.each(tunings.map((f) => [f.ref, f] as const))('reads the tuning %s like tests/support/inputs.ts', (_ref, f) => {
    expect(readTuning(f.xml)).toEqual(loadTuning(f.ref));
  });

  it.each(instruments.map((f) => [f.ref, f] as const))('round trip of the instrument %s', (_ref, f) => {
    const first = readInstrument(f.xml);
    const text = writeInstrument(first);
    expect(readInstrument(text)).toEqual(first);
    expect(writeInstrument(readInstrument(text))).toBe(text);
  });

  it.each(tunings.map((f) => [f.ref, f] as const))('round trip of the tuning %s', (_ref, f) => {
    const first = readTuning(f.xml);
    const text = writeTuning(first);
    expect(readTuning(text)).toEqual(first);
    expect(writeTuning(readTuning(text))).toBe(text);
  });

  it('rejects the constraints files with a clear message', () => {
    const c = files.filter((f) => f.kind === 'constraints');
    expect(c).toHaveLength(3);
    for (const f of c) expect(() => readInstrument(f.xml)).toThrow(/root element <constraints> found, <instrument> expected/);
  });
});

const sample = readFileSync(new URL('SamplePVC-Whistle.xml', inputsDir), 'utf8');
const sampleTuning = readFileSync(new URL('SamplePVC-tuning.xml', inputsDir), 'utf8');

describe('values', () => {
  it('keeps the unit of the file', () => {
    const instrument = readInstrument(sample);
    expect(instrument.getLengthType()).toBe('MM');
    expect(instrument.getHole()[0]!.getBorePosition()).toBe(117);
    expect(writeInstrument(instrument)).toContain('<lengthType>mm</lengthType>');
    expect(writeInstrument(instrument)).toContain('<borePosition>117.0</borePosition>');
  });

  it('keeps the fields ignored by the calculation (D4)', () => {
    const xml = sample
      .replace('<windowHeight>', '<fippleFactor>0.75</fippleFactor>\n<windowHeight>')
      .replace('<name>T1</name>', '<name>T1</name>')
      .replace('<height>1.9</height>', '<height>1.9</height>\n<innerCurvatureRadius>0.5</innerCurvatureRadius>')
      .replace('<flangeDiameter>15.9', '<flangeDiameter>16.25');
    const instrument = readInstrument(xml);
    expect(instrument.getMouthpiece()!.getFipple()!.getFippleFactor()).toBe(0.75);
    expect(instrument.getMouthpiece()!.getFipple()!.getWindwayLength()).toBe(21);
    expect(instrument.getHole()[0]!.getInnerCurvatureRadius()).toBe(0.5);
    expect(instrument.getTermination()!.getFlangeDiameter()).toBe(16.25);
    const again = readInstrument(writeInstrument(instrument));
    expect(again).toEqual(instrument);
    expect(writeInstrument(instrument)).toContain('<fippleFactor>0.75</fippleFactor>');
    expect(writeInstrument(instrument)).toContain('<innerCurvatureRadius>0.5</innerCurvatureRadius>');
  });

  it('reads entities and keeps an unset openEnd and weight unset', () => {
    const tuning = readTuning(sampleTuning.replace('<name>PVC Whistle Tuning', '<name>A &amp; B &lt;1&gt; &#233;'));
    expect(tuning.getName()).toBe('A & B <1> é');
    expect(readTuning(writeTuning(tuning)).getName()).toBe(tuning.getName());
    const stripped = sampleTuning.replace(/<optimizationWeight>1<\/optimizationWeight>/g, '');
    const t = readTuning(stripped);
    expect(t.getFingering()[0]!.getStoredOptimizationWeight()).toBeNull();
    expect(writeTuning(t)).not.toContain('optimizationWeight');
    expect(t.getFingering()[0]!.getOpenEnd()).toBeNull();
  });
});

describe('errors', () => {
  const fails = (fn: () => unknown, message: RegExp): void => {
    expect(fn).toThrow(XmlError);
    expect(fn).toThrow(message);
  };

  it('reports malformed XML with a position', () => {
    fails(() => readInstrument('<a><b></a>'), /line 1, column \d+: <\/a> does not match <b>/);
    fails(() => readInstrument(sample.slice(0, 600)), /unexpected end of file/);
    fails(() => readInstrument(''), /no root element/);
    fails(() => readInstrument('<a>&foo;</a>'), /unknown entity &foo;/);
  });

  it('reports a wrong root or namespace', () => {
    fails(() => readInstrument(sampleTuning), /root element <tuning> found, <instrument> expected/);
    fails(() => readTuning(sample), /root element <instrument> found, <tuning> expected/);
    fails(() => readInstrument(sample.replace('wwidesigner.com/Instrument', 'example.com/x')), /namespace/);
  });

  it('reports a missing required element', () => {
    fails(() => readInstrument(sample.replace(/<name>PVC Whistle<\/name>/, '')), /<instrument>: required element <name> is missing/);
    fails(() => readInstrument(sample.replace(/<lengthType>mm<\/lengthType>/, '')), /<lengthType> is missing/);
    fails(() => readInstrument(sample.replace(/<termination>[\s\S]*<\/termination>/, '')), /<termination> is missing/);
    fails(() => readInstrument(sample.replace(/<borePoint>[\s\S]*<\/borePoint>/, '')), /<borePoint> is missing/);
    fails(() => readInstrument(sample.replace('<windowWidth>6.5</windowWidth>', '')), /fipple>: required element <windowWidth>/);
    fails(() => readInstrument(sample.replace('<diameter>5.55</diameter>', '')), /hole\[1\]>: required element <diameter>/);
    fails(() => readTuning(sampleTuning.replace('<numberOfHoles>6</numberOfHoles>', '')), /<numberOfHoles> is missing/);
    fails(() => readTuning(sampleTuning.replace(/<fingering>[\s\S]*<\/fingering>/, '')), /<fingering> is missing/);
    fails(() => readTuning(sampleTuning.replace('<name>D</name>', '')), /fingering\[1\]\/note>: required element <name>/);
  });

  it('reports bad values and unexpected content', () => {
    fails(() => readInstrument(sample.replace('<lengthType>mm', '<lengthType>yard')), /'yard' is not one of/);
    fails(() => readInstrument(sample.replace('>5.55<', '>abc<')), /'abc' is not a number/);
    fails(() => readInstrument(sample.replace('>5.55<', '>-1<')), /must be more than 0/);
    fails(() => readInstrument(sample.replace('>15.9<', '>-1<')), /must be 0 or more/);
    fails(() => readInstrument(sample.replace('>0.415<', '>-2<')), /beta>: -2 must be -1 or more/);
    fails(() => readInstrument(sample.replace('<name>T1', '<colour>red</colour><name>T1')), /unexpected element <colour>/);
    fails(() => readTuning(sampleTuning.replace('<openHole>false', '<openHole>maybe')), /'maybe' is not a boolean/);
    fails(() => readTuning(sampleTuning.replace('<numberOfHoles>6', '<numberOfHoles>-6')), /must be 0 or more/);
  });

  it('rejects the mouthpieces and keys the whistle does not use', () => {
    fails(() => readInstrument(sample.replace(/<fipple>[\s\S]*<\/fipple>/, '<singleReed><alpha>1</alpha></singleReed>')), /<singleReed> is not supported/);
    fails(() => readInstrument(sample.replace('<height>1.9</height>', '<height>1.9</height><key/>')), /<key> is not supported/);
  });
});
