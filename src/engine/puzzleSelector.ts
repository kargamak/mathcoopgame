import rows from '../data/puzzleCatalog.json';
import { loadState, markSeenKey } from '../state/storage';
import { TEMPLATE_MAP } from './templates';
import type { CatalogEntry, Difficulty, GameMode, Template } from './types';

export interface Puzzle extends CatalogEntry {
  key: string;
  template: Template;
}

export const PUZZLE_CATALOG: readonly Puzzle[] = rows.map(row => {
  const [templateId, target, canonicalDigits] = row as [string, number, string];
  const template = TEMPLATE_MAP.get(templateId);
  if (!template) throw new Error('Unknown template ' + templateId);
  return {
    templateId, target, canonicalDigits, template,
    difficulty: template.difficulty, minLevel: template.minLevel,
    key: templateId + ':' + target,
  };
});

type SeenKeys = Iterable<string>;

function remaining(difficulty: Difficulty, seenKeys: SeenKeys, level?: number) {
  const seen = new Set(seenKeys);
  return PUZZLE_CATALOG.filter(puzzle =>
    puzzle.difficulty === difficulty && (level === undefined || puzzle.minLevel <= level) && !seen.has(puzzle.key));
}

export function getRemainingCount(difficulty: Difficulty, seenKeys: SeenKeys, level?: number) {
  return remaining(difficulty, seenKeys, level).length;
}

interface SelectionOptions {
  mode: GameMode;
  difficulty: Difficulty;
  level?: number;
  seenKeys?: SeenKeys;
  rng?: () => number;
  persistSeen?: boolean | ((key: string) => void);
}

export function selectNextPuzzle({
  mode, difficulty, level = 1, seenKeys = loadState().seenKeys, rng = Math.random, persistSeen = true,
}: SelectionOptions): Puzzle | null {
  const pool = remaining(difficulty, seenKeys, mode === 'level' ? level : undefined);
  if (pool.length === 0) return null;
  const puzzle = pool[Math.floor(rng() * pool.length)];
  if (typeof persistSeen === 'function') persistSeen(puzzle.key);
  else if (persistSeen) markSeenKey(puzzle.key);
  return puzzle;
}
