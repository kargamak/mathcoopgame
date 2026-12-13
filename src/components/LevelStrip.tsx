import { getRemainingCount } from '../engine/puzzleSelector';
import { DIFFICULTY_META } from '../engine/templates';
import type { Game } from '../hooks/useGameState';

export function LevelStrip({ game }: { game: Game }) {
  const { currentLevel, winsInLevel } = game.storageState.levelProgress[game.difficulty];
  const { maxLevel, questionsPerLevel } = DIFFICULTY_META[game.difficulty];
  const remaining = getRemainingCount(
    game.difficulty,
    game.storageState.seenKeys,
    game.mode === 'level' ? currentLevel : undefined,
  );
  return <section className="level-strip" aria-label="Seviye durumu">
    <div className="strip-heading"><strong>{game.mode === 'level' ? 'Seviye' : 'Sonsuz Mod — Tüm Şablonlar'}</strong>
      <span>{remaining} görülmemiş soru</span></div>
    {game.mode === 'level' && <>
      <div className="levels">{Array.from({ length: maxLevel }, (_, i) => i + 1).map(level =>
        <button key={level} aria-label={`Level ${level}`} aria-pressed={level === currentLevel}
          onClick={() => game.changeLevel(level)}>Level {level}</button>)}</div>
      <div className="progress"><progress aria-label="Seviye ilerlemesi" value={winsInLevel} max={questionsPerLevel}/>
        <span>{winsInLevel} / {questionsPerLevel}</span></div>
    </>}
  </section>;
}
