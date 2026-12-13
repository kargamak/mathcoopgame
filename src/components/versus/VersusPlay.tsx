import type { VersusState } from '../../versus/useVersusState';
import { DigitKeypad } from '../DigitKeypad';
import { PuzzleBoard } from '../EquationBoard';

export function formatTime(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}

export function VersusPlay({ game }: { game: VersusState }) {
  if (game.phase === 'handoff') {
    const name = game.player2Name.trim() || '2. Oyuncu';
    return <section className="board versus-card handoff">
      <h2>1. Oyuncu sırasını tamamladı!</h2><p>Cihazı sıradaki oyuncuya ver: {name}</p>
      <button className="primary" onClick={game.beginSecondPlayer}>{name} Başlasın</button>
    </section>;
  }
  const messages = {
    idle: game.conflictNotice ? 'İşaretli kutulardaki rakamları kontrol et.' : 'Boş kutulara 0–9 arası rakam yerleştir.',
    correct: `Harika! +${game.lastEarnedScore} puan (= ${game.puzzle.target})`,
    wrong: `Senin sonucun: ${game.evaluatedValue} (Hedef: ${game.puzzle.target})`,
    div_zero: 'Sıfıra bölme yapılamaz.', non_integer: 'Bölme işlemi tam sayı olmalı.',
    missing: 'Tüm boşluklara bir rakam yerleştir.', skipped: 'Pas geçildi.',
  };
  return <>
    <div className="match-status">
      <strong>{game.playerName}</strong><code>{game.activeSeed}</code>
      <span>Soru {game.questionIndex + 1} / {game.puzzles.length}</span>
      <span aria-label="Soru süresi" role="timer">{formatTime(game.questionElapsedMs)}</span>
      <b>{game.outcomes.reduce((sum, o) => sum + o.score, 0)} puan</b>
    </div>
    <PuzzleBoard puzzle={game.puzzle} game={game}/>
    <div className={`feedback ${game.conflictNotice ? 'warning' : game.status}`}>
      <span role="status">{messages[game.status]}</span>
      {game.status === 'correct' && <button className="primary" onClick={game.nextQuestion}>
        {game.questionIndex + 1 < game.puzzles.length ? 'Sonraki Soru →' :
          game.playStyle === 'passplay' && game.activePlayerIndex === 0 ? 'Sırayı Devret →' : 'Sonuçları Gör →'}
      </button>}
    </div>
    <DigitKeypad game={game} skipQuestion={game.skipQuestion}/>
  </>;
}
