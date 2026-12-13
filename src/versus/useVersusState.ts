import { useEffect, useState } from 'react';
import { evaluateExpr } from '../engine/evaluator';
import type { Puzzle } from '../engine/puzzleSelector';
import { getSmartHint } from '../engine/solver';
import type { Slot, SlotValues } from '../engine/types';
import { decodeResultCode, encodeResultCode, readUrlInvite } from './resultCode';
import { calculateQuestionScore } from './scoring';
import { createSeed, generateMatchPuzzles, parseSeed } from './seed';
import type { PlayerMatchResult, QuestionCount, QuestionOutcome, VersusDifficulty, VersusPlayStyle } from './types';

type Phase = 'lobby' | 'playing' | 'handoff' | 'results';
type Status = 'idle' | 'correct' | 'wrong' | 'div_zero' | 'non_integer' | 'missing' | 'skipped';
const invalidSeed = 'Geçerli bir seed kodu gir (ör. RD-K05-...).';

function emptyBoard(puzzle?: Puzzle) {
  return {
    values: {} as SlotValues, activeSlot: puzzle?.template.slots[0] ?? 'a',
    status: 'idle' as Status, evaluatedValue: null as number | null,
    hintedSlots: [] as Slot[], conflictSlots: [] as Slot[], conflictNotice: false,
  };
}

function nextEmpty(slots: Slot[], slot: Slot, values: SlotValues) {
  const start = slots.indexOf(slot) + 1;
  return [...slots.slice(start), ...slots.slice(0, start)].find(s => values[s] == null) ?? slot;
}

export function useVersusState(activeView: boolean, modalOpen: boolean) {
  const [invite] = useState(() => {
    const { seed, resultCode } = readUrlInvite(window.location.search);
    const opponent = seed && resultCode ? decodeResultCode(resultCode, seed) : null;
    return { seed, opponent: opponent?.ok ? opponent.result : null };
  });
  const [phase, setPhase] = useState<Phase>('lobby');
  const [playStyle, setPlayStyle] = useState<VersusPlayStyle>('remote');
  const [seedInput, setSeedInput] = useState(() => invite.seed ?? createSeed('karisik', 5));
  const [difficulty, chooseDifficulty] = useState<VersusDifficulty>(() => parseSeed(seedInput)!.difficulty);
  const [count, chooseCount] = useState<QuestionCount>(() => parseSeed(seedInput)!.count);
  const [seedError, setSeedError] = useState<string | null>(null);
  const [player1Name, setPlayer1Name] = useState('1. Oyuncu');
  const [player2Name, setPlayer2Name] = useState('2. Oyuncu');
  const [activeSeed, setActiveSeed] = useState('');
  const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
  const [activePlayerIndex, setPlayer] = useState<0 | 1>(0);
  const [questionIndex, setIndex] = useState(0);
  const [board, setBoard] = useState(() => emptyBoard());
  const [wrongAttempts, setWrong] = useState(0);
  const [hintsUsed, setHints] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [questionElapsedMs, setElapsed] = useState(0);
  const [outcomes, setOutcomes] = useState<QuestionOutcome[]>([]);
  const [results, setResults] = useState<PlayerMatchResult[]>([]);
  const [opponentError, setOpponentError] = useState<string | null>(null);
  const puzzle = puzzles[questionIndex];
  const editable = phase === 'playing' && board.status !== 'correct' && board.status !== 'skipped';
  const playerName = (activePlayerIndex === 0 ? player1Name : player2Name).trim() || (activePlayerIndex + 1) + '. Oyuncu';
  const initialOpponents = playStyle === 'remote' && invite.opponent && invite.seed === parseSeed(seedInput)?.normalized
    ? [invite.opponent] : [];

  useEffect(() => {
    if (!editable) return;
    const timer = window.setInterval(() => setElapsed(Math.round(performance.now() - startedAt)), 250);
    return () => window.clearInterval(timer);
  }, [editable, startedAt]);

  function updateSeedInput(raw: string) {
    setSeedInput(raw);
    const parsed = parseSeed(raw);
    setSeedError(parsed ? null : invalidSeed);
    if (parsed) { chooseDifficulty(parsed.difficulty); chooseCount(parsed.count); }
  }
  function setDifficulty(value: VersusDifficulty) {
    if (phase === 'lobby') updateSeedInput(createSeed(value, count));
  }
  function setCount(value: QuestionCount) {
    if (phase === 'lobby') updateSeedInput(createSeed(difficulty, value));
  }
  function regenerateSeed() { updateSeedInput(createSeed(difficulty, count)); }

  function resetQuestion(index: number, next: Puzzle) {
    setIndex(index);
    setBoard(emptyBoard(next));
    setHints(0);
    setWrong(0);
    setElapsed(0);
    setStartedAt(performance.now());
  }
  function startMatch() {
    const parsed = parseSeed(seedInput);
    if (!parsed) { setSeedError(invalidSeed); return; }
    const next = generateMatchPuzzles(parsed.normalized);
    updateSeedInput(parsed.normalized);
    setActiveSeed(parsed.normalized);
    setPuzzles(next);
    setPlayer(0);
    setResults(initialOpponents);
    setOpponentError(null);
    setOutcomes([]);
    resetQuestion(0, next[0]);
    setPhase('playing');
  }
  function beginSecondPlayer() {
    if (phase !== 'handoff') return;
    setPlayer(1);
    setOutcomes([]);
    resetQuestion(0, puzzles[0]);
    setPhase('playing');
  }
  function advance(completed: QuestionOutcome[]) {
    const next = questionIndex + 1;
    if (next < puzzles.length) { resetQuestion(next, puzzles[next]); return; }
    const result: PlayerMatchResult = {
      id: 'local-' + activePlayerIndex, playerName, seed: activeSeed, outcomes: completed,
      totalScore: completed.reduce((sum, o) => sum + o.score, 0),
      totalTimeMs: completed.reduce((sum, o) => sum + o.elapsedMs, 0),
      solvedCount: completed.filter(o => o.solved).length,
    };
    setResults(previous => [...previous.filter(r => r.id.startsWith('local-')), result,
      ...previous.filter(r => !r.id.startsWith('local-'))]);
    setPhase(playStyle === 'passplay' && activePlayerIndex === 0 ? 'handoff' : 'results');
  }
  function finishQuestion(solved: boolean, hints = hintsUsed) {
    const elapsedMs = Math.round(performance.now() - startedAt);
    const details = { difficulty: puzzle.difficulty, elapsedMs, wrongAttempts, hintsUsed: hints, solved, skipped: !solved };
    const outcome = { ...details, puzzleKey: puzzle.key, templateId: puzzle.templateId, target: puzzle.target,
      score: calculateQuestionScore(details) };
    const completed = [...outcomes, outcome];
    setElapsed(elapsedMs);
    setOutcomes(completed);
    setBoard({ ...board, evaluatedValue: solved ? puzzle.target : null, status: solved ? 'correct' : 'skipped',
      conflictNotice: false, conflictSlots: [] });
    if (!solved) advance(completed);
  }
  function nextQuestion() { if (phase === 'playing' && board.status === 'correct') advance(outcomes); }
  function skipQuestion() { if (editable) finishQuestion(false); }

  function selectSlot(slot: Slot) {
    if (editable && puzzle.template.slots.includes(slot)) setBoard({ ...board, activeSlot: slot });
  }
  function edit(digit?: number) {
    if (!editable) return;
    const { activeSlot } = board;
    const values = { ...board.values };
    if (digit === undefined) delete values[activeSlot];
    else values[activeSlot] = digit;
    setBoard({ ...emptyBoard(puzzle), values, hintedSlots: board.hintedSlots.filter(s => s !== activeSlot),
      activeSlot: digit === undefined ? activeSlot : nextEmpty(puzzle.template.slots, activeSlot, values) });
  }
  function inputDigit(digit: number) { if (Number.isInteger(digit) && digit >= 0 && digit <= 9) edit(digit); }
  function backspace() { edit(); }
  function clearAll() { if (editable) setBoard(emptyBoard(puzzle)); }

  function checkAnswer() {
    if (!editable) return;
    const answer = evaluateExpr(puzzle.template.expr, puzzle.template.slots, board.values);
    if (answer.ok && answer.value === puzzle.target) { finishQuestion(true); return; }
    const errors = { DIV_BY_ZERO: 'div_zero', NON_INTEGER_DIVISION: 'non_integer', MISSING_SLOT: 'missing', INVALID_DIGIT: 'missing' } as const;
    const status = answer.ok ? 'wrong' : errors[answer.error];
    if (status !== 'missing') setWrong(wrongAttempts + 1);
    setBoard({ ...board, status, evaluatedValue: answer.ok ? answer.value : null, conflictSlots: [], conflictNotice: false });
  }
  function useSmartHint() {
    if (!editable) return;
    const hint = getSmartHint(puzzle.template, puzzle.target, board.values, puzzle.canonicalDigits);
    setHints(hintsUsed + 1);
    if (hint.kind === 'solved') { finishQuestion(true, hintsUsed + 1); return; }
    const slot = hint.kind === 'fill' ? hint.slot : hint.fixSlot;
    const digit = hint.kind === 'fill' ? hint.digit : hint.fixDigit;
    const remaining = hint.kind === 'conflict' ? hint.conflictSlots.filter(s => s !== slot) : [];
    const values = { ...board.values, [slot]: digit };
    setBoard({ ...board, values, evaluatedValue: null, status: 'idle', conflictSlots: remaining,
      conflictNotice: remaining.length > 0, hintedSlots: [...new Set([...board.hintedSlots, slot])],
      activeSlot: remaining[0] ?? nextEmpty(puzzle.template.slots, slot, values) });
  }
  function addOpponentCode(rawCode: string) {
    const decoded = decodeResultCode(rawCode, activeSeed);
    if (!decoded.ok) { setOpponentError(decoded.error); return false; }
    if (results.some(r => r.id === decoded.result.id || encodeResultCode(r) === encodeResultCode(decoded.result))) {
      setOpponentError('Bu sonuç zaten sıralamada.'); return false;
    }
    setResults([...results, decoded.result]);
    setOpponentError(null);
    return true;
  }
  function removeOpponent(id: string) {
    if (id.startsWith('remote-')) setResults(previous => previous.filter(r => r.id !== id));
  }
  function backToLobby() {
    regenerateSeed();
    setPhase('lobby');
    setOpponentError(null);
  }
  useEffect(() => {
    if (!activeView || modalOpen || phase !== 'playing') return;
    function keydown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
        event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      const key = event.key;
      if (key === 'Enter') {
        if (event.target instanceof Element && event.target.closest('button:not(.slot):not(.digit)')) return;
        if (!event.repeat) { if (board.status === 'correct') nextQuestion(); else checkAnswer(); }
      } else if (editable && (/^[0-9]$/.test(key) || key === 'Backspace' || key === 'Delete')) {
        const focused = document.activeElement;
        if (focused instanceof HTMLButtonElement && !focused.matches('.slot, .digit')) focused.blur();
        if (key.length === 1) inputDigit(Number(key)); else backspace();
      } else if (editable && (key === 'ArrowLeft' || key === 'ArrowRight')) {
        const slots = puzzle.template.slots;
        selectSlot(slots[(slots.indexOf(board.activeSlot) + slots.length + (key === 'ArrowLeft' ? -1 : 1)) % slots.length]);
      } else return;
      event.preventDefault();
    }
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  });

  return { ...board, phase, hasUrlInvite: !!invite.seed, initialOpponents, playStyle, difficulty, count, seedInput, seedError,
    player1Name, player2Name, playerName, activeSeed, puzzles, puzzle, activePlayerIndex, questionIndex, wrongAttempts,
    hintsUsed, questionElapsedMs, lastEarnedScore: board.status === 'correct' ? outcomes[outcomes.length - 1].score : null,
    outcomes, results, opponentError, setPlayStyle, setDifficulty, setCount, regenerateSeed, updateSeedInput,
    setPlayer1Name, setPlayer2Name, startMatch, beginSecondPlayer, selectSlot, inputDigit, backspace, clearAll,
    checkAnswer, useSmartHint, skipQuestion, nextQuestion, addOpponentCode, removeOpponent, playSameSeed: startMatch, backToLobby };
}
export type VersusState = ReturnType<typeof useVersusState>;
