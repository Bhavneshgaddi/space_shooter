import React, { useState, useCallback } from 'react';
import Game from './components/Game';
import { Terminal, Cpu, AlertTriangle, Play, RotateCcw } from 'lucide-react';

type GameState = 'start' | 'playing' | 'gameover';

const GlitchText = ({ text, className = "" }: { text: string, className?: string }) => (
  <div className={`glitch-wrapper ${className}`}>
    <div className="glitch" data-text={text}>{text}</div>
  </div>
);

export default function App() {
  const [gameState, setGameState] = useState<GameState>('start');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [highScore, setHighScore] = useState(0);

  const startGame = () => {
    setScore(0);
    setLives(3);
    setGameState('playing');
  };

  const handleGameOver = useCallback((finalScore: number) => {
    setGameState('gameover');
    if (finalScore > highScore) {
      setHighScore(finalScore);
    }
  }, [highScore]);

  const handleScoreUpdate = useCallback((newScore: number, newLives: number) => {
    setScore(newScore);
    setLives(newLives);
  }, []);

  return (
    <div className="min-h-screen bg-black text-cyan-400 font-sans selection:bg-magenta-500 selection:text-black flex flex-col relative">
      <div className="scanlines"></div>
      <div className="crt-flicker"></div>

      {/* Header / HUD */}
      <header className="p-4 flex justify-between items-center bg-black border-b-2 border-cyan-400 z-10 relative shadow-[0_4px_0_#ff00ff]">
        <div className="flex items-center gap-3">
          <Terminal className="text-magenta-500 w-8 h-8 animate-pulse" />
          <h1 className="text-3xl font-bold tracking-widest text-cyan-400 uppercase">
            <GlitchText text="SYS.OP.DEFENSE" />
          </h1>
        </div>
        
        {gameState === 'playing' && (
          <div className="flex items-center gap-8 text-2xl">
            <div className="flex items-center gap-2">
              <span className="text-magenta-500 uppercase tracking-widest">CYCLES:</span>
              <span className="font-mono text-cyan-400">{score.toString().padStart(6, '0')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-magenta-500 uppercase tracking-widest">INTEGRITY:</span>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.max(0, lives) }).map((_, i) => (
                  <div key={i} className="w-4 h-6 bg-cyan-400 shadow-[2px_2px_0_#ff00ff]"></div>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative flex items-center justify-center overflow-hidden bg-black">
        {gameState === 'start' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm">
            <div className="max-w-xl w-full p-8 bg-black border-glitch text-center flex flex-col items-center gap-8 transform transition-all">
              <div className="w-24 h-24 border-2 border-magenta-500 flex items-center justify-center mb-2 shadow-[4px_4px_0_#0ff]">
                <Cpu className="w-12 h-12 text-cyan-400 animate-pulse" />
              </div>
              
              <div>
                <h2 className="text-6xl font-black uppercase tracking-tight text-cyan-400 mb-4">
                  <GlitchText text="SYS.OP.DEFENSE" />
                </h2>
                <p className="text-magenta-500 text-2xl tracking-widest animate-pulse">&gt; AWAITING_INPUT... HOSTILES_DETECTED.</p>
              </div>

              <div className="w-full space-y-4 text-left bg-black p-6 border-2 border-cyan-400 shadow-[4px_4px_0_#ff00ff]">
                <h3 className="text-2xl font-bold uppercase tracking-wider text-magenta-500 mb-4 border-b-2 border-magenta-500 pb-2">INPUT_PARAMETERS</h3>
                <div className="flex justify-between items-center text-xl">
                  <span className="text-cyan-400">VECTOR_CONTROL</span>
                  <span className="font-mono text-black bg-cyan-400 px-3 py-1 shadow-[2px_2px_0_#ff00ff]">WASD / ARROWS</span>
                </div>
                <div className="flex justify-between items-center text-xl">
                  <span className="text-cyan-400">ENGAGE_TARGET</span>
                  <span className="font-mono text-black bg-cyan-400 px-3 py-1 shadow-[2px_2px_0_#ff00ff]">SPACEBAR</span>
                </div>
              </div>

              <button 
                onClick={startGame}
                className="w-full py-5 px-6 btn-glitch text-3xl font-bold uppercase tracking-widest flex items-center justify-center gap-3 group mt-4"
              >
                <Play className="w-8 h-8 fill-current" />
                EXECUTE_OVERRIDE
              </button>
            </div>
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/95 backdrop-blur-md">
            <div className="max-w-xl w-full p-8 bg-black border-glitch-magenta text-center flex flex-col items-center gap-8">
              <AlertTriangle className="w-20 h-20 text-magenta-500 animate-bounce" />
              <div>
                <h2 className="text-6xl font-black uppercase tracking-tighter text-magenta-500 mb-4">
                  <GlitchText text="FATAL_EXCEPTION" />
                </h2>
                <p className="text-cyan-400 text-3xl tracking-widest">&gt; ENTITY_TERMINATED.</p>
              </div>

              <div className="w-full grid grid-cols-2 gap-6">
                <div className="bg-black p-6 border-2 border-cyan-400 shadow-[4px_4px_0_#ff00ff] flex flex-col items-center justify-center gap-2">
                  <span className="text-xl font-bold uppercase tracking-widest text-magenta-500">CYCLES_SURVIVED</span>
                  <span className="font-mono text-5xl text-cyan-400">{score}</span>
                </div>
                <div className="bg-black p-6 border-2 border-magenta-500 shadow-[4px_4px_0_#0ff] flex flex-col items-center justify-center gap-2">
                  <span className="text-xl font-bold uppercase tracking-widest text-cyan-400 flex items-center gap-2">
                    MAX_CYCLES
                  </span>
                  <span className="font-mono text-5xl text-magenta-500">{highScore}</span>
                </div>
              </div>

              <button 
                onClick={startGame}
                className="w-full py-5 px-6 btn-glitch text-3xl font-bold uppercase tracking-widest flex items-center justify-center gap-3 group mt-4"
              >
                <RotateCcw className="w-8 h-8 group-hover:-rotate-180 transition-transform duration-500" />
                REBOOT_SYSTEM
              </button>
            </div>
          </div>
        )}

        {(gameState === 'playing' || gameState === 'gameover') && (
          <Game onGameOver={handleGameOver} onScoreUpdate={handleScoreUpdate} />
        )}
      </main>
    </div>
  );
}
