import { expect, it } from 'vitest';
import { calculateQuestionScore, rankResults } from './scoring';
import type { PlayerMatchResult } from './types';

const input = { difficulty: 'kolay', elapsedMs: 0, wrongAttempts: 0, hintsUsed: 0, solved: true, skipped: false } as const;

it.each([
  ['kolay', 100, 20_000], ['orta', 150, 30_000], ['zor', 220, 45_000], ['usta', 300, 60_000],
] as const)('scores %s at the speed bonus boundaries', (difficulty, base, par) => {
  const score = (elapsedMs: number) => calculateQuestionScore({ ...input, difficulty, elapsedMs });
  expect(score(-1)).toBe(base + 50);
  expect(score(par / 4)).toBe(base + 38);
  expect(score(par)).toBe(base);
  expect(score(par + 1)).toBe(base);
});

it('applies attempt and hint penalties and a floor for solved puzzles', () => {
  expect(calculateQuestionScore({ ...input, wrongAttempts: 2, hintsUsed: 1 })).toBe(90);
  expect(calculateQuestionScore({ ...input, hintsUsed: 8 })).toBe(20);
});

it('scores skipped and unsolved puzzles zero', () => {
  expect(calculateQuestionScore({ ...input, skipped: true })).toBe(0);
  expect(calculateQuestionScore({ ...input, solved: false })).toBe(0);
});

it('uses all four ranking criteria and preserves the input order', () => {
  const player = (playerName: string, totalScore: number, totalTimeMs: number, solvedCount: number): PlayerMatchResult =>
    ({ id: playerName, playerName, totalScore, totalTimeMs, solvedCount, seed: 'RD-K05-222222', outcomes: [] });
  const players = Object.freeze([
    player('Last', 99, 0, 5), player('Slow', 100, 11, 5), player('Few', 100, 10, 1),
    player('B', 100, 10, 2), player('A', 100, 10, 2),
  ]);
  expect(rankResults(players).map(p => p.playerName)).toEqual(['A', 'B', 'Few', 'Slow', 'Last']);
});
