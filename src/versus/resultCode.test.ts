import { expect, it } from 'vitest';
import { buildChallengeUrl, decodeResultCode, encodeResultCode, readUrlInvite } from './resultCode';
import { calculateQuestionScore } from './scoring';
import { fnv1a, generateMatchPuzzles } from './seed';

const seed = 'RD-M05-234567';
const playerName = 'İpek çğ ıöşü';
const outcomes = generateMatchPuzzles(seed).map((puzzle, i) => {
  const input = { difficulty: puzzle.difficulty, elapsedMs: i * 1000, wrongAttempts: i, hintsUsed: 1,
    solved: i < 3, skipped: i === 3 };
  return { ...input, puzzleKey: puzzle.key, templateId: puzzle.templateId, target: puzzle.target,
    score: calculateQuestionScore(input) };
});
const result = { seed, playerName, id: 'local', totalScore: -1, solvedCount: -1, totalTimeMs: -1, outcomes };
const code = encodeResultCode(result);

function checkedCode(payload: string): string {
  const body = 'RDR1-' + payload;
  return body + '.' + fnv1a(body).toString(16).padStart(8, '0').slice(0, 4).toUpperCase();
}

function codeFor(payload: unknown): string {
  return checkedCode(btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''));
}

it('round trips UTF-8, rebuilds puzzle details and totals, and assigns a stable remote ID', () => {
  expect(code).toMatch(/^RDR1-[\w-]+\.[0-9A-F]{4}$/);
  const decoded = decodeResultCode(code, 'rdm05234567');
  expect(decoded).toEqual({ ok: true, result: { ...result, id: expect.stringMatching(/^remote-/),
    totalScore: outcomes.reduce((sum, o) => sum + o.score, 0), totalTimeMs: 10_000, solvedCount: 3 } });
  expect(decodeResultCode(code, seed)).toEqual(decoded);
});

it('rounds and clamps elapsed milliseconds on encoding', () => {
  const changed = outcomes.map((outcome, i) => {
    const updated = { ...outcome, elapsedMs: i === 0 ? -1 : outcome.elapsedMs + 0.6 };
    return { ...updated, score: calculateQuestionScore(updated) };
  });
  const decoded = decodeResultCode(encodeResultCode({ ...result, outcomes: changed }), seed);
  expect(decoded.ok && decoded.result.outcomes.map(o => o.elapsedMs)).toEqual([0, 1001, 2001, 3001, 4001]);
});

it('distinguishes invalid seeds, mismatched seeds, malformed codes, and checksum damage', () => {
  expect(decodeResultCode(code, '')).toEqual({ ok: false, error: 'Geçersiz seed formatı.' });
  expect(decodeResultCode(code, 'RD-K05-222222')).toEqual({ ok: false, error: "Bu sonuç kodu farklı bir seed'e ait." });
  expect(decodeResultCode(code.slice(1), seed)).toEqual({ ok: false, error: 'Geçersiz sonuç kodu formatı.' });
  const damaged = code.slice(0, -1) + (code.endsWith('0') ? '1' : '0');
  expect(decodeResultCode(damaged, seed)).toEqual({ ok: false, error: 'Sonuç kodu bozuk veya eksik kopyalanmış.' });
});

it('rejects invalid bytes, JSON, payloads, tuple fields, and forged scores even with a valid checksum', () => {
  const tuples = outcomes.map(o => [Number(o.solved), Number(o.skipped), o.score, o.elapsedMs, o.wrongAttempts, o.hintsUsed]);
  const payload = { s: seed, n: 'Ada', o: tuples };
  const bad = [checkedCode('_w'), checkedCode('ew'), codeFor(null), codeFor({ ...payload, n: 1 }),
    codeFor({ ...payload, o: tuples.slice(1) })];
  for (const first of [null, [], [true, 0, 120, 0, 0, 1], [2, 0, 120, 0, 0, 1], [1, 3, 120, 0, 0, 1],
    [1, 0, 120, -1, 0, 1], [1, 0, 120, 0, 0.5, 1], [1, 0, 120, 0, 0, '1'], [1, 0, 999, 0, 0, 1]]) {
    bad.push(codeFor({ ...payload, o: [first, ...tuples.slice(1)] }));
  }
  for (const raw of bad) expect(decodeResultCode(raw, seed)).toEqual({ ok: false, error: 'Sonuç kodu doğrulanamadı.' });
});

it('round trips optional invite results and preserves the base URL path, other parameters, and fragment', () => {
  const url = new URL(buildChallengeUrl('https://example.org/game?lang=tr#play', seed, code));
  expect(url.pathname + url.hash).toBe('/game#play');
  expect(url.searchParams.get('lang')).toBe('tr');
  expect(readUrlInvite(url.search)).toEqual({ seed, resultCode: code });
  expect(readUrlInvite(new URL(buildChallengeUrl(url.href, seed)).search)).toEqual({ seed, resultCode: null });
  expect(readUrlInvite('?seed=rdm05234567')).toEqual({ seed, resultCode: null });
  expect(readUrlInvite('?seed=bad&r=result')).toEqual({ seed: null, resultCode: 'result' });
  expect(readUrlInvite('')).toEqual({ seed: null, resultCode: null });
});
