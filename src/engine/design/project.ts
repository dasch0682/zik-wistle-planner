// Versioned JSON project file: the whole state the user can save and reopen.
// Written for zik-wistle-planner, created 2026-12-14. License: GPL-3.0-or-later.
//
// Errors carry a code and a path; the interface translates the code (no text here).
// Validation checks the shape and that numbers are finite; it does not check that the
// design can be computed (validateDesign / validateAir do, and the interface shows
// their issues), so that a work in progress can be saved.
// Unknown fields are ignored on reading (forward compatibility inside one version).
// Modified 2026-12-14: version 4 adds the selected plan.

import type { WhistleBoundProfile, WhistleBounds } from '../optimization/whistleDefaults.ts';
import type { TargetNote } from './design.ts';
import type { HoleOptimizerMode } from './optimize.ts';
import type { Air } from './provisional.ts';
import type { Key, Temperament } from './targetTuning.ts';
import { DIMENSION_KEYS, type Caveat, type Dim, type DimensionKey, type Origin, type WhistleDimensions } from './whistle.ts';

export const PROJECT_FORMAT = 'zik-wistle-planner-project';
/**
 * Version written by serializeProject. Version 2 (2026-12-14): the measured playing limits of
 * the calibration are kept in `tuning[i].frequencyMin/frequencyMax` (the fmin/fmax of the Java
 * Tuning). Version 3 (2026-12-14): a dimension may have the origin 'calibration'. Version 4
 * (2026-12-14): `plan`, the selected published plan. Versions 1 to 3 are still read (version 1
 * has no measures unless the fields are set; none has a plan, so it is read as null).
 */
export const PROJECT_VERSION = 4;
/** Versions readProject accepts. */
const READABLE_VERSIONS: readonly number[] = [1, 2, 3, 4];

/** Published plans offered as starting points (low D, low C). */
export const PLAN_IDS = ['D', 'C'] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export interface OptimizationSettings {
  mode: HoleOptimizerMode;
  profile: WhistleBoundProfile;
  /** Bounds in mm chosen by the user; null = the bounds of `profile`. */
  bounds: WhistleBounds | null;
}

export interface Project {
  name: string;
  /** Selected plan; null = none (older file, or instrument imported from XML). */
  plan: PlanId | null;
  whistle: WhistleDimensions;
  key: Key;
  temperament: Temperament;
  /** Target tuning with its weights: one entry per note. */
  tuning: TargetNote[];
  air: Air;
  /** LinearV blowing level, integer 0 to 10. */
  blowingLevel: number;
  optimization: OptimizationSettings;
}

export type ProjectErrorCode =
  | 'notJson' // the text is not JSON
  | 'notProject' // JSON, but not a project file (wrong or missing `format`)
  | 'versionMissing'
  | 'versionUnsupported' // a version this program does not know (detail: the version found)
  | 'fieldMissing'
  | 'fieldType' // wrong type, or a number that is not finite
  | 'fieldValue'; // right type, value not allowed (unknown origin, level out of 0..10, ...)

export class ProjectError extends Error {
  readonly code: ProjectErrorCode;
  /** Location of the problem, for example `whistle.holes[2].diameter`. */
  readonly path: string;
  /** The offending value, when useful (the version, the unknown word). */
  readonly detail?: string;

  constructor(code: ProjectErrorCode, path: string, detail?: string) {
    super(`${code} at ${path === '' ? '(root)' : path}${detail === undefined ? '' : `: ${detail}`}`);
    this.name = 'ProjectError';
    this.code = code;
    this.path = path;
    if (detail !== undefined) this.detail = detail;
  }
}

const ORIGINS: readonly Origin[] = ['plan', 'hypothese', 'saisie', 'calcul', 'calibration'];
const CAVEATS: readonly Caveat[] = ['windowLengthReading', 'windowWidthReading'];
const TEMPERAMENTS: readonly Temperament[] = ['just', 'equal'];
const MODES: readonly HoleOptimizerMode[] = ['size', 'position', 'both'];
const PROFILES: readonly WhistleBoundProfile[] = ['java', 'lowWhistle'];
const AIR_KEYS = ['temperature', 'pressure', 'relativeHumidity', 'xCO2'] as const;

type Obj = Record<string, unknown>;

function obj(v: unknown, path: string): Obj {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new ProjectError('fieldType', path, 'object');
  return v as Obj;
}

function field(o: Obj, name: string, path: string): unknown {
  const v = o[name];
  if (v === undefined) throw new ProjectError('fieldMissing', join(path, name));
  return v;
}

const join = (path: string, name: string): string => (path === '' ? name : `${path}.${name}`);

function num(v: unknown, path: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new ProjectError('fieldType', path, 'finite number');
  return v;
}

function str(v: unknown, path: string): string {
  if (typeof v !== 'string') throw new ProjectError('fieldType', path, 'string');
  return v;
}

function int(v: unknown, path: string): number {
  const n = num(v, path);
  if (!Number.isInteger(n)) throw new ProjectError('fieldValue', path, 'integer');
  return n;
}

function arr(v: unknown, path: string): unknown[] {
  if (!Array.isArray(v)) throw new ProjectError('fieldType', path, 'array');
  return v;
}

function oneOf<T extends string>(v: unknown, allowed: readonly T[], path: string): T {
  const s = str(v, path);
  if (!(allowed as readonly string[]).includes(s)) throw new ProjectError('fieldValue', path, s);
  return s as T;
}

function readDim(v: unknown, path: string): Dim {
  const o = obj(v, path);
  const dim: Dim = {
    value: num(field(o, 'value', path), join(path, 'value')),
    origin: oneOf(field(o, 'origin', path), ORIGINS, join(path, 'origin')),
  };
  if (o['caveat'] !== undefined) dim.caveat = oneOf(o['caveat'], CAVEATS, join(path, 'caveat'));
  return dim;
}

function readWhistle(v: unknown, path: string): WhistleDimensions {
  const o = obj(v, path);
  const dims = {} as Record<DimensionKey, Dim>;
  for (const key of DIMENSION_KEYS) dims[key] = readDim(field(o, key, path), join(path, key));
  const holesPath = join(path, 'holes');
  const holes = arr(field(o, 'holes', path), holesPath).map((h, i) => {
    const p = `${holesPath}[${i}]`;
    const ho = obj(h, p);
    return { position: readDim(field(ho, 'position', p), `${p}.position`), diameter: readDim(field(ho, 'diameter', p), `${p}.diameter`) };
  });
  return { ...dims, holes };
}

function readNote(v: unknown, path: string): TargetNote {
  const o = obj(v, path);
  const freq = field(o, 'frequency', path);
  const note: TargetNote = {
    name: str(field(o, 'name', path), `${path}.name`),
    frequency: freq === null ? null : num(freq, `${path}.frequency`),
    openHole: arr(field(o, 'openHole', path), `${path}.openHole`).map((b, i) => {
      if (typeof b !== 'boolean') throw new ProjectError('fieldType', `${path}.openHole[${i}]`, 'boolean');
      return b;
    }),
  };
  for (const k of ['frequencyMin', 'frequencyMax'] as const) {
    const x = o[k];
    if (x !== undefined && x !== null) note[k] = num(x, `${path}.${k}`);
  }
  const w = o['optimizationWeight'];
  if (w !== undefined && w !== null) note.optimizationWeight = int(w, `${path}.optimizationWeight`);
  return note;
}

function readBounds(v: unknown, path: string): WhistleBounds {
  const o = obj(v, path);
  const list = (name: string): number[] =>
    arr(field(o, name, path), join(path, name)).map((x, i) => num(x, `${join(path, name)}[${i}]`));
  const lowerBound = list('lowerBound');
  const upperBound = list('upperBound');
  if (lowerBound.length !== upperBound.length) {
    throw new ProjectError('fieldValue', join(path, 'upperBound'), 'length differs from lowerBound');
  }
  return { lowerBound, upperBound };
}

/** Checks a value against the project shape and returns a clean copy. Throws ProjectError. */
function readProject(root: unknown): Project {
  const o = obj(root, '');
  if (o['format'] !== PROJECT_FORMAT) throw new ProjectError('notProject', 'format');
  const version = o['version'];
  if (version === undefined) throw new ProjectError('versionMissing', 'version');
  if (typeof version !== 'number' || !READABLE_VERSIONS.includes(version)) throw new ProjectError('versionUnsupported', 'version', String(version));

  const whistle = readWhistle(field(o, 'whistle', ''), 'whistle');
  const keyObj = obj(field(o, 'key', ''), 'key');
  const airObj = obj(field(o, 'air', ''), 'air');
  const air = {} as Air;
  for (const k of AIR_KEYS) air[k] = num(field(airObj, k, 'air'), `air.${k}`);
  const level = int(field(o, 'blowingLevel', ''), 'blowingLevel');
  if (level < 0 || level > 10) throw new ProjectError('fieldValue', 'blowingLevel', String(level));

  const opt = obj(field(o, 'optimization', ''), 'optimization');
  const boundsValue = opt['bounds'];
  const planValue = version >= 4 ? field(o, 'plan', '') : null;

  return {
    name: str(field(o, 'name', ''), 'name'),
    plan: planValue === null ? null : oneOf(planValue, PLAN_IDS, 'plan'),
    whistle,
    key: { midi: int(field(keyObj, 'midi', 'key'), 'key.midi') },
    temperament: oneOf(field(o, 'temperament', ''), TEMPERAMENTS, 'temperament'),
    // The fingering length is not compared with the hole count: the interface reports it
    // (validateDesign, code fingeringLength), so that a half-edited tuning can be saved.
    tuning: arr(field(o, 'tuning', ''), 'tuning').map((n, i) => readNote(n, `tuning[${i}]`)),
    air,
    blowingLevel: level,
    optimization: {
      mode: oneOf(field(opt, 'mode', 'optimization'), MODES, 'optimization.mode'),
      profile: oneOf(field(opt, 'profile', 'optimization'), PROFILES, 'optimization.profile'),
      bounds: boundsValue === undefined || boundsValue === null ? null : readBounds(boundsValue, 'optimization.bounds'),
    },
  };
}

/** Project as JSON text (2-space indent). Throws ProjectError if the project is not well formed. */
export function serializeProject(project: Project): string {
  const p = readProject({ format: PROJECT_FORMAT, version: PROJECT_VERSION, ...project });
  return `${JSON.stringify({ format: PROJECT_FORMAT, version: PROJECT_VERSION, ...p }, null, 2)}\n`;
}

/** Reads JSON text written by serializeProject. Throws ProjectError. */
export function parseProject(text: string): Project {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ProjectError('notJson', '');
  }
  return readProject(value);
}
