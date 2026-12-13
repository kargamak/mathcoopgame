import { DIFFICULTY_META } from '../../engine/templates';
import { buildChallengeUrl } from '../../versus/resultCode';
import { parseSeed } from '../../versus/seed';
import type { VersusState } from '../../versus/useVersusState';
import { difficulties } from '../TopBar';
import { CopyButton } from './CopyButton';

export function VersusLobby({ game }: { game: VersusState }) {
  const remote = game.playStyle === 'remote';
  return <section className="board versus-card">
    <h2>Kapışma</h2>
    <div className="segment" role="group" aria-label="Kapışma türü">
      <button aria-pressed={remote} onClick={() => game.setPlayStyle('remote')}>Uzaktan (Seed)</button>
      <button aria-pressed={!remote} onClick={() => game.setPlayStyle('passplay')}>Aynı Cihazda (Sırayla)</button>
    </div>
    <div className="name-fields">
      <label>{remote ? 'Oyuncu Adı' : '1. Oyuncu'}<input value={game.player1Name}
        onChange={e => game.setPlayer1Name(e.target.value)}/></label>
      {!remote && <label>2. Oyuncu<input value={game.player2Name} onChange={e => game.setPlayer2Name(e.target.value)}/></label>}
    </div>
    <fieldset><legend>Zorluk</legend><div className="pills">
      {([...difficulties, 'karisik'] as const).map(value => <button key={value} aria-pressed={game.difficulty === value}
        onClick={() => game.setDifficulty(value)}>{value === 'karisik' ? 'Karışık' : DIFFICULTY_META[value].label}</button>)}
    </div></fieldset>
    <fieldset><legend>Soru sayısı</legend><div className="pills">
      {([5, 10, 15] as const).map(n => <button key={n} aria-pressed={game.count === n}
        onClick={() => game.setCount(n)}>{n} Soru</button>)}
    </div></fieldset>
    <div className="seed-section">
      <label>Seed Kodu<input className="seed-input" value={game.seedInput} spellCheck={false}
        aria-invalid={!!game.seedError} aria-describedby={game.seedError ? 'seed-error' : undefined}
        onChange={e => game.updateSeedInput(e.target.value)}/></label>
      {game.seedError && <p id="seed-error" className="danger" role="status">{game.seedError}</p>}
      <div className="versus-buttons"><button onClick={game.regenerateSeed}>Yeni Seed</button>
        <CopyButton label="Linki Kopyala" disabled={!parseSeed(game.seedInput)}
          value={buildChallengeUrl(window.location.href, game.seedInput)}/></div>
      {game.initialOpponents.map(r => <p className="invite-badge" key={r.id}>Davetli maç: {r.playerName} skoru hazır</p>)}
    </div>
    <button className="primary" onClick={game.startMatch}>Maçı Başlat</button>
  </section>;
}
