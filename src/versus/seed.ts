import { PUZZLE_CATALOG, type Puzzle } from '../engine/puzzleSelector';
import type { Difficulty } from '../engine/types';
import type { ParsedSeed, QuestionCount, VersusDifficulty } from './types';

const alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const codes = { kolay: 'K', orta: 'O', zor: 'Z', usta: 'U', karisik: 'M' } as const;
const difficulties = ['kolay', 'orta', 'zor', 'usta'] as const;
const pattern = new RegExp('^RD([KOZUM])(05|10|15)([' + alphabet + ']{6})$');
const mixes: Record<QuestionCount, Record<Difficulty, number>> = {
  5: { kolay: 2, orta: 1, zor: 1, usta: 1 },
  10: { kolay: 3, orta: 3, zor: 2, usta: 2 },
  15: { kolay: 4, orta: 4, zor: 4, usta: 3 },
};

export function createSeed(difficulty: VersusDifficulty, count: QuestionCount, rng = Math.random): string {
  const token = Array.from({ length: 6 }, () => alphabet[Math.floor(rng() * alphabet.length)]).join('');
  return 'RD-' + codes[difficulty] + String(count).padStart(2, '0') + '-' + token;
}

export function parseSeed(raw: string): ParsedSeed | null {
  const match = pattern.exec(raw.trim().toUpperCase().replace(/[\s-]/g, ''));
  if (!match) return null;
  const [, code, digits, token] = match;
  const difficulty = ([...difficulties, 'karisik'] as const).find(value => codes[value] === code);
  if (!difficulty) return null;
  return { normalized: 'RD-' + code + digits + '-' + token, difficulty, count: Number(digits) as QuestionCount, token };
}

export function fnv1a(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) hash = Math.imul(hash ^ str.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), seed | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const catalog = [...PUZZLE_CATALOG].sort((a, b) => a.key.localeCompare(b.key));

export function generateMatchPuzzles(seed: string): Puzzle[] {
  const parsed = parseSeed(seed);
  if (!parsed) throw new Error('Geçersiz seed formatı.');
  const rng = mulberry32(fnv1a(parsed.normalized));

  function draw(difficulty: Difficulty, count: number): Puzzle[] {
    const pool = catalog.filter(puzzle => puzzle.difficulty === difficulty);
    for (let i = 0; i < count; i++) {
      const j = i + Math.floor(rng() * (pool.length - i));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, count);
  }

  if (parsed.difficulty !== 'karisik') return draw(parsed.difficulty, parsed.count);
  return difficulties.flatMap(difficulty => draw(difficulty, mixes[parsed.count][difficulty]));
}
