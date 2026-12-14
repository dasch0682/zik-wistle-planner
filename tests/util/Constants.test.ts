import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getMultiplierToMetres } from '../../src/engine/util/Constants.ts';
import { loadFixture } from '../support/fixtures.ts';

// Constants has no fixture of its own: the length conversion is exercised through the
// bricks geometry (Java Instrument.convertToMetres). Only MM appears in the fixtures.
const cases = [
  ['samplepvc', 'SamplePVC-Whistle.xml'],
  ['optimized-d', 'Optimized-D-Whistle.xml'],
  ['feadog', 'FeadogMk1.xml'],
] as const;

describe('getMultiplierToMetres', () => {
  it.each(cases)('converts the holes of %s like Java', (name, file) => {
    const xml = readFileSync(new URL(`../../fixtures/inputs/${file}`, import.meta.url), 'utf8');
    const { geometry } = loadFixture(`bricks/${name}.json`);
    const multiplier = getMultiplierToMetres(geometry.lengthType);
    const javaHoles = geometry.components.filter((c: any) => c.type === 'hole');
    const xmlHoles = [...xml.matchAll(/<hole>(.*?)<\/hole>/gs)].map((m) => m[1]!);

    expect(xmlHoles.length).toBe(javaHoles.length);
    for (const hole of javaHoles) {
      const source = xmlHoles.find((h) => h.includes(`<name>${hole.name}</name>`))!;
      for (const key of ['borePosition', 'diameter', 'height']) {
        const value = Number(source.match(new RegExp(`<${key}>(.*?)</${key}>`))![1]);
        expect(value * multiplier, `${hole.name} ${key}`).toBe(hole[key]);
      }
    }
  });
});
