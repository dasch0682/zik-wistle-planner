// Tests of the JSON project format (src/engine/design/project.ts).
// Written for zik-wistle-planner, created 2026-12-14. License: GPL-3.0-or-later.
// Modified 2026-12-14: version 4 (selected plan).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { importTuningXml } from '../../src/engine/design/whistleXml.ts';
import {
  parseProject,
  PROJECT_FORMAT,
  PROJECT_VERSION,
  ProjectError,
  serializeProject,
  type Project,
  type ProjectErrorCode,
} from '../../src/engine/design/project.ts';
import { BLOWING_LEVEL, PROVISIONAL_AIR } from '../../src/engine/design/provisional.ts';
import { diatonicTuning } from '../../src/engine/design/targetTuning.ts';
import { gonzatoLowC, gonzatoLowD } from '../../src/engine/design/whistle.ts';

function sample(): Project {
  const tuning = diatonicTuning({ midi: 62 }, 'just');
  tuning[1]!.optimizationWeight = 3;
  tuning[2]!.frequencyMin = 280.5;
  tuning[2]!.frequencyMax = 290.25;
  tuning[3]!.frequency = null;
  const whistle = gonzatoLowD();
  whistle.windowHeight = { value: 3.25, origin: 'saisie' };
  return {
    name: 'Low D',
    plan: 'D',
    whistle,
    key: { midi: 62 },
    temperament: 'just',
    tuning,
    air: { ...PROVISIONAL_AIR },
    blowingLevel: BLOWING_LEVEL,
    optimization: { mode: 'both', profile: 'lowWhistle', bounds: { lowerBound: [0.2, 0.012], upperBound: [0.8, 0.06] } },
  };
}

function codeOf(fn: () => unknown): { code: ProjectErrorCode; path: string; detail?: string } {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(ProjectError);
    const { code, path, detail } = e as ProjectError;
    return detail === undefined ? { code, path } : { code, path, detail };
  }
  throw new Error('no error thrown');
}

/** Parsed JSON of a serialized sample, edited, back to text. */
function edited(change: (o: any) => void): string {
  const o = JSON.parse(serializeProject(sample()));
  change(o);
  return JSON.stringify(o);
}

describe('project JSON', () => {
  it('round-trips without loss, origins and caveats included', () => {
    const p = sample();
    expect(parseProject(serializeProject(p))).toEqual(p);
    expect(parseProject(serializeProject(p)).whistle.windowLength.caveat).toBe('windowLengthReading');
    const c = { ...sample(), whistle: gonzatoLowC() };
    expect(parseProject(serializeProject(c))).toEqual(c);
  });

  it('keeps null frequency, absent bounds and absent optional fields', () => {
    const p = { ...sample(), optimization: { mode: 'size' as const, profile: 'java' as const, bounds: null } };
    const back = parseProject(serializeProject(p));
    expect(back.tuning[3]!.frequency).toBeNull();
    expect(back.tuning[0]).not.toHaveProperty('optimizationWeight');
    expect(back.optimization.bounds).toBeNull();
    expect(back).toEqual(p);
  });

  it('writes the format, the version and a stable text', () => {
    const text = serializeProject(sample());
    const o = JSON.parse(text);
    expect(o.format).toBe(PROJECT_FORMAT);
    expect(o.version).toBe(PROJECT_VERSION);
    expect(serializeProject(parseProject(text))).toBe(text);
  });

  it('writes version 4 with the plan, and keeps the measured limits (tuning fmin/fmax)', () => {
    expect(PROJECT_VERSION).toBe(4);
    const o = JSON.parse(serializeProject(sample()));
    expect(o.version).toBe(4);
    expect(o.plan).toBe('D');
    expect(o.tuning[2].frequencyMin).toBe(280.5);
    expect(o.tuning[2].frequencyMax).toBe(290.25);
  });

  it.each(['D', 'C', null] as const)('round-trips the plan %s', (plan) => {
    expect(parseProject(serializeProject({ ...sample(), plan })).plan).toBe(plan);
  });

  it.each([1, 2, 3])('reads version %i (no plan) and rewrites it as version 4', (version) => {
    const old = JSON.parse(serializeProject(sample()));
    old.version = version;
    delete old.plan;
    const read = parseProject(JSON.stringify(old));
    expect(read).toEqual({ ...sample(), plan: null });
    const text = serializeProject(read);
    expect(JSON.parse(text).version).toBe(4);
    expect(parseProject(text)).toEqual(read);
    expect(serializeProject(parseProject(text))).toBe(text);
  });

  it('round-trips the calibration origin', () => {
    const p = sample();
    p.whistle.windowHeight.origin = 'calibration';
    p.whistle.beta.origin = 'calibration';
    expect(parseProject(serializeProject(p))).toEqual(p);
  });

  it('keeps the fmin/fmax of an imported tuning file (Optimized-D-tuning.xml) in the project', () => {
    const xml = readFileSync(new URL('../../fixtures/inputs/Optimized-D-tuning.xml', import.meta.url), 'utf8');
    const imported = importTuningXml(xml);
    const withLimits = imported.notes.filter((n) => n.frequencyMin != null && n.frequencyMax != null);
    expect(withLimits.length).toBe(13); // 13 <frequencyMin> elements in the file
    const e = imported.notes.find((n) => n.name === 'E')!;
    expect([e.frequencyMin, e.frequencyMax]).toEqual([630, 669]); // values of the file
    const p = { ...sample(), tuning: imported.notes };
    const back = parseProject(serializeProject(p));
    expect(back.tuning.filter((n) => n.frequencyMin != null).length).toBe(13);
    expect(back.tuning.find((n) => n.name === 'E')).toMatchObject({ frequencyMin: 630, frequencyMax: 669 });
  });

  it('ignores unknown fields', () => {
    const p = parseProject(edited((o) => { o.extra = 1; o.whistle.length.extra = 2; }));
    expect(p).toEqual(sample());
  });

  it.each([
    ['not JSON', '{', { code: 'notJson', path: '' }],
    ['array', '[]', { code: 'fieldType', path: '', detail: 'object' }],
    ['other format', '{"format":"x","version":1}', { code: 'notProject', path: 'format' }],
  ])('rejects %s', (_n, text, expected) => {
    expect(codeOf(() => parseProject(text))).toEqual(expected);
  });

  it('rejects a missing or unknown version', () => {
    expect(codeOf(() => parseProject(edited((o) => delete o.version)))).toEqual({ code: 'versionMissing', path: 'version' });
    expect(codeOf(() => parseProject(edited((o) => (o.version = 5))))).toEqual({
      code: 'versionUnsupported',
      path: 'version',
      detail: '5',
    });
  });

  it.each([
    ['missing name', (o: any): void => { delete o.name; }, { code: 'fieldMissing', path: 'name' }],
    ['missing dimension', (o: any): void => { delete o.whistle.beta; }, { code: 'fieldMissing', path: 'whistle.beta' }],
    ['text for a number', (o: any): void => { o.whistle.length.value = '544'; }, { code: 'fieldType', path: 'whistle.length.value', detail: 'finite number' }],
    ['unknown origin', (o: any): void => { o.whistle.length.origin = 'guess'; }, { code: 'fieldValue', path: 'whistle.length.origin', detail: 'guess' }],
    ['unknown caveat', (o: any): void => { o.whistle.windowWidth.caveat = 'x'; }, { code: 'fieldValue', path: 'whistle.windowWidth.caveat', detail: 'x' }],
    ['hole not an object', (o: any): void => { o.whistle.holes[2] = 5; }, { code: 'fieldType', path: 'whistle.holes[2]', detail: 'object' }],
    ['hole diameter missing', (o: any): void => { delete o.whistle.holes[1].diameter; }, { code: 'fieldMissing', path: 'whistle.holes[1].diameter' }],
    ['level out of range', (o: any): void => { o.blowingLevel = 11; }, { code: 'fieldValue', path: 'blowingLevel', detail: '11' }],
    ['level not an integer', (o: any): void => { o.blowingLevel = 2.5; }, { code: 'fieldValue', path: 'blowingLevel', detail: 'integer' }],
    ['air missing', (o: any): void => { delete o.air.pressure; }, { code: 'fieldMissing', path: 'air.pressure' }],
    ['plan missing', (o: any): void => { delete o.plan; }, { code: 'fieldMissing', path: 'plan' }],
    ['unknown plan', (o: any): void => { o.plan = 'G'; }, { code: 'fieldValue', path: 'plan', detail: 'G' }],
    ['unknown temperament', (o: any): void => { o.temperament = 'meantone'; }, { code: 'fieldValue', path: 'temperament', detail: 'meantone' }],
    ['fingering not boolean', (o: any): void => { o.tuning[4].openHole[0] = 1; }, { code: 'fieldType', path: 'tuning[4].openHole[0]', detail: 'boolean' }],
    ['weight not integer', (o: any): void => { o.tuning[1].optimizationWeight = 1.5; }, { code: 'fieldValue', path: 'tuning[1].optimizationWeight', detail: 'integer' }],
    ['unknown mode', (o: any): void => { o.optimization.mode = 'all'; }, { code: 'fieldValue', path: 'optimization.mode', detail: 'all' }],
    ['bounds of different lengths', (o: any): void => { o.optimization.bounds.upperBound.push(1); }, { code: 'fieldValue', path: 'optimization.bounds.upperBound', detail: 'length differs from lowerBound' }],
  ] as const)('rejects %s', (_n, change, expected) => {
    expect(codeOf(() => parseProject(edited(change)))).toEqual(expected);
  });

  it('refuses to write a non-finite number', () => {
    const p = sample();
    p.air.temperature = Number.NaN;
    expect(codeOf(() => serializeProject(p))).toEqual({ code: 'fieldType', path: 'air.temperature', detail: 'finite number' });
  });
});
