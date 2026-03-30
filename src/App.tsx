import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, RefreshCw, Music, Terminal } from 'lucide-react';

// Dummy AI-generated music tracks (using reliable public domain/free examples)
const TRACKS = [
  { id: 1, title: "DATA_STREAM_01.WAV", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: 2, title: "NEURAL_LINK_02.WAV", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: 3, title: "SECTOR_GRID_03.WAV", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
];

// Game Constants
const GRID_SIZE = 20;
const CANVAS_SIZE = 400;
const CELL_SIZE = CANVAS_SIZE / GRID_SIZE;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const GAME_SPEED = 100;

type Point = { x: number; y: number };

export default function App() {
  // --- Music Player State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- UI State ---
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isGamePaused, setIsGamePaused] = useState(false);
  const [shakeClass, setShakeClass] = useState('');
  
  // --- Game State Refs (for rAF loop) ---
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snakeRef = useRef<Point[]>(INITIAL_SNAKE);
  const directionRef = useRef<Point>(INITIAL_DIRECTION);
  const foodRef = useRef<Point>({ x: 5, y: 5 });
  const gameOverRef = useRef(false);
  const isPausedRef = useRef(false);
  
  const requestRef = useRef<number>();
  const lastUpdateTimeRef = useRef<number>(0);

  // --- Music Player Logic ---
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio play failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  // --- Game Logic ---
  const generateFood = useCallback((currentSnake: Point[]): Point => {
    let newFood: Point;
    let isOccupied = true;
    while (isOccupied) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      isOccupied = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    }
    return newFood!;
  }, []);

  const triggerShake = (heavy = false) => {
    setShakeClass(heavy ? 'shake-large' : 'shake-small');
    setTimeout(() => setShakeClass(''), heavy ? 300 : 150);
  };

  const resetGame = () => {
    snakeRef.current = INITIAL_SNAKE;
    directionRef.current = INITIAL_DIRECTION;
    foodRef.current = generateFood(INITIAL_SNAKE);
    gameOverRef.current = false;
    isPausedRef.current = false;
    
    setGameOver(false);
    setScore(0);
    setIsGamePaused(false);
    triggerShake(true);
  };

  const togglePause = () => {
    isPausedRef.current = !isPausedRef.current;
    setIsGamePaused(isPausedRef.current);
  };

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ') {
        if (gameOverRef.current) resetGame();
        else togglePause();
        return;
      }

      if (gameOverRef.current || isPausedRef.current) return;

      const currentDir = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (currentDir.y !== 1) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (currentDir.y !== -1) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (currentDir.x !== 1) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (currentDir.x !== -1) directionRef.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Canvas Drawing
  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Draw Grid
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= CANVAS_SIZE; i += CELL_SIZE) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, CANVAS_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(CANVAS_SIZE, i);
      ctx.stroke();
    }

    // Draw Food (Magenta)
    const food = foodRef.current;
    ctx.fillStyle = '#ff00ff';
    ctx.fillRect(food.x * CELL_SIZE + 1, food.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);

    // Draw Snake (Cyan)
    const snake = snakeRef.current;
    snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#ffffff' : '#00ffff';
      // Glitch effect on snake randomly
      const offsetX = Math.random() > 0.95 ? (Math.random() - 0.5) * 4 : 0;
      ctx.fillRect(
        segment.x * CELL_SIZE + 1 + offsetX, 
        segment.y * CELL_SIZE + 1, 
        CELL_SIZE - 2, 
        CELL_SIZE - 2
      );
    });
  }, []);

  // Game Loop (rAF)
  const gameLoop = useCallback((time: number) => {
    if (gameOverRef.current || isPausedRef.current) {
      drawCanvas();
      requestRef.current = requestAnimationFrame(gameLoop);
      return;
    }

    if (time - lastUpdateTimeRef.current > GAME_SPEED) {
      const prevSnake = snakeRef.current;
      const head = prevSnake[0];
      const currentDir = directionRef.current;
      const newHead = {
        x: head.x + currentDir.x,
        y: head.y + currentDir.y,
      };

      // Check wall collision
      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        gameOverRef.current = true;
        setGameOver(true);
        triggerShake(true);
      } 
      // Check self collision
      else if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        gameOverRef.current = true;
        setGameOver(true);
        triggerShake(true);
      } 
      else {
        const newSnake = [newHead, ...prevSnake];
        
        // Check food collision
        if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
          setScore(s => {
            const newScore = s + 10;
            setHighScore(hs => Math.max(hs, newScore));
            return newScore;
          });
          foodRef.current = generateFood(newSnake);
          triggerShake(false);
        } else {
          newSnake.pop();
        }
        snakeRef.current = newSnake;
      }
      
      lastUpdateTimeRef.current = time;
    }

    drawCanvas();
    requestRef.current = requestAnimationFrame(gameLoop);
  }, [drawCanvas, generateFood]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [gameLoop]);

  return (
    <div className="min-h-screen bg-[#050505] text-[#00ffff] font-mono flex flex-col items-center justify-center p-4 selection:bg-[#ff00ff]/30 overflow-hidden">
      <div className="crt-overlay"></div>
      
      <audio
        ref={audioRef}
        src={TRACKS[currentTrackIndex].url}
        onEnded={nextTrack}
        preload="auto"
      />

      {/* Header */}
      <div className={`mb-8 text-center z-10 screen-tear ${shakeClass}`}>
        <h1 className="text-5xl md:text-7xl font-digital tracking-widest text-[#00ffff] uppercase mb-2 glitch-text" data-text="TERMINAL // SNAKE.EXE">
          TERMINAL // SNAKE.EXE
        </h1>
        <p className="text-[#ff00ff] text-sm tracking-[0.3em] uppercase">
          OVERRIDE PROTOCOL ACTIVE. AWAITING INPUT.
        </p>
      </div>

      {/* Main Content Area */}
      <div className={`flex flex-col lg:flex-row gap-8 items-center lg:items-start w-full max-w-5xl justify-center z-10 ${shakeClass}`}>
        
        {/* Game Container */}
        <div className="relative w-full max-w-[400px]">
          <div className="bg-[#000] border-brutal-cyan p-4 flex flex-col items-center">
            
            {/* Score Board */}
            <div className="w-full flex justify-between items-center mb-4 px-2 border-b-2 border-[#00ffff] pb-2">
              <div className="flex flex-col">
                <span className="text-xs text-[#00ffff] uppercase tracking-widest">YIELD</span>
                <span className="text-4xl font-digital text-[#ff00ff] glitch-text" data-text={score.toString().padStart(4, '0')}>
                  {score.toString().padStart(4, '0')}
                </span>
              </div>
              <div className="flex flex-col text-right">
                <span className="text-xs text-[#00ffff] uppercase tracking-widest">PEAK_YIELD</span>
                <span className="text-4xl font-digital text-[#00ffff] glitch-text" data-text={highScore.toString().padStart(4, '0')}>
                  {highScore.toString().padStart(4, '0')}
                </span>
              </div>
            </div>

            {/* Canvas Wrapper */}
            <div className="relative w-full aspect-square bg-[#050505] border-2 border-[#ff00ff]">
              <canvas
                ref={canvasRef}
                width={CANVAS_SIZE}
                height={CANVAS_SIZE}
                className="block w-full h-full"
              />

              {/* Overlays */}
              {gameOver && (
                <div className="absolute inset-0 bg-[#000]/80 flex flex-col items-center justify-center z-10 border-2 border-[#ff00ff]">
                  <h2 className="text-4xl font-digital text-[#ff00ff] mb-2 uppercase tracking-widest glitch-text" data-text="CRITICAL ERROR">CRITICAL ERROR</h2>
                  <p className="text-[#00ffff] mb-6 font-mono text-sm tracking-widest">ENTITY DESTROYED</p>
                  <button
                    onClick={resetGame}
                    className="brutal-btn px-6 py-3 flex items-center gap-2 font-bold tracking-widest"
                  >
                    <Terminal size={18} />
                    EXECUTE REBOOT
                  </button>
                </div>
              )}

              {isGamePaused && !gameOver && (
                <div className="absolute inset-0 bg-[#000]/80 flex flex-col items-center justify-center z-10">
                  <h2 className="text-4xl font-digital text-[#00ffff] uppercase tracking-widest glitch-text" data-text="SYSTEM PAUSED">SYSTEM PAUSED</h2>
                  <p className="text-[#ff00ff] mt-2 text-sm tracking-widest">AWAITING [SPACE]</p>
                </div>
              )}
            </div>

            <div className="mt-4 text-xs text-[#00ffff] font-mono text-center tracking-widest opacity-70">
              INPUT: [W][A][S][D] // HALT: [SPACE]
            </div>
          </div>
        </div>

        {/* Music Player Container */}
        <div className="w-full max-w-[350px]">
          <div className="bg-[#000] border-brutal-magenta p-6 flex flex-col h-full">
            
            <div className="flex items-center gap-3 mb-6 border-b-2 border-[#ff00ff] pb-2">
              <Terminal size={20} className="text-[#00ffff]" />
              <h3 className="text-lg font-bold uppercase tracking-widest text-[#00ffff]">AUDIO_STREAM</h3>
            </div>

            {/* Track Info */}
            <div className="mb-8 text-center">
              <div className="relative inline-block mb-4">
                <div className={`w-24 h-24 mx-auto bg-[#000] border-2 ${isPlaying ? 'border-[#00ffff]' : 'border-[#ff00ff]'} flex items-center justify-center relative overflow-hidden transition-colors`}>
                  {/* Fake visualizer rings */}
                  <div className={`absolute inset-2 border border-[#ff00ff] ${isPlaying ? 'animate-[spin_2s_linear_infinite]' : ''}`}></div>
                  <div className={`absolute inset-4 border border-[#00ffff] ${isPlaying ? 'animate-[spin_3s_linear_infinite_reverse]' : ''}`}></div>
                  <Music size={32} className={`${isPlaying ? 'text-[#00ffff]' : 'text-[#ff00ff]'} transition-colors`} />
                </div>
              </div>
              <h4 className="text-2xl font-digital text-[#00ffff] truncate px-2 uppercase tracking-widest glitch-text" data-text={TRACKS[currentTrackIndex].title}>
                {TRACKS[currentTrackIndex].title}
              </h4>
              <p className="text-xs text-[#ff00ff] mt-2 font-mono tracking-widest">INDEX: 0{currentTrackIndex + 1} // 0{TRACKS.length}</p>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-6 mb-8">
              <button 
                onClick={prevTrack}
                className="text-[#ff00ff] hover:text-[#00ffff] transition-colors"
                aria-label="Previous track"
              >
                <SkipBack size={24} />
              </button>
              
              <button 
                onClick={togglePlay}
                className="brutal-btn w-14 h-14 flex items-center justify-center"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? <Pause size={24} className="fill-current" /> : <Play size={24} className="fill-current ml-1" />}
              </button>
              
              <button 
                onClick={nextTrack}
                className="text-[#ff00ff] hover:text-[#00ffff] transition-colors"
                aria-label="Next track"
              >
                <SkipForward size={24} />
              </button>
            </div>

            {/* Volume & Track List */}
            <div className="mt-auto pt-4 border-t-2 border-[#ff00ff] flex items-center justify-between">
              <button 
                onClick={() => setIsMuted(!isMuted)}
                className="text-[#00ffff] hover:text-[#ff00ff] transition-colors"
                aria-label={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              
              <div className="flex gap-2">
                {TRACKS.map((_, idx) => (
                  <div 
                    key={idx} 
                    className={`h-2 transition-all duration-100 ${idx === currentTrackIndex ? 'w-6 bg-[#00ffff]' : 'w-2 bg-[#ff00ff]'}`}
                  />
                ))}
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

