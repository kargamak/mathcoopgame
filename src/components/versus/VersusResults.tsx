import { useState } from 'react';
import { buildChallengeUrl, encodeResultCode } from '../../versus/resultCode';
import { rankResults } from '../../versus/scoring';
import type { VersusState } from '../../versus/useVersusState';
import { CopyButton } from './CopyButton';
import { formatTime } from './VersusPlay';

export function VersusResults({ game }: { game: VersusState }) {
  const [rawCode, setRawCode] = useState('');
  const ranked = rankResults(game.results);
  const primary = game.results.find(r => r.id === 'local-0')!;
  const code = encodeResultCode(primary);
  return <div className="versus-results">
    <section className="board versus-card"><h2>Maç sıralaması</h2>
      <ol className="leaderboard">{ranked.map((r, i) => <li key={r.id}>
        <div className="rank-heading"><b>#{i + 1}</b><strong>{r.playerName}</strong>
          {r.id.startsWith('remote-') && <button aria-label={r.playerName + ' skorunu kaldır'}
            onClick={() => game.removeOpponent(r.id)}>Kaldır</button>}</div>
        <dl><div><dt>Toplam Puan</dt><dd>{r.totalScore}</dd></div>
          <div><dt>Doğru</dt><dd>{r.solvedCount}/{game.puzzles.length}</dd></div>
          <div><dt>Toplam Süre</dt><dd>{formatTime(r.totalTimeMs)}</dd></div></dl>
      </li>)}</ol>
    </section>
    <section className="board versus-card"><h2>Paylaş ve karşılaştır</h2>
      {game.playStyle === 'passplay' && <p>Paylaşılacak skor: {primary.playerName}</p>}
      <label>Sonuç Kodun<input className="seed-input" readOnly value={code} onFocus={e => e.currentTarget.select()}/></label>
      <div className="versus-buttons"><CopyButton label="Sonuç Kodunu Kopyala" value={code}/>
        <CopyButton label="Meydan Okuma Linkini Kopyala" value={buildChallengeUrl(window.location.href, game.activeSeed, code)}/></div>
      <form onSubmit={e => { e.preventDefault(); if (game.addOpponentCode(rawCode)) setRawCode(''); }}>
        <label>Rakip Sonuç Kodu Ekle<input value={rawCode} spellCheck={false}
          aria-describedby={game.opponentError ? 'opponent-error' : undefined}
          onChange={e => setRawCode(e.target.value)}/></label><button type="submit">Ekle</button>
      </form>
      {game.opponentError && <p id="opponent-error" role="status" className="danger">{game.opponentError}</p>}
    </section>
    <section className="board versus-card"><h2>Soru karşılaştırması</h2>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Soru karşılaştırması">
        <table><thead><tr><th scope="col">#</th><th scope="col">Hedef</th>
          {ranked.map(r => <th key={r.id} scope="col">{r.playerName}</th>)}</tr></thead>
          <tbody>{game.puzzles.map((p, i) => <tr key={p.key}><th scope="row">Soru {i + 1}</th><td>{p.target}</td>
            {ranked.map(r => { const o = r.outcomes[i];
              return <td key={r.id}>{o.skipped ? 'Pas' : `+${o.score} · ${(o.elapsedMs / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} sn`}</td>;
            })}</tr>)}</tbody>
        </table>
      </div>
    </section>
    <footer className="versus-buttons"><button onClick={game.playSameSeed}>Aynı Seed ile Tekrar</button>
      <button className="primary" onClick={game.backToLobby}>Yeni Kapışma</button></footer>
  </div>;
}
