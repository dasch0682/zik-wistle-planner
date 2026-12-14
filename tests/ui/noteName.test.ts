// Display notation of note names. SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { diatonicTuning, keyLabel, KEYS } from '../../src/engine/design/targetTuning.ts';
import { exportTuningXml } from '../../src/engine/design/whistleXml.ts';
import { MESSAGES } from '../../src/ui/i18n.ts';

const { fr, en } = MESSAGES;

describe('note names on screen', () => {
  it('converts WIDesigner names to the notation of the language', () => {
    const names = ['D', 'C-nat', 'C#', 'Bb', 'G#', 'F##', 'D5'];
    expect(names.map(fr.noteName)).toEqual(['RÉ', 'DO♮', 'DO♯', 'SI♭', 'SOL♯', 'FA♯♯', 'RÉ5']);
    expect(names.map(en.noteName)).toEqual(['D', 'C♮', 'C♯', 'B♭', 'G♯', 'F♯♯', 'D5']);
  });

  it('leaves any other name as it is', () => {
    for (const name of ['', 'high D', 'hi C-nat', 'E5 open', '4th', 'd', 'RÉ', 'DO♯', ' D', 'D10']) {
      expect(fr.noteName(name)).toBe(name);
      expect(en.noteName(name)).toBe(name);
    }
  });

  it('recognizes every generated name', () => {
    for (const key of KEYS) {
      for (const { name } of diatonicTuning(key, 'just')) {
        expect(fr.noteName(name), name).toMatch(/^(DO|RÉ|MI|FA|SOL|LA|SI)[♯♭♮]*$/);
        expect(en.noteName(name), name).toMatch(/^[A-G][♯♭♮]*$/);
      }
    }
  });

  it('writes the key list in the same notation', () => {
    const bFlat = keyLabel({ midi: 58 });
    expect(fr.keyName(bFlat, '233,1')).toBe('SI♭ · 233,1 Hz');
    expect(en.keyName(bFlat, '233.1')).toBe('B♭3 · 233.1 Hz');
  });

  it('keeps the WIDesigner names in the data and the XML export', () => {
    const notes = diatonicTuning({ midi: 62 }, 'just');
    for (const n of notes) fr.noteName(n.name);
    const xml = exportTuningXml(notes, 6, { name: 'whistle' });
    expect(xml).toContain('<name>C-nat</name>');
    expect(xml).toContain('<name>C#</name>');
    expect(xml).not.toMatch(/[♯♭♮]|<name>RÉ<\/name>/);
  });
});
