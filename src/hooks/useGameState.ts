import { useEffect, useRef, useState } from 'react';
import { evaluateExpr } from '../engine/evaluator';
import { selectNextPuzzle, type Puzzle } from '../engine/puzzleSelector';
import { getSmartHint } from '../engine/solver';
import type { Difficulty, GameMode, Slot, SlotValues } from '../engine/types';
import { loadState, markSeenKey, recordHint, recordWin, resetSeenHistory, setCurrentLevel } from '../state/storage';

type Status = 'idle' | 'correct' | 'wrong' | 'div_zero' | 'non_integer' | 'missing' | 'exhausted';

function freshBoard(puzzle: Puzzle | null) {
  return {
    puzzle, values: {} as SlotValues, activeSlot: puzzle?.template.slots[0] ?? 'a',
    status: (puzzle ? 'idle' : 'exhausted') as Status, evaluatedValue: null as number | null,
    hintedSlots: [] as Slot[], conflictSlots: [] as Slot[], leveledUpNotice: null as string | null,
    conflictNotice: false,
  };
}

function nextEmpty(slots: Slot[], from: Slot, values: SlotValues) {
  const index = slots.indexOf(from) + 1;
  return [...slots.slice(index), ...slots.slice(0, index)].find(slot => values[slot] == null) ?? from;
}

export function useGameState(modalOpen: boolean) {
  const [mode, setMode] = useState<GameMode>('level');
  const [difficulty, setDifficulty] = useState<Difficulty>('kolay');
  const [storageState, setStorageState] = useState(loadState);
  const [board, setBoard] = useState(() => freshBoard(null));
  const [sessionStreak, setSessionStreak] = useState(0);
  const initialized = useRef(false);
  const { puzzle, activeSlot, values, status } = board;
  const editable = puzzle !== null && status !== 'correct';

  function draw(selectedMode: GameMode, selectedDifficulty: Difficulty, saved = loadState()) {
    const next = selectNextPuzzle({
      mode: selectedMode, difficulty: selectedDifficulty,
      level: saved.levelProgress[selectedDifficulty].currentLevel, seenKeys: saved.seenKeys,
      persistSeen: key => { saved = markSeenKey(key); },
    });
    setStorageState(saved);
    setBoard(freshBoard(next));
  }
  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      draw('level', 'kolay');
    }
    const sync = () => setStorageState(loadState());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function selectSlot(slot: Slot) {
    if (editable && puzzle.template.slots.includes(slot)) setBoard({ ...board, activeSlot: slot });
  }
  function edit(digit?: number) {
    if (!editable) return;
    const updated = { ...values };
    if (digit === undefined) delete updated[activeSlot];
    else updated[activeSlot] = digit;
    setBoard({
      ...board, values: updated, status: 'idle', conflictSlots: [], conflictNotice: false, evaluatedValue: null,
      hintedSlots: board.hintedSlots.filter(slot => slot !== activeSlot),
      activeSlot: digit === undefined ? activeSlot : nextEmpty(puzzle.template.slots, activeSlot, updated),
    });
  }
  function inputDigit(digit: number) {
    if (Number.isInteger(digit) && digit >= 0 && digit <= 9) edit(digit);
  }
  function backspace() { edit(); }
  function clearAll() { if (editable) setBoard(freshBoard(puzzle)); }
  function checkAnswer() {
    if (!editable) return;
    const result = evaluateExpr(puzzle.template.expr, puzzle.template.slots, values);
    const checked = { ...board, conflictNotice: false, conflictSlots: [], evaluatedValue: null };
    if (!result.ok) {
      const errors = { DIV_BY_ZERO: 'div_zero', NON_INTEGER_DIVISION: 'non_integer', MISSING_SLOT: 'missing', INVALID_DIGIT: 'missing' } as const;
      setBoard({ ...checked, status: errors[result.error] });
    } else if (result.value !== puzzle.target) {
      setBoard({ ...checked, status: 'wrong', evaluatedValue: result.value });
      setSessionStreak(0);
    } else {
      const saved = recordWin(difficulty, mode);
      const level = saved.levelProgress[difficulty].currentLevel;
      setStorageState(saved);
      setSessionStreak(count => count + 1);
      setBoard({ ...checked, status: 'correct', leveledUpNotice: mode === 'level' && level > storageState.levelProgress[difficulty].currentLevel
        ? `Tebrikler! Level ${level} açıldı` : null });
    }
  }
  function useSmartHint() {
    if (!editable) return;
    const hint = getSmartHint(puzzle.template, puzzle.target, values, puzzle.canonicalDigits);
    setStorageState(recordHint());
    if (hint.kind === 'solved') { checkAnswer(); return; }
    const conflict = hint.kind === 'conflict';
    const slot = conflict ? hint.fixSlot : hint.slot;
    const updated = { ...values, [slot]: conflict ? hint.fixDigit : hint.digit };
    const remaining = conflict ? hint.conflictSlots.filter(s => s !== slot) : [];
    setBoard({
      ...board, values: updated, status: 'idle', evaluatedValue: null,
      hintedSlots: [...new Set([...board.hintedSlots, slot])], conflictSlots: remaining,
      conflictNotice: remaining.length > 0,
      activeSlot: remaining[0] ?? nextEmpty(puzzle.template.slots, slot, updated),
    });
  }

  function nextPuzzle() { draw(mode, difficulty); }
  function changeMode(next: GameMode) { if (next !== mode) { setMode(next); draw(next, difficulty); } }
  function changeDifficulty(next: Difficulty) { if (next !== difficulty) { setDifficulty(next); draw(mode, next); } }
  function changeLevel(level: number) {
    if (mode === 'level' && level !== storageState.levelProgress[difficulty].currentLevel)
      draw(mode, difficulty, setCurrentLevel(difficulty, level));
  }
  function resetHistory() { draw(mode, difficulty, resetSeenHistory()); }

  useEffect(() => {
    if (modalOpen || !puzzle) return;
    function keydown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const key = event.key;
      if (key === 'Enter') {
        // Preserve native keyboard activation when navigating toolbar and action buttons.
        if (event.target instanceof Element && event.target.closest('button:not(.slot):not(.digit)')) return;
        event.preventDefault();
        if (!event.repeat) { if (status === 'correct') nextPuzzle(); else checkAnswer(); }
        return;
      }
      if (!editable) return;
      if (/^[0-9]$/.test(key)) {
        if (document.activeElement instanceof HTMLButtonElement && !document.activeElement.classList.contains('slot') && !document.activeElement.classList.contains('digit')) {
          document.activeElement.blur();
        }
        inputDigit(Number(key));
      } else if (key === 'Backspace' || key === 'Delete') {
        if (document.activeElement instanceof HTMLButtonElement && !document.activeElement.classList.contains('slot') && !document.activeElement.classList.contains('digit')) {
          document.activeElement.blur();
        }
        backspace();
      } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
        const slots = puzzle!.template.slots;
        const direction = key === 'ArrowLeft' ? -1 : 1;
        selectSlot(slots[(slots.indexOf(activeSlot) + direction + slots.length) % slots.length]);
      } else return;
      event.preventDefault();
    }
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  });
  return { ...board, mode, difficulty, storageState, sessionStreak, selectSlot, inputDigit, backspace,
    clearAll, checkAnswer, useSmartHint, nextPuzzle, changeMode, changeDifficulty, changeLevel, resetHistory };
}
export type Game = ReturnType<typeof useGameState>;
