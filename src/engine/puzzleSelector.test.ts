import { expect, it, vi } from 'vitest';
import { getRemainingCount, PUZZLE_CATALOG, selectNextPuzzle } from './puzzleSelector';
import {
  loadState, markSeenKey, recordHint, recordWin, resetSeenHistory, saveState, setCurrentLevel,
} from '../state/storage';

const options = { difficulty: 'kolay', mode: 'level', level: 1, rng: () => 0.37 } as const;

it('draws each unlocked puzzle once and returns null on exhaustion', () => {
  const seen = new Set<string>();
  const persistSeen = vi.fn((key: string) => seen.add(key));
  const draw = () => selectNextPuzzle({ ...options, seenKeys: seen, persistSeen });
  const total = getRemainingCount('kolay', seen, 1);
  for (let i = 0; i < total; i++) {
    const puzzle = draw();
    expect(puzzle?.difficulty).toBe('kolay');
    expect(puzzle?.minLevel).toBe(1);
    expect(seen.size).toBe(i + 1);
  }
  expect(draw()).toBeNull();
  expect(getRemainingCount('kolay', seen, 1)).toBe(0);
  expect(persistSeen).toHaveBeenCalledTimes(total);
});

it('produces deterministic draws and ignores level locks in endless mode', () => {
  const seenKeys = PUZZLE_CATALOG.filter(p => p.minLevel === 1).map(p => p.key);
  const args = { ...options, seenKeys, persistSeen: false };
  expect(selectNextPuzzle(args)).toBeNull();
  const draw = () => selectNextPuzzle({ ...args, mode: 'endless' });
  expect(draw()?.minLevel).toBeGreaterThan(1);
  expect(draw()?.key).toBe(draw()?.key);
});

it('persists progress, stats and seen keys independently', () => {
  const data = new Map<string, string>();
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
  };
  markSeenKey('one', store);
  markSeenKey('one', store);
  recordHint(store);
  for (let i = 0; i < 5; i++) recordWin('orta', 'level', store);
  recordWin('orta', 'endless', store);
  expect(data.has('mat_oyunu_v1')).toBe(true);
  const state = loadState(store);
  expect(state.seenKeys).toEqual(['one']);
  expect(state.stats).toEqual({ wins: 6, hints: 1 });
  expect(state.levelProgress.orta).toEqual({ currentLevel: 2, winsInLevel: 0 });
  expect(resetSeenHistory(store)).toEqual({ ...state, seenKeys: [] });
  expect(setCurrentLevel('orta', 5, store).levelProgress.orta.currentLevel).toBe(5);
});

it('recovers from malformed or unavailable browser storage and keeps session fallback', () => {
  const store = { getItem: () => '{', setItem: () => { throw new Error('Quota exceeded'); } };
  const state = loadState(store);
  expect(state.seenKeys).toEqual([]);
  expect(state.levelProgress.kolay.currentLevel).toBe(1);
  expect(() => saveState(state, store)).not.toThrow();
  markSeenKey('K01.v1:10', store);
  recordWin('kolay', 'level', store);
  const after = recordWin('kolay', 'level', store);
  expect(after.seenKeys).toEqual(['K01.v1:10']);
  expect(after.stats.wins).toBe(2);
});
