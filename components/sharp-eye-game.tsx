'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { readHighScores, updateHighScore } from '@/lib/storage';

type SymbolSet = {
  family: 'geometric' | 'arrows' | 'letters' | 'emoji' | 'dots';
  label: string;
  base: string;
  odd: string;
};

type RoundState = {
  columns: number;
  cells: string[];
  oddIndex: number;
  set: SymbolSet;
};

const TOTAL_ROUNDS = 10;

const SYMBOL_SETS: SymbolSet[] = [
  { family: 'geometric', label: 'Shape Scan', base: '●', odd: '◆' },
  { family: 'arrows', label: 'Arrow Drift', base: '→', odd: '↓' },
  { family: 'letters', label: 'Letter Hunt', base: 'E', odd: 'F' },
  { family: 'emoji', label: 'Face Read', base: '🙂', odd: '😎' },
  { family: 'dots', label: 'Dot Focus', base: '•', odd: '✦' },
  { family: 'geometric', label: 'Shape Scan', base: '■', odd: '▲' },
  { family: 'arrows', label: 'Arrow Drift', base: '↗', odd: '↘' },
  { family: 'letters', label: 'Letter Hunt', base: 'P', odd: 'R' },
];

function shuffleArray<T>(items: T[]) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}

function buildRound(round: number): RoundState {
  const columns = Math.min(4 + Math.floor((round - 1) / 2), 8);
  const total = columns * columns;
  const set = shuffleArray(SYMBOL_SETS)[0];
  const oddIndex = Math.floor(Math.random() * total);
  const cells = Array.from({ length: total }, (_, index) => (index === oddIndex ? set.odd : set.base));
  return { columns, cells, oddIndex, set };
}

function average(values: number[]) {
  if (!values.length) return 0;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

export function SharpEyeGame() {
  const [status, setStatus] = useState<'intro' | 'playing' | 'celebrate' | 'summary'>('intro');
  const [round, setRound] = useState(1);
  const [board, setBoard] = useState<RoundState | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [times, setTimes] = useState<number[]>([]);
  const [roundStart, setRoundStart] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [rippleIndex, setRippleIndex] = useState<number | null>(null);
  const [message, setMessage] = useState('Find the one different symbol as fast as you can.');

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextRoundRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTouchRef = useRef(0);

  useEffect(() => {
    const scores = readHighScores();
    setBest(scores['sharp-eye'] ?? 0);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (nextRoundRef.current) clearTimeout(nextRoundRef.current);
    };
  }, []);

  const avgTime = useMemo(() => average(times), [times]);
  const bestTime = useMemo(() => (times.length ? Math.min(...times) : 0), [times]);
  const firstTime = times[0] ?? 0;
  const lastTime = times[times.length - 1] ?? 0;
  const improvement = firstTime && lastTime ? firstTime - lastTime : 0;

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startRound = (nextRound: number) => {
    stopTimer();
    const nextBoard = buildRound(nextRound);
    setRound(nextRound);
    setBoard(nextBoard);
    setStatus('playing');
    setRippleIndex(null);
    setWrongFlash(false);
    setElapsedMs(0);
    setRoundStart(performance.now());
    setMessage(`Round ${nextRound}: ${nextBoard.set.label}`);

    timerRef.current = setInterval(() => {
      setElapsedMs(Math.round(performance.now() - (roundStart ?? performance.now())));
    }, 60);
  };

  useEffect(() => {
    if (status !== 'playing' || roundStart === null) return;

    stopTimer();
    timerRef.current = setInterval(() => {
      setElapsedMs(Math.round(performance.now() - roundStart));
    }, 60);

    return () => stopTimer();
  }, [roundStart, status]);

  const beginGame = () => {
    setScore(0);
    setTimes([]);
    setMessage('Tap the odd symbol only. Wrong taps flash red but the round continues.');
    startRound(1);
  };

  const finishGame = (finalScore: number, nextTimes: number[]) => {
    stopTimer();
    setStatus('summary');
    setMessage(`Average scan time ${average(nextTimes)}ms across ${TOTAL_ROUNDS} rounds.`);
    const updated = updateHighScore('sharp-eye', finalScore);
    setBest(updated['sharp-eye'] ?? finalScore);
  };

  const handleCellTap = (index: number) => {
    if (status !== 'playing' || !board || roundStart === null) return;

    if (index !== board.oddIndex) {
      setWrongFlash(true);
      setMessage('Not that one. Keep scanning.');
      window.setTimeout(() => setWrongFlash(false), 260);
      return;
    }

    const reaction = Math.max(120, Math.round(performance.now() - roundStart));
    const nextTimes = [...times, reaction];
    const points = Math.max(40, 900 - reaction + board.columns * 18);
    const nextScore = score + points;

    stopTimer();
    setTimes(nextTimes);
    setScore(nextScore);
    setRippleIndex(index);
    setStatus('celebrate');
    setMessage(`Locked in ${reaction}ms. +${points} points.`);

    if (round >= TOTAL_ROUNDS) {
      nextRoundRef.current = setTimeout(() => finishGame(nextScore, nextTimes), 900);
      return;
    }

    nextRoundRef.current = setTimeout(() => startRound(round + 1), 900);
  };

  const handleCellTouchStart = (index: number) => {
    lastTouchRef.current = Date.now();
    handleCellTap(index);
  };

  const handleCellClick = (index: number) => {
    if (Date.now() - lastTouchRef.current < 450) {
      return;
    }
    handleCellTap(index);
  };

  return (
    <main className="min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top,_rgba(251,191,36,0.16),_transparent_24%),linear-gradient(180deg,#120d07_0%,#1e160b_42%,#090704_100%)] px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 text-white sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-6xl flex-col gap-6">
        <header className="rounded-[2rem] border border-white/10 bg-white/5 p-5 backdrop-blur-xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.32em] text-amber-200/55">SharpEye</p>
              <h1 className="mt-2 text-[clamp(2.3rem,8vw,5rem)] font-semibold tracking-[-0.07em]">Spot the odd one fast</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/66">{message}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-[1.35rem] border border-white/10 bg-black/20 px-4 py-3 text-center">
                <p className="text-[11px] uppercase tracking-[0.24em] text-white/40">Score</p>
                <p className="mt-2 text-2xl font-semibold text-amber-200">{score}</p>
              </div>
              <div className="rounded-[1.35rem] border border-white/10 bg-black/20 px-4 py-3 text-center">
                <p className="text-[11px] uppercase tracking-[0.24em] text-white/40">Best</p>
                <p className="mt-2 text-2xl font-semibold text-orange-200">{best}</p>
              </div>
              <div className="rounded-[1.35rem] border border-white/10 bg-black/20 px-4 py-3 text-center">
                <p className="text-[11px] uppercase tracking-[0.24em] text-white/40">Round</p>
                <p className="mt-2 text-2xl font-semibold">{round}/{TOTAL_ROUNDS}</p>
              </div>
              <div className="rounded-[1.35rem] border border-white/10 bg-black/20 px-4 py-3 text-center">
                <p className="text-[11px] uppercase tracking-[0.24em] text-white/40">Timer</p>
                <p className="mt-2 text-2xl font-semibold text-amber-100">{(elapsedMs / 1000).toFixed(2)}s</p>
              </div>
            </div>
          </div>
        </header>

        <section className="grid flex-1 gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div
            className={`rounded-[2rem] border p-5 backdrop-blur-xl transition ${
              wrongFlash ? 'border-rose-400/30 bg-rose-500/10' : 'border-white/10 bg-white/5'
            }`}
          >
            {status === 'intro' ? (
              <div className="flex min-h-[30rem] flex-col items-center justify-center text-center">
                <p className="text-sm uppercase tracking-[0.34em] text-amber-200/60">Visual Attention</p>
                <h2 className="mt-4 text-[clamp(2.2rem,7vw,4.4rem)] font-semibold tracking-[-0.06em]">10 scan rounds</h2>
                <p className="mt-4 max-w-xl text-base leading-7 text-white/70">
                  Every board hides one symbol that does not match. Tap the odd one out as fast as possible. The grid grows as you level up.
                </p>
                <button
                  type="button"
                  onClick={beginGame}
                  className="mt-8 inline-flex min-h-14 min-w-40 items-center justify-center rounded-full bg-[linear-gradient(135deg,#fbbf24,#fb923c)] px-7 text-base font-semibold text-slate-950 shadow-[0_10px_30px_rgba(251,146,60,0.28)]"
                >
                  Start Scan
                </button>
              </div>
            ) : status === 'summary' ? (
              <div className="flex min-h-[30rem] flex-col justify-center">
                <div className="text-center">
                  <p className="text-sm uppercase tracking-[0.34em] text-amber-200/60">Run Complete</p>
                  <h2 className="mt-4 text-[clamp(2.2rem,7vw,4.2rem)] font-semibold tracking-[-0.06em]">{score} points</h2>
                  <p className="mt-3 text-base text-white/72">Average {avgTime}ms per find. Best round {bestTime}ms.</p>
                  <p className="mt-2 text-sm uppercase tracking-[0.24em] text-white/40">
                    {improvement > 0 ? `${improvement}ms faster by the last round` : 'Stayed steady across the run'}
                  </p>
                </div>

                <div className="mt-8 rounded-[1.6rem] border border-white/10 bg-black/20 p-4">
                  <p className="text-sm uppercase tracking-[0.28em] text-white/46">Speed Improvement</p>
                  <div className="mt-4 flex items-end gap-2">
                    {times.map((time, timeIndex) => {
                      const height = Math.max(24, 180 - time * 0.12);
                      return (
                        <div key={`${time}-${timeIndex}`} className="flex flex-1 flex-col items-center gap-2">
                          <div className="text-[10px] text-white/38">R{timeIndex + 1}</div>
                          <div className="flex h-44 w-full items-end justify-center rounded-[1rem] bg-white/5 px-1 pb-1">
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height, opacity: 1 }}
                              className="w-full rounded-[0.8rem] bg-[linear-gradient(180deg,#fbbf24,#fb923c)]"
                            />
                          </div>
                          <div className="text-[10px] text-white/58">{time}ms</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={beginGame}
                    className="inline-flex min-h-14 min-w-36 items-center justify-center rounded-full bg-[linear-gradient(135deg,#fbbf24,#fb923c)] px-6 text-base font-semibold text-slate-950"
                  >
                    Play Again
                  </button>
                  <Link
                    href="/"
                    className="inline-flex min-h-14 min-w-36 items-center justify-center rounded-full border border-white/10 bg-white/6 px-6 text-base font-semibold text-white"
                  >
                    Back to Hub
                  </Link>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div className="rounded-full border border-white/10 bg-black/20 px-4 py-2 text-sm text-white/80">
                    {board?.set.family.toUpperCase()} MODE
                  </div>
                  <div className="rounded-full border border-white/10 bg-black/20 px-4 py-2 text-sm text-white/62">
                    Grid {board?.columns} × {board?.columns}
                  </div>
                </div>

                <div
                  className="grid gap-2 sm:gap-3"
                  style={{
                    gridTemplateColumns: `repeat(${board?.columns ?? 4}, minmax(0, 1fr))`,
                  }}
                >
                  {board?.cells.map((symbol, symbolIndex) => (
                    <button
                      key={`${symbol}-${symbolIndex}-${round}`}
                      type="button"
                      onClick={() => handleCellClick(symbolIndex)}
                      onTouchStart={() => handleCellTouchStart(symbolIndex)}
                      className="relative flex min-h-11 min-w-11 items-center justify-center overflow-hidden rounded-[1rem] border border-white/10 bg-black/20 text-[clamp(1.1rem,4vw,2rem)] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition active:scale-[0.98]"
                      style={{ aspectRatio: '1 / 1' }}
                    >
                      <span>{symbol}</span>
                      <AnimatePresence>
                        {rippleIndex === symbolIndex && status === 'celebrate' ? (
                          <motion.span
                            initial={{ scale: 0.2, opacity: 0.75 }}
                            animate={{ scale: 2.4, opacity: 0 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 m-auto h-10 w-10 rounded-full bg-amber-300/40"
                          />
                        ) : null}
                      </AnimatePresence>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="rounded-[2rem] border border-white/10 bg-white/5 p-5 backdrop-blur-xl">
            <p className="text-sm uppercase tracking-[0.32em] text-amber-200/55">How It Works</p>
            <div className="mt-4 space-y-4 text-sm leading-7 text-white/72">
              <p>Each board is filled with matching symbols, but one tile is different.</p>
              <p>Tap the odd symbol only. Wrong taps flash red, but you can keep trying.</p>
              <p>The grid grows larger every couple of rounds, so later levels demand tighter focus.</p>
              <p>Faster finds score higher, and the end graph shows whether your scan speed improved.</p>
            </div>

            <div className="mt-6 rounded-[1.6rem] border border-white/10 bg-black/20 p-4">
              <p className="text-sm uppercase tracking-[0.28em] text-white/46">Symbol Sets</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {['Geometric Shapes', 'Arrows', 'Letters', 'Emoji Faces', 'Dots'].map((label) => (
                  <span key={label} className="rounded-full border border-white/10 bg-white/6 px-3 py-2 text-xs text-white/76">
                    {label}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <Link
                href="/"
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-full border border-white/10 bg-white/6 px-5 text-sm font-semibold text-white"
              >
                Back to Hub
              </Link>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
