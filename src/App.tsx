import { useState } from 'react';
import { DigitKeypad } from './components/DigitKeypad';
import { EquationBoard } from './components/EquationBoard';
import { FeedbackBanner } from './components/FeedbackBanner';
import { LevelStrip } from './components/LevelStrip';
import { StatsModal } from './components/StatsModal';
import { TopBar, type View } from './components/TopBar';
import { VersusLobby } from './components/versus/VersusLobby';
import { VersusPlay } from './components/versus/VersusPlay';
import { VersusResults } from './components/versus/VersusResults';
import { useGameState } from './hooks/useGameState';
import { readUrlInvite } from './versus/resultCode';
import { useVersusState } from './versus/useVersusState';

export default function App() {
  const [statsOpen, setStatsOpen] = useState(false);
  const [inVersus, setInVersus] = useState(() => !!readUrlInvite(window.location.search).seed);
  const game = useGameState(statsOpen || inVersus);
  const view = inVersus ? 'versus' : game.mode;
  const versus = useVersusState(view === 'versus', statsOpen);
  function selectView(next: View) {
    setInVersus(next === 'versus');
    if (next !== 'versus') game.changeMode(next);
  }
  const openStats = () => setStatsOpen(true);
  return <main>
    <TopBar game={game} view={view} onSelectView={selectView} openStats={openStats}/>
    {view === 'versus' ? <div className="versus">
      {versus.phase === 'lobby' ? <VersusLobby game={versus}/> : versus.phase === 'results'
        ? <VersusResults game={versus}/> : <VersusPlay game={versus}/>}
    </div> : <>
      <LevelStrip game={game}/>
      <EquationBoard game={game} openReset={openStats}/>
      <FeedbackBanner game={game}/>
      {game.puzzle && <DigitKeypad game={game}/>}
    </>}
    {statsOpen && <StatsModal game={game} close={() => setStatsOpen(false)}/>}
  </main>;
}
