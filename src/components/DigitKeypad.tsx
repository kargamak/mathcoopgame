import type { Game } from '../hooks/useGameState';

type Controls = Pick<Game, 'inputDigit' | 'backspace' | 'clearAll' | 'useSmartHint' | 'checkAnswer'> & { status: string };

export function DigitKeypad({ game, skipQuestion }: { game: Controls; skipQuestion?: () => void }) {
  const solved = game.status === 'correct';
  return <section aria-label="Rakam tuş takımı">
    <div className="digits">{Array.from({ length: 10 }, (_, digit) => <button
      className="digit" aria-label={String(digit)} key={digit} disabled={solved}
      onClick={() => game.inputDigit(digit)}>{digit}</button>)}</div>
    <div className={skipQuestion ? "actions versus-actions" : "actions"}>
      <button aria-label="Sil" disabled={solved} onClick={game.backspace}>⌫ Sil</button>
      <button aria-label="Temizle" disabled={solved} onClick={game.clearAll}>Temizle</button>
      <button className="hint" disabled={solved} onClick={game.useSmartHint}>{skipQuestion ? 'İpucu (−30)' : 'İpucu'}</button>
      {skipQuestion && <button disabled={solved} onClick={skipQuestion}>Pas Geç</button>}
      <button className="primary" aria-label="Kontrol et" disabled={solved} onClick={game.checkAnswer}>Kontrol Et</button>
    </div>
  </section>;
}
