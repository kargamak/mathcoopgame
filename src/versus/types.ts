import type { Difficulty } from '../engine/types';

export type VersusDifficulty = Difficulty | 'karisik';
export type QuestionCount = 5 | 10 | 15;
export type VersusPlayStyle = 'remote' | 'passplay';

export interface ParsedSeed {
  normalized: string;
  difficulty: VersusDifficulty;
  count: QuestionCount;
  token: string;
}

export interface QuestionOutcome {
  puzzleKey: string;
  templateId: string;
  target: number;
  difficulty: Difficulty;
  solved: boolean;
  skipped: boolean;
  score: number;
  elapsedMs: number;
  wrongAttempts: number;
  hintsUsed: number;
}

export interface PlayerMatchResult {
  id: string;
  seed: string;
  playerName: string;
  totalScore: number;
  totalTimeMs: number;
  solvedCount: number;
  outcomes: QuestionOutcome[];
}
