import { DIFFICULTY_META } from '../engine/templates';
import type { Difficulty } from '../engine/types';
import type { Game } from '../hooks/useGameState';

export const difficulties = Object.keys(DIFFICULTY_META) as Difficulty[];

export type View = Game['mode'] | 'versus';

export function TopBar({ game, openStats, view, onSelectView }: {
  game: Game; openStats: () => void; view: View; onSelectView: (view: View) => void;
}) {
  return <header>
    <div className="title-row">
      <h1><span className="brand-mark" aria-hidden="true">=</span>Rakam Denklem</h1>
      <button aria-label="İstatistik" aria-haspopup="dialog" onClick={openStats}>İstatistik</button>
    </div>
    <div className="settings-row">
      <div className="segment" role="group" aria-label="Oyun modu">
        {(['level', 'endless', 'versus'] as const).map(mode => {
          const label = mode === 'level' ? 'Level' : mode === 'endless' ? 'Sonsuz' : 'Kapışma';
          return <button key={mode} aria-label={label} aria-pressed={view === mode}
            onClick={() => onSelectView(mode)}>{label}</button>;
        })}
      </div>
      {view !== 'versus' && <div className="pills" role="group" aria-label="Zorluk">
        {difficulties.map(difficulty => <button key={difficulty}
          aria-label={DIFFICULTY_META[difficulty].label} aria-pressed={game.difficulty === difficulty}
          onClick={() => game.changeDifficulty(difficulty)}>{DIFFICULTY_META[difficulty].label}</button>)}
      </div>}
    </div>
    {view !== 'versus' && <div className="summary"><span>Seri <b>{game.sessionStreak}</b></span><span>Çözülen <b>{game.storageState.stats.wins}</b></span></div>}
  </header>;
}
