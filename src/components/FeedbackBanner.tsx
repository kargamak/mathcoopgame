import type { Game } from '../hooks/useGameState';

export function FeedbackBanner({ game }: { game: Game }) {
  const target = game.puzzle?.target;
  const messages = {
    correct: `Harika! Doğru çözüm (= ${target})`,
    wrong: `Senin sonucun: ${game.evaluatedValue} (Hedef: ${target})`,
    div_zero: 'Sıfıra bölme yapılamaz.',
    non_integer: 'Bölme işlemi tam sayı olmalı.',
    missing: 'Tüm boşluklara bir rakam yerleştir.',
    idle: game.conflictNotice ? 'Bazı rakamlar hedefe ulaşmayı engelliyor; işaretli kutuları kontrol et.'
      : 'Boş kutulara 0–9 arası rakam yerleştir.',
    exhausted: '',
  };
  return <div className={`feedback ${game.conflictNotice ? 'warning' : game.status}`}>
    <div role="status" aria-live="polite" aria-atomic="true">{messages[game.status]}
      {game.leveledUpNotice && <small>{game.leveledUpNotice}</small>}</div>
    {game.status === 'correct' && <button className="primary" aria-label="Sonraki soru" onClick={game.nextPuzzle}>Sonraki Soru →</button>}
  </div>;
}
