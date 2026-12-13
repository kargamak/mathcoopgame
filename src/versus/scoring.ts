import type { Difficulty } from '../engine/types';
import type { PlayerMatchResult, QuestionOutcome } from './types';

export const BASE_SCORE: Record<Difficulty, number> = { kolay: 100, orta: 150, zor: 220, usta: 300 };
export const PAR_TIME_MS: Record<Difficulty, number> = { kolay: 20_000, orta: 30_000, zor: 45_000, usta: 60_000 };
export const MAX_SPEED_BONUS = 50;
export const WRONG_PENALTY = 15;
export const HINT_PENALTY = 30;
export const MIN_SOLVED_SCORE = 20;

type ScoreInput = Pick<QuestionOutcome, 'difficulty' | 'elapsedMs' | 'wrongAttempts' | 'hintsUsed' | 'solved' | 'skipped'>;

export function calculateQuestionScore({ difficulty, elapsedMs, wrongAttempts, hintsUsed, solved, skipped }: ScoreInput): number {
  if (skipped || !solved) return 0;
  const elapsed = Math.max(0, elapsedMs);
  const par = PAR_TIME_MS[difficulty];
  const bonus = elapsed >= par ? 0 : Math.round(MAX_SPEED_BONUS * (1 - elapsed / par));
  return Math.max(MIN_SOLVED_SCORE, BASE_SCORE[difficulty] + bonus - wrongAttempts * WRONG_PENALTY - hintsUsed * HINT_PENALTY);
}

export function rankResults(results: readonly PlayerMatchResult[]): PlayerMatchResult[] {
  return [...results].sort((a, b) => b.totalScore - a.totalScore || a.totalTimeMs - b.totalTimeMs
    || b.solvedCount - a.solvedCount || a.playerName.localeCompare(b.playerName));
}
