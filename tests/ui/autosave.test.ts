// Tests of the browser autosave (src/ui/autosave.ts).
// Written for zik-wistle-planner, created 2026-12-14. License: GPL-3.0-or-later.

import { describe, expect, it } from 'vitest';
import { serializeProject, type Project } from '../../src/engine/design/project.ts';
import { BLOWING_LEVEL, PROVISIONAL_AIR } from '../../src/engine/design/provisional.ts';
import { diatonicTuning } from '../../src/engine/design/targetTuning.ts';
import { gonzatoLowD } from '../../src/engine/design/whistle.ts';
import { AUTOSAVE_KEY, createAutosave, readAutosave, writeAutosave } from '../../src/ui/autosave.ts';

function sample(name = 'whistle'): Project {
  return {
    name,
    plan: 'D',
    whistle: gonzatoLowD(),
    key: { midi: 62 },
    temperament: 'just',
    tuning: diatonicTuning({ midi: 62 }, 'just'),
    air: { ...PROVISIONAL_AIR },
    blowingLevel: BLOWING_LEVEL,
    optimization: { mode: 'both', profile: 'lowWhistle', bounds: null },
  };
}

function memory(initial?: string): Storage {
  const map = new Map<string, string>();
  if (initial !== undefined) map.set(AUTOSAVE_KEY, initial);
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

const fail = (): never => {
  throw new Error('forbidden');
};
const broken: Storage = { length: 0, clear: fail, key: fail, getItem: fail, setItem: fail, removeItem: fail };

describe('autosave', () => {
  it('writes and reads back a project', () => {
    const s = memory();
    writeAutosave(s, sample('mine'));
    expect(s.getItem(AUTOSAVE_KEY)).toBe(serializeProject(sample('mine')));
    expect(readAutosave(s)).toEqual(readAutosave(memory(serializeProject(sample('mine')))));
    expect(readAutosave(s)?.name).toBe('mine');
  });

  it('offers nothing when there is no content or it is unreadable', () => {
    expect(readAutosave(memory())).toBeNull();
    for (const text of ['', '{', '{}', 'null']) expect(readAutosave(memory(text))).toBeNull();
  });

  it('swallows an absent or failing storage', () => {
    for (const s of [null, broken]) {
      expect(readAutosave(s)).toBeNull();
      expect(() => writeAutosave(s, sample())).not.toThrow();
      const auto = createAutosave(s, sample());
      expect(() => auto.update(() => sample('other'))).not.toThrow();
    }
  });

  it('keeps the stored project while the state is the startup one', () => {
    const kept = serializeProject(sample('kept'));
    const s = memory(kept);
    const auto = createAutosave(s, sample());
    auto.update(() => sample());
    expect(s.getItem(AUTOSAVE_KEY)).toBe(kept);
    expect(auto.saved?.name).toBe('kept');
  });

  it('writes every state after the first change, the startup one included', () => {
    const s = memory(serializeProject(sample('kept')));
    const auto = createAutosave(s, sample());
    auto.update(() => sample('changed'));
    expect(readAutosave(s)?.name).toBe('changed');
    auto.update(() => sample());
    expect(readAutosave(s)?.name).toBe('whistle');
    expect(auto.saved?.name).toBe('kept');
  });

  it('keeps the previous content when the state cannot be serialized', () => {
    const s = memory();
    const auto = createAutosave(s, sample());
    auto.update(() => sample('good'));
    const bad = sample('bad');
    bad.whistle.length.value = Number.NaN;
    expect(() => auto.update(() => bad)).not.toThrow();
    expect(readAutosave(s)?.name).toBe('good');
  });
});
