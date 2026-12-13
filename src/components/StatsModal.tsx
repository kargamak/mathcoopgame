import { useEffect, useRef, useState } from 'react';
import { getRemainingCount, PUZZLE_CATALOG } from '../engine/puzzleSelector';
import { DIFFICULTY_META } from '../engine/templates';
import type { Game } from '../hooks/useGameState';
import { difficulties } from './TopBar';

export function StatsModal({ game, close }: { game: Game; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [confirm, setConfirm] = useState(false);
  const { stats, seenKeys } = game.storageState;
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={dialog} role="dialog" aria-modal="true" aria-labelledby="stats-title"
    onClick={event => { if (event.target === dialog.current) close(); }}
    onCancel={event => { event.preventDefault(); close(); }}>
    <div className="title-row"><h2 id="stats-title">İstatistik</h2>
      <button aria-label="İstatistiği kapat" onClick={close}>Kapat</button></div>
    <dl><dt>Toplam çözülen</dt><dd>{stats.wins}</dd><dt>Kullanılan ipucu</dt><dd>{stats.hints}</dd>
      <dt>Görülen sorular</dt><dd>{seenKeys.length} / {PUZZLE_CATALOG.length}</dd></dl>
    <h3>Görülmemiş sorular</h3>
    <dl>{difficulties.map(difficulty => <div className="stat-row" key={difficulty}>
      <dt>{DIFFICULTY_META[difficulty].label}</dt><dd>{getRemainingCount(difficulty, seenKeys)}</dd>
    </div>)}</dl>
    {confirm ? <div><p>Soru geçmişi sıfırlansın mı? Puanların ve seviye ilerlemen korunur.</p>
      <div className="confirm"><button onClick={() => setConfirm(false)}>Vazgeç</button>
        <button className="danger" onClick={() => { game.resetHistory(); close(); }}>Evet, sıfırla</button></div>
    </div> : <button className="danger" onClick={() => setConfirm(true)}>Soru Geçmişini Sıfırla</button>}
  </dialog>;
}
