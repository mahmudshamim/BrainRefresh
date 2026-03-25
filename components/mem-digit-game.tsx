'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { readHighScores, updateHighScore } from '@/lib/storage';

type Phase = 'idle' | 'showing' | 'input' | 'level-up' | 'game-over';

function createDigits(length: number) {
  const digits = Array.from({ length }, (_, index) => {
    if (index === 0) {
      return Math.floor(Math.random() * 9) + 1;
    }
    return Math.floor(Math.random() * 10);
  });

  return digits.join('');
}

export function MemDigitGame() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [level, setLevel] = useState(3);
  const [target, setTarget] = useState('');
  const [guess, setGuess] = useState('');
  const [best, setBest] = useState(0);
  const [finalLevel, setFinalLevel] = useState<number | null>(null);
  const [message, setMessage] = useState('Memorize the sequence, then type it back from memory.');
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const scores = readHighScores();
    setBest(scores['mem-digit'] ?? 0);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (phase === 'input') {
      inputRef.current?.focus();
    }
  }, [phase]);

  const displaySeconds = useMemo(() => level * 0.5, [level]);
  const averageHumanDelta = useMemo(() => {
    const compareLevel = finalLevel ?? level;
    return compareLevel - 7;
  }, [finalLevel, level]);

  const clearTimer = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const revealDigits = (nextLevel: number) => {
    clearTimer();
    const nextTarget = createDigits(nextLevel);
    setLevel(nextLevel);
    setTarget(nextTarget);
    setGuess('');
    setPhase('showing');
    setMessage(`Level ${nextLevel} live. Lock in ${nextLevel} digits.`);

    timeoutRef.current = setTimeout(() => {
      setPhase('input');
      setMessage('Now type the full number from memory.');
    }, nextLevel * 500);
  };

  const startGame = () => {
    setFinalLevel(null);
    setMessage('Memorize the sequence, then type it back from memory.');
    revealDigits(3);
  };

  const handleSubmit = () => {
    if (phase !== 'input') {
      return;
    }

    if (guess === target) {
      const clearedLevel = level;
      const nextLevel = level + 1;
      setPhase('level-up');
      setMessage(`Sharp. ${clearedLevel} digits down, ${nextLevel} next.`);

      const updatedScores = updateHighScore('mem-digit', clearedLevel);
      setBest(updatedScores['mem-digit'] ?? clearedLevel);

      timeoutRef.current = setTimeout(() => {
        revealDigits(nextLevel);
      }, 900);
      return;
    }

    setFinalLevel(level);
    setPhase('game-over');
    setMessage(`You entered ${guess || 'nothing'}. The correct number was ${target}.`);
  };

  const handleRestart = () => {
    clearTimer();
    setLevel(3);
    setTarget('');
    setGuess('');
    setFinalLevel(null);
    setPhase('idle');
    setMessage('Memorize the sequence, then type it back from memory.');
  };

  return (
    <main className="min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top,_rgba(250,204,21,0.12),_transparent_24%),linear-gradient(180deg,#06070a_0%,#0d1117_45%,#050608_100%)] px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 text-white sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] w-full max-w-4xl flex-col">
        <header className="rounded-[2rem] border border-white/10 bg-white/5 px-5 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.34em] text-amber-200/60">MemDigit</p>
              <h1 className="mt-3 text-[clamp(2.2rem,7vw,4.8rem)] font-semibold tracking-[-0.07em]">Level {level} — Remember {level} digits</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/64">{message}</p>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-black/25 px-4 py-3 text-right">
              <p className="text-xs uppercase tracking-[0.26em] text-white/42">Best</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.06em]">{best}</p>
              <p className="mt-1 text-xs text-white/42">digits</p>
            </div>
          </div>

          <div className="mt-5 overflow-hidden rounded-full border border-white/10 bg-white/5">
            <div className="h-3 w-full">
              {phase === 'showing' ? (
                <motion.div
                  key={target}
                  initial={{ width: '100%' }}
                  animate={{ width: '0%' }}
                  transition={{ duration: displaySeconds, ease: 'linear' }}
                  className="h-full rounded-full bg-[linear-gradient(90deg,#fde047,#f59e0b)]"
                />
              ) : (
                <div className="h-full w-full rounded-full bg-white/5" />
              )}
            </div>
          </div>
        </header>

        <section className="flex flex-1 flex-col justify-center py-6">
          <div className="rounded-[2rem] border border-white/10 bg-black/25 px-5 py-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-md sm:px-8 sm:py-10">
            <AnimatePresence mode="wait">
              {phase === 'showing' && (
                <motion.div
                  key={`show-${target}`}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.06, filter: 'blur(10px)' }}
                  className="flex min-h-[240px] items-center justify-center"
                >
                  <div className="text-center">
                    <p className="mb-5 text-sm uppercase tracking-[0.34em] text-white/40">Memorize</p>
                    <div className="font-black tracking-[0.18em] text-[clamp(48px,15vw,120px)] text-amber-100">{target}</div>
                  </div>
                </motion.div>
              )}

              {phase === 'input' && (
                <motion.div
                  key="input"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -18 }}
                  className="mx-auto flex min-h-[240px] w-full max-w-xl flex-col items-center justify-center"
                >
                  <p className="mb-4 text-sm uppercase tracking-[0.34em] text-white/42">Type The Digits</p>
                  <input
                    ref={inputRef}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    value={guess}
                    onChange={(event) => setGuess(event.target.value.replace(/\D/g, '').slice(0, level))}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        handleSubmit();
                      }
                    }}
                    className="h-16 w-full rounded-[1.35rem] border border-white/10 bg-white/6 px-5 text-center text-2xl font-semibold tracking-[0.28em] text-white outline-none ring-0 placeholder:text-white/24 focus:border-amber-300/45 focus:bg-white/8"
                    placeholder={'•'.repeat(level)}
                  />
                  <div className="mt-4 flex w-full flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleSubmit}
                      className="inline-flex min-h-14 min-w-28 items-center justify-center rounded-full bg-[linear-gradient(135deg,#fde047,#f59e0b)] px-6 text-base font-semibold text-slate-950 shadow-[0_10px_30px_rgba(245,158,11,0.28)]"
                    >
                      Submit
                    </button>
                    <button
                      type="button"
                      onClick={() => setGuess('')}
                      className="inline-flex min-h-14 min-w-28 items-center justify-center rounded-full border border-white/10 bg-white/7 px-6 text-base font-semibold text-white"
                    >
                      Clear
                    </button>
                  </div>
                </motion.div>
              )}

              {phase === 'level-up' && (
                <motion.div
                  key={`level-${level}`}
                  initial={{ opacity: 0, scale: 0.84 }}
                  animate={{ opacity: 1, scale: [0.94, 1.04, 1] }}
                  exit={{ opacity: 0 }}
                  className="flex min-h-[240px] flex-col items-center justify-center text-center"
                >
                  <p className="text-sm uppercase tracking-[0.34em] text-emerald-300/70">Level Up</p>
                  <div className="mt-4 text-[clamp(3rem,11vw,6rem)] font-black tracking-[-0.08em] text-emerald-200">+1 Digit</div>
                  <p className="mt-3 text-lg text-white/72">Next memory string: {level + 1} digits</p>
                </motion.div>
              )}

              {phase === 'game-over' && (
                <motion.div
                  key="game-over"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="mx-auto flex min-h-[240px] w-full max-w-2xl flex-col items-center justify-center text-center"
                >
                  <p className="text-sm uppercase tracking-[0.34em] text-rose-300/70">Game Over</p>
                  <div className="mt-4 text-[clamp(2.8rem,10vw,5rem)] font-black tracking-[-0.08em]">Reached {finalLevel} digits</div>
                  <p className="mt-3 max-w-xl text-base leading-7 text-white/70">
                    Average human memory span sits around 7 digits.{' '}
                    {averageHumanDelta >= 0 ? `You were ${averageHumanDelta} over that mark.` : `You were ${Math.abs(averageHumanDelta)} below it.`}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={startGame}
                      className="inline-flex min-h-14 min-w-36 items-center justify-center rounded-full bg-[linear-gradient(135deg,#fde047,#f59e0b)] px-6 text-base font-semibold text-slate-950 shadow-[0_10px_30px_rgba(245,158,11,0.28)]"
                    >
                      Play Again
                    </button>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="inline-flex min-h-14 min-w-36 items-center justify-center rounded-full border border-white/10 bg-white/7 px-6 text-base font-semibold text-white"
                    >
                      Reset Run
                    </button>
                  </div>
                </motion.div>
              )}

              {phase === 'idle' && (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mx-auto flex min-h-[240px] w-full max-w-2xl flex-col items-center justify-center text-center"
                >
                  <p className="text-sm uppercase tracking-[0.34em] text-white/42">Memory Warmup</p>
                  <div className="mt-4 text-[clamp(2.8rem,10vw,5rem)] font-black tracking-[-0.08em]">Start at 3 digits</div>
                  <p className="mt-3 max-w-xl text-base leading-7 text-white/70">
                    The number stays visible for {displaySeconds.toFixed(1)} seconds at this level. Every correct answer adds one more digit.
                  </p>
                  <button
                    type="button"
                    onClick={startGame}
                    className="mt-7 inline-flex min-h-14 min-w-40 items-center justify-center rounded-full bg-[linear-gradient(135deg,#fde047,#f59e0b)] px-6 text-base font-semibold text-slate-950 shadow-[0_10px_30px_rgba(245,158,11,0.28)]"
                  >
                    Start Challenge
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        <footer className="flex flex-wrap gap-3 pb-2">
          <Link
            href="/"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 bg-white/7 px-5 py-3 text-sm font-semibold text-white"
          >
            Back to Hub
          </Link>
        </footer>
      </div>
    </main>
  );
}
