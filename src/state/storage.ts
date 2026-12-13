import { DIFFICULTY_META } from '../engine/templates';
import type { Difficulty, GameMode } from '../engine/types';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface LevelProgress {
  currentLevel: number;
  winsInLevel: number;
}

export interface GameState {
  seenKeys: string[];
  levelProgress: Record<Difficulty, LevelProgress>;
  stats: { wins: number; hints: number };
}

const KEY = 'mat_oyunu_v1';
const fallbackStates = new WeakMap<StorageAdapter, GameState>();
let defaultFallbackState: GameState | null = null;

function cloneState(state: GameState): GameState {
  return {
    seenKeys: [...state.seenKeys],
    levelProgress: {
      kolay: { ...state.levelProgress.kolay },
      orta: { ...state.levelProgress.orta },
      zor: { ...state.levelProgress.zor },
      usta: { ...state.levelProgress.usta },
    },
    stats: { ...state.stats },
  };
}

function getFallback(adapter?: StorageAdapter): GameState | null {
  return adapter ? (fallbackStates.get(adapter) ?? null) : defaultFallbackState;
}

function setFallback(state: GameState, adapter?: StorageAdapter): void {
  const copy = cloneState(state);
  if (adapter) fallbackStates.set(adapter, copy);
  else defaultFallbackState = copy;
}

function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function counter(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function clampLevel(difficulty: Difficulty, level: unknown) {
  return Math.max(1, Math.min(DIFFICULTY_META[difficulty].maxLevel, counter(level)));
}

function restore(raw: unknown): GameState {
  const data = object(raw);
  const stats = object(data.stats);
  const progress = object(data.levelProgress);
  function level(difficulty: Difficulty): LevelProgress {
    const saved = object(progress[difficulty]);
    return {
      currentLevel: clampLevel(difficulty, saved.currentLevel),
      winsInLevel: Math.min(counter(saved.winsInLevel), DIFFICULTY_META[difficulty].questionsPerLevel),
    };
  }
  return {
    seenKeys: Array.isArray(data.seenKeys)
      ? [...new Set(data.seenKeys.filter((key): key is string => typeof key === 'string'))] : [],
    levelProgress: { kolay: level('kolay'), orta: level('orta'), zor: level('zor'), usta: level('usta') },
    stats: { wins: counter(stats.wins), hints: counter(stats.hints) },
  };
}

export function loadState(adapter?: StorageAdapter): GameState {
  try {
    const stored = (adapter ?? globalThis.localStorage)?.getItem(KEY);
    if (stored) {
      const parsed = restore(JSON.parse(stored));
      setFallback(parsed, adapter);
      return parsed;
    }
    const fallback = getFallback(adapter);
    return fallback ? cloneState(fallback) : restore(undefined);
  } catch {
    const fallback = getFallback(adapter);
    return fallback ? cloneState(fallback) : restore(undefined);
  }
}

export function saveState(state: GameState, adapter?: StorageAdapter): void {
  setFallback(state, adapter);
  try {
    (adapter ?? globalThis.localStorage)?.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage may be disabled or full. In-memory fallback preserves within-session progress.
  }
}

function update(change: (state: GameState) => void, adapter?: StorageAdapter): GameState {
  const state = loadState(adapter);
  change(state);
  saveState(state, adapter);
  return state;
}

export function markSeenKey(key: string, adapter?: StorageAdapter) {
  return update(state => {
    if (!state.seenKeys.includes(key)) state.seenKeys.push(key);
  }, adapter);
}

export function resetSeenHistory(adapter?: StorageAdapter) {
  return update(state => { state.seenKeys = []; }, adapter);
}

export function setCurrentLevel(difficulty: Difficulty, level: number, adapter?: StorageAdapter) {
  return update(state => {
    const next = clampLevel(difficulty, level);
    if (state.levelProgress[difficulty].currentLevel !== next) {
      state.levelProgress[difficulty] = { currentLevel: next, winsInLevel: 0 };
    }
  }, adapter);
}

export function recordHint(adapter?: StorageAdapter) {
  return update(state => { state.stats.hints++; }, adapter);
}

export function recordWin(difficulty: Difficulty, mode: GameMode = 'level', adapter?: StorageAdapter) {
  return update(state => {
    state.stats.wins++;
    if (mode === 'endless') return;
    const progress = state.levelProgress[difficulty];
    const { maxLevel, questionsPerLevel } = DIFFICULTY_META[difficulty];
    progress.winsInLevel = Math.min(questionsPerLevel, progress.winsInLevel + 1);
    if (progress.winsInLevel === questionsPerLevel && progress.currentLevel < maxLevel) {
      progress.currentLevel++;
      progress.winsInLevel = 0;
    }
  }, adapter);
}
