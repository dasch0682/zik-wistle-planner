// diatonicTuning against the WIDesigner data of fixtures/inputs/ and fixtures/inputs/wizard/.
// SPDX-License-Identifier: GPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { D4_JUST } from '../../src/engine/design/d4Just.ts';
import {
  DIATONIC_FINGERINGS,
  diatonicTuning,
  keyLabel,
  KEYS,
  scaleNames,
  TEMPERAMENT_RATIOS,
  type Temperament,
} from '../../src/engine/design/targetTuning.ts';
import { parseXml, type XmlElement } from '../../src/engine/xml/XmlParser.ts';
import { readTuning } from '../../src/engine/xml/TuningXml.ts';

const read = (path: string): string => readFileSync(new URL(`../../fixtures/inputs/${path}`, import.meta.url), 'utf8');

function texts(element: XmlElement, name: string): string[] {
  const out: string[] = [];
  const walk = (e: XmlElement): void => {
    for (const child of e.children) {
      if (child.name === name) out.push(child.text);
      walk(child);
    }
  };
  walk(element);
  return out;
}

const CASES: { file: string; midi: number; temperament: Temperament }[] = [
  { file: 'D4-Just.xml', midi: 62, temperament: 'just' },
  { file: 'D5-Just.xml', midi: 74, temperament: 'just' },
  { file: 'wizard/A4-Just.xml', midi: 69, temperament: 'just' },
  { file: 'wizard/Bb4-Just.xml', midi: 70, temperament: 'just' },
  { file: 'wizard/A4-Equal.xml', midi: 69, temperament: 'equal' },
  { file: 'wizard/D5-Equal.xml', midi: 74, temperament: 'equal' },
];

describe('diatonicTuning', () => {
  it('uses the ratios of the WIDesigner temperament files', () => {
    for (const [temperament, file] of [
      ['just', 'JustIntonation_diatonic_temperament.xml'],
      ['equal', 'ET_diatonic_temperament.xml'],
    ] as const) {
      const ratios = texts(parseXml(read(`wizard/${file}`)), 'ratio').map((s) => Number(s.trim()));
      expect(TEMPERAMENT_RATIOS[temperament]).toEqual(ratios);
    }
  });

  it('uses the fingerings of the WIDesigner fingering pattern', () => {
    const root = parseXml(read('wizard/diatonic_whistle_fingering.xml'));
    const fingerings = root.children
      .filter((c) => c.name === 'fingering')
      .map((f) => texts(f, 'openHole').map((s) => (s.trim() === 'true' ? 'o' : 'x')).join(''));
    expect(DIATONIC_FINGERINGS).toEqual(fingerings);
  });

  for (const { file, midi, temperament } of CASES) {
    it(`gives the notes of ${file}`, () => {
      const xml = read(file);
      const expected = readTuning(xml).getFingering();
      // Frequencies as written in the file, to compare at the file's own precision.
      const written = texts(parseXml(xml), 'frequency').map((s) => s.trim());
      const actual = diatonicTuning({ midi }, temperament);
      expect(actual).toHaveLength(expected.length);
      actual.forEach((note, i) => {
        const fingering = expected[i]!;
        const decimals = written[i]!.split('.')[1]?.length ?? 0;
        // One unit in the last written digit: D4-Just.xml writes 783.10 for 783.106.
        expect(Math.abs(note.frequency! - Number(written[i])), `${file} #${i + 1}`).toBeLessThanOrEqual(
          10 ** -decimals,
        );
        expect(note.openHole).toEqual(fingering.getOpenHole());
        expect(note.name).toBe(fingering.getNote()!.getName()!.replace(/^low /, ''));
      });
    });
  }

  it('keeps D4-Just within its rounding', () => {
    diatonicTuning({ midi: 62 }, 'just').forEach((note, i) => {
      expect(Math.abs(note.frequency! - D4_JUST[i]!.frequency!)).toBeLessThan(0.05);
    });
  });

  it('spells the scales of the usual keys', () => {
    expect(scaleNames({ midi: 60 })).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'Bb', 'B']);
    expect(scaleNames({ midi: 65 })).toEqual(['F', 'G', 'A', 'Bb', 'C', 'D', 'Eb', 'E']);
    expect(scaleNames({ midi: 67 })).toEqual(['G', 'A', 'B', 'C', 'D', 'E', 'F-nat', 'F#']);
    expect(scaleNames({ midi: 63 })).toEqual(['Eb', 'F', 'G', 'Ab', 'Bb', 'C', 'Db', 'D']);
    expect(KEYS.map(keyLabel)).toContain('C4');
    expect(keyLabel({ midi: 55 })).toBe('G3');
    expect(keyLabel({ midi: 74 })).toBe('D5');
  });
});
