import { calculateQuestionScore } from './scoring';
import { fnv1a, generateMatchPuzzles, parseSeed } from './seed';
import type { PlayerMatchResult, QuestionOutcome } from './types';

const prefix = 'RDR1-';
const invalidFormat = 'Geçersiz sonuç kodu formatı.';
const invalidChecksum = 'Sonuç kodu bozuk veya eksik kopyalanmış.';
const invalidResult = 'Sonuç kodu doğrulanamadı.';

function hashHex(text: string): string {
  return fnv1a(text).toString(16).padStart(8, '0').toUpperCase();
}

function checksum(body: string): string {
  return hashHex(body).slice(0, 4);
}

export function encodeResultCode(result: PlayerMatchResult): string {
  const payload = {
    s: result.seed,
    n: result.playerName,
    o: result.outcomes.map(o => [
      Number(o.solved), Number(o.skipped), o.score,
      Math.max(0, Math.round(o.elapsedMs)), o.wrongAttempts, o.hintsUsed,
    ]),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const binary = Array.from(bytes, byte => String.fromCharCode(byte)).join('');
  const base64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const body = prefix + base64;
  return body + '.' + checksum(body);
}

type DecodeResult = { ok: true; result: PlayerMatchResult } | { ok: false; error: string };

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function decodeResultCode(raw: string, expectedSeed: string): DecodeResult {
  const parsed = parseSeed(expectedSeed);
  if (!parsed) return { ok: false, error: 'Geçersiz seed formatı.' };
  const match = /^RDR1-([A-Za-z0-9_-]+)\.([0-9A-F]{4})$/.exec(raw.trim());
  if (!match) return { ok: false, error: invalidFormat };
  const [, base64, check] = match;
  if (checksum(prefix + base64) !== check) return { ok: false, error: invalidChecksum };

  let payload: unknown;
  try {
    const binary = atob(base64.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return { ok: false, error: invalidResult };
  }
  if (typeof payload !== 'object' || payload === null || !('s' in payload) || typeof payload.s !== 'string'
    || !('n' in payload) || typeof payload.n !== 'string' || !('o' in payload) || !Array.isArray(payload.o)) {
    return { ok: false, error: invalidResult };
  }
  if (payload.s !== parsed.normalized) return { ok: false, error: "Bu sonuç kodu farklı bir seed'e ait." };

  const puzzles = generateMatchPuzzles(parsed.normalized);
  if (payload.o.length !== puzzles.length) return { ok: false, error: invalidResult };
  const outcomes: QuestionOutcome[] = [];
  let totalScore = 0;
  let totalTimeMs = 0;
  let solvedCount = 0;
  for (const [index, puzzle] of puzzles.entries()) {
    const tuple: unknown = payload.o[index];
    if (!Array.isArray(tuple) || tuple.length !== 6 || !tuple.every(isNonNegativeInteger)) {
      return { ok: false, error: invalidResult };
    }
    const [solvedFlag, skippedFlag, score, elapsedMs, wrongAttempts, hintsUsed] = tuple;
    if (solvedFlag > 1 || skippedFlag > 1) return { ok: false, error: invalidResult };
    const outcome = {
      puzzleKey: puzzle.key, templateId: puzzle.templateId, target: puzzle.target, difficulty: puzzle.difficulty,
      solved: solvedFlag === 1, skipped: skippedFlag === 1, score, elapsedMs, wrongAttempts, hintsUsed,
    };
    if (calculateQuestionScore(outcome) !== score) return { ok: false, error: invalidResult };
    outcomes.push(outcome);
    totalScore += score;
    totalTimeMs += elapsedMs;
    solvedCount += solvedFlag;
  }
  return { ok: true, result: {
    id: 'remote-' + check + '-' + hashHex(base64), seed: parsed.normalized,
    playerName: payload.n, totalScore, totalTimeMs, solvedCount, outcomes,
  } };
}

export function buildChallengeUrl(baseUrl: string, seed: string, resultCode?: string): string {
  const url = new URL(baseUrl);
  url.searchParams.set('seed', parseSeed(seed)?.normalized ?? seed);
  if (resultCode) url.searchParams.set('r', resultCode);
  else url.searchParams.delete('r');
  return url.toString();
}

export function readUrlInvite(search: string): { seed: string | null; resultCode: string | null } {
  const params = new URLSearchParams(search);
  return { seed: parseSeed(params.get('seed') ?? '')?.normalized ?? null, resultCode: params.get('r') };
}
