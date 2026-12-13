import { tokenizeExpr } from '../engine/evaluator';
import { DIFFICULTY_META } from '../engine/templates';
import type { Game } from '../hooks/useGameState';
import { difficulties } from './TopBar';

export function EquationBoard({ game, openReset }: { game: Game; openReset: () => void }) {
  const { puzzle } = game;
  if (!puzzle) {
    const next = difficulties[(difficulties.indexOf(game.difficulty) + 1) % difficulties.length];
    return <section className="board empty"><h2>Bu seviyedeki görülmemiş sorular tükendi!</h2>
      <button onClick={() => game.changeDifficulty(next)}>{DIFFICULTY_META[next].label} zorluğuna geç</button>
      <button onClick={() => game.changeMode(game.mode === 'level' ? 'endless' : 'level')}>Mod değiştir</button>
      <button onClick={openReset}>Soru geçmişini sıfırla</button>
    </section>;
  }
  return <PuzzleBoard game={game} puzzle={puzzle}/>;
}

type BoardControls = Pick<Game, 'values' | 'hintedSlots' | 'conflictSlots' | 'activeSlot' | 'selectSlot'> & { status: string };

export function PuzzleBoard({ game, puzzle }: { game: BoardControls; puzzle: NonNullable<Game['puzzle']> }) {
  return <section className="board" aria-label="Denklem">
    <div className="board-heading"><span>Denklem</span><span>{DIFFICULTY_META[puzzle.difficulty].label}</span></div>
    <div className="equation">{tokenizeExpr(puzzle.template.expr).map((token, i) => {
      if (token.kind !== 'slot') return <span key={i}>{token.kind === 'op' ? token.symbol : token.value}</span>;
      const slot = token.slot;
      const value = game.values[slot];
      const state = game.status === 'correct' ? 'solved' : game.conflictSlots.includes(slot) ? 'conflict'
        : game.hintedSlots.includes(slot) ? 'hinted' : '';
      return <button key={slot} className={`slot ${state} ${value == null ? 'vacant' : ''}`}
        aria-label={`${slot} kutusu, ${value ?? 'boş'}${state === 'conflict' ? ', çakışıyor' : state === 'hinted' ? ', ipucu' : ''}`}
        aria-pressed={game.activeSlot === slot} disabled={game.status === 'correct'}
        onClick={() => game.selectSlot(slot)}>{value ?? slot}</button>;
    })}<strong className="target">= {puzzle.target}</strong></div>
  </section>;
}
