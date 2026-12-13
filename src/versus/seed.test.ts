import { describe, expect, it } from 'vitest';
import { createSeed, fnv1a, generateMatchPuzzles, mulberry32, parseSeed } from './seed';

describe('Versus seeds', () => {
  it.each([
    ['kolay', 'K'], ['orta', 'O'], ['zor', 'Z'], ['usta', 'U'], ['karisik', 'M'],
  ] as const)('round trips %s and samples the full token alphabet', (difficulty, code) => {
    const seed = createSeed(difficulty, 5, () => 0.999999);
    expect(seed).toBe('RD-' + code + '05-ZZZZZZ');
    expect(parseSeed('  ' + seed.toLowerCase().replace(/-/g, ' - ') + '\n')).toEqual({
      normalized: seed, difficulty, count: 5, token: 'ZZZZZZ',
    });
    expect(createSeed(difficulty, 15, () => 0)).toBe('RD-' + code + '15-222222');
  });

  it('rejects invalid fields, token lengths, and ambiguous characters', () => {
    for (const raw of ['RXK05222222', 'RDX05222222', 'RDK20222222', 'RDK0522222', 'RDK052222222',
      ...Array.from('0O1IL', letter => 'RDK0522222' + letter)]) {
      expect(parseSeed(raw)).toBeNull();
      expect(() => generateMatchPuzzles(raw)).toThrow('Geçersiz seed formatı.');
    }
  });

  it('matches known hash and generator outputs', () => {
    expect(fnv1a('hello')).toBe(0x4f9f2cab);
    const rng = mulberry32(1);
    expect(rng()).toBe(0.6270739405881613);
    expect(rng()).toBe(0.002735721180215478);
  });

  it.each([
    [5, [2, 1, 1, 1]], [10, [3, 3, 2, 2]], [15, [4, 4, 4, 3]],
  ] as const)('draws %i unique mixed puzzles in ascending difficulty', (count, mix) => {
    const seed = createSeed('karisik', count, () => 0);
    const puzzles = generateMatchPuzzles(seed);
    expect(new Set(puzzles.map(p => p.key)).size).toBe(count);
    const expected = ['kolay', 'orta', 'zor', 'usta'].flatMap((d, i) => Array(mix[i]).fill(d));
    expect(puzzles.map(p => p.difficulty)).toEqual(expected);
    expect(generateMatchPuzzles(seed.toLowerCase().replace(/-/g, ''))).toEqual(puzzles);
  });

  it.each(['kolay', 'orta', 'zor', 'usta'] as const)('draws a full single-difficulty match for %s', difficulty => {
    const draw = (n: number) => generateMatchPuzzles(createSeed(difficulty, 15, () => n));
    const puzzles = draw(0);
    expect(puzzles).toHaveLength(15);
    expect(new Set(puzzles.map(p => p.key)).size).toBe(15);
    expect(puzzles.every(p => p.difficulty === difficulty)).toBe(true);
    expect(draw(0.5)).not.toEqual(puzzles);
    expect(draw(0)).toEqual(puzzles);
  });
});
