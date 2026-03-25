'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { readHighScores, updateHighScore } from '@/lib/storage';

type Difficulty = 'Easy' | 'Medium' | 'Hard';

type Drop = {
  id: number;
  equation: string;
  answer: string;
  progress: number;
  speed: number;
  lane: number;
  difficulty: Difficulty;
};

type Prompt = {
  equation: string;
  answer: number;
  difficulty: Difficulty;
};

const lanes = [12, 33, 56, 78];
const numpadRows = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
  ['-', '0', '⌫'],
];

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function buildPrompt(correctAnswers: number): Prompt {
  if (correctAnswers >= 10) {
    const mode = randomInt(0, 2);
    if (mode === 0) {
      const a = randomInt(12, 35);
      const b = randomInt(3, 9);
      const c = randomInt(8, 22);
      return { equation: `${a}+${b}×${c}`, answer: a + b * c, difficulty: 'Hard' };
    }

    if (mode === 1) {
      const divisor = randomInt(3, 9);
      const quotient = randomInt(8, 18);
      const add = randomInt(11, 35);
      const value = divisor * quotient + add;
      return { equation: `(${value}-${add})/${divisor}`, answer: quotient, difficulty: 'Hard' };
    }

    const first = randomInt(70, 180);
    const second = randomInt(14, 49);
    const third = randomInt(2, 6);
    return { equation: `${first}-${second}×${third}`, answer: first - second * third, difficulty: 'Hard' };
  }

  if (correctAnswers >= 5) {
    if (Math.random() > 0.5) {
      const a = randomInt(3, 12);
      const b = randomInt(3, 12);
      return { equation: `${a}×${b}`, answer: a * b, difficulty: 'Medium' };
    }

    const divisor = randomInt(2, 10);
    const quotient = randomInt(2, 12);
    return { equation: `${divisor * quotient}/${divisor}`, answer: quotient, difficulty: 'Medium' };
  }

  if (Math.random() > 0.5) {
    const a = randomInt(4, 25);
    const b = randomInt(3, 18);
    return { equation: `${a}+${b}`, answer: a + b, difficulty: 'Easy' };
  }

  const a = randomInt(12, 35);
  const b = randomInt(2, 11);
  return { equation: `${a}-${b}`, answer: a - b, difficulty: 'Easy' };
}

function dropDuration(correctAnswers: number) {
  if (correctAnswers < 5) {
    return 6800;
  }

  return Math.max(3200, 5600 - Math.floor(correctAnswers / 5) * 320);
}

function spawnDelay(correctAnswers: number) {
  if (correctAnswers < 5) {
    return 2400;
  }

  return Math.max(1100, 1900 - Math.floor(correctAnswers / 5) * 110);
}

export function ThinkFastGame() {
  const [drops, setDrops] = useState<Drop[]>([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [input, setInput] = useState('');
  const [highScore, setHighScore] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [burst, setBurst] = useState<{ id: number; x: number; y: number } | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [status, setStatus] = useState('Catch the lowest drop and answer before it splashes.');
  const nextId = useRef(1);
  const lastTick = useRef<number | null>(null);
  const spawnTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hiddenInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const scores = readHighScores();
    setHighScore(scores['think-fast'] ?? 0);
  }, []);

  const targetDrop = useMemo(() => {
    return [...drops].sort((a, b) => b.progress - a.progress)[0] ?? null;
  }, [drops]);

  const stage = useMemo<Difficulty>(() => {
    if (correctAnswers >= 10) return 'Hard';
    if (correctAnswers >= 5) return 'Medium';
    return 'Easy';
  }, [correctAnswers]);

  useEffect(() => {
    if (gameOver) {
      return;
    }

    const loop = (time: number) => {
      if (lastTick.current == null) {
        lastTick.current = time;
      }

      const delta = time - lastTick.current;
      lastTick.current = time;

      setDrops((current) => {
        const updated = current
          .map((drop) => ({
            ...drop,
            progress: Math.min(1.05, drop.progress + delta / drop.speed),
          }))
          .filter((drop) => {
            if (drop.progress < 1) return true;
            setLives((prev) => {
              const next = prev - 1;
              if (next <= 0) {
                setGameOver(true);
                setStatus('Storm overflow. Tap restart to dive back in.');
              } else {
                setStatus('A drop slipped through. Stay sharp.');
              }
              return next;
            });
            return false;
          });

        return updated;
      });

      if (!gameOver) {
        requestAnimationFrame(loop);
      }
    };

    const frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [gameOver]);

  useEffect(() => {
    if (gameOver) {
      if (spawnTimeout.current) clearTimeout(spawnTimeout.current);
      return;
    }

    const scheduleSpawn = () => {
      const prompt = buildPrompt(correctAnswers);
      setDrops((current) => [
        ...current,
        {
          id: nextId.current++,
          equation: prompt.equation,
          answer: String(prompt.answer),
          progress: 0,
          speed: dropDuration(correctAnswers),
          lane: lanes[(nextId.current + correctAnswers) % lanes.length],
          difficulty: prompt.difficulty,
        },
      ]);
      spawnTimeout.current = setTimeout(scheduleSpawn, spawnDelay(correctAnswers));
    };

    spawnTimeout.current = setTimeout(scheduleSpawn, 600);
    return () => {
      if (spawnTimeout.current) clearTimeout(spawnTimeout.current);
    };
  }, [correctAnswers, gameOver]);

  useEffect(() => {
    if (!targetDrop || input.length === 0 || gameOver) {
      return;
    }

    if (input === targetDrop.answer) {
      const bonus = Math.round((1 - targetDrop.progress) * 140);
      const difficultyBonus = targetDrop.difficulty === 'Hard' ? 110 : targetDrop.difficulty === 'Medium' ? 70 : 40;
      const gained = Math.max(40, bonus + difficultyBonus);
      setScore((prev) => {
        const next = prev + gained;
        const updated = updateHighScore('think-fast', next);
        setHighScore(updated['think-fast'] ?? next);
        return next;
      });
      setCorrectAnswers((prev) => prev + 1);
      setStatus(`Clean hit. +${gained} points.`);
      setBurst({ id: targetDrop.id, x: targetDrop.lane, y: targetDrop.progress });
      setDrops((current) => current.filter((drop) => drop.id !== targetDrop.id));
      setInput('');
      window.setTimeout(() => setBurst(null), 450);
      return;
    }

    if (input.length >= targetDrop.answer.length && !targetDrop.answer.startsWith(input)) {
      setShakeKey((prev) => prev + 1);
      setStatus('Missed the math. Try again fast.');
      setInput('');
    }
  }, [gameOver, input, targetDrop]);

  useEffect(() => {
    hiddenInputRef.current?.focus();
  }, [input]);

  const handlePress = (value: string) => {
    if (gameOver) {
      return;
    }

    hiddenInputRef.current?.focus();

    if (value === '⌫') {
      setInput((current) => current.slice(0, -1));
      return;
    }

    if (value === '-') {
      setInput((current) => (current.startsWith('-') ? current : `-${current}`));
      return;
    }

    setInput((current) => (current === '0' ? value : `${current}${value}`).slice(0, 6));
  };

  const handleRestart = () => {
    setDrops([]);
    setScore(0);
    setLives(3);
    setCorrectAnswers(0);
    setInput('');
    setBurst(null);
    setGameOver(false);
    setStatus('Fresh rain cycle. Solve fast and protect your lives.');
    lastTick.current = null;
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[linear-gradient(180deg,#101621_0%,#0f1a2a_26%,#102540_58%,#0a1421_100%)] text-slate-950">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.18),_transparent_22%),radial-gradient(circle_at_top_right,_rgba(96,165,250,0.12),_transparent_20%),linear-gradient(180deg,rgba(255,255,255,0.04),transparent_35%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[45vh] overflow-hidden">
        {[0, 1, 2, 3].map((cloud) => (
          <motion.div
            key={cloud}
            className="absolute rounded-full bg-cyan-100/10 blur-3xl"
            style={{
              width: 220 + cloud * 40,
              height: 90 + cloud * 20,
              top: 30 + cloud * 48,
              left: `${cloud * 24 - 10}%`,
            }}
            animate={{ x: [0, cloud % 2 === 0 ? 24 : -24, 0] }}
            transition={{ duration: 8 + cloud * 2, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
          />
        ))}
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+19rem)] pt-5 sm:px-6 lg:px-8 lg:pb-8">
        <header className="rounded-[2rem] border border-white/10 bg-white/6 p-4 shadow-[0_20px_50px_rgba(7,22,44,0.28)] backdrop-blur-xl">
          <div className="grid grid-cols-[1fr_auto] gap-3 md:grid-cols-[1fr_auto_auto] md:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.32em] text-cyan-100/56">ThinkFast</p>
              <h1 className="mt-2 text-[clamp(2rem,6vw,3.25rem)] font-semibold tracking-[-0.05em] text-white drop-shadow-[0_6px_20px_rgba(7,22,44,0.28)]">
                Catch the falling answers.
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-cyan-50/68">
                Solve the lowest water drop before it hits the floor. Every five correct answers the rain speeds up.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 md:justify-self-center">
              {Array.from({ length: 3 }, (_, index) => (
                <span key={index} className={`text-2xl ${index < lives ? 'opacity-100' : 'opacity-25'}`}>
                  ❤️
                </span>
              ))}
            </div>
            <div className="rounded-[1.6rem] border border-white/10 bg-[#0b2540]/78 px-4 py-3 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-100/70">Score</p>
              <p className="mt-1 text-2xl font-semibold tracking-[-0.04em]">{score}</p>
              <p className="text-xs text-cyan-100/70">Best {highScore}</p>
            </div>
          </div>
        </header>

        <section className="mt-5 grid flex-1 gap-5 lg:grid-cols-[1fr_18rem]">
          <div className="rounded-[2rem] border border-white/10 bg-[#0d2238]/52 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-50/70">Storm Level</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-white">{stage}</h2>
              </div>
              <div className="rounded-full border border-white/12 bg-white/8 px-4 py-2 text-sm font-semibold text-cyan-50">
                {correctAnswers} solved
              </div>
            </div>

            <motion.div
              key={shakeKey}
              animate={{ x: [0, -8, 8, -6, 6, 0] }}
              transition={{ duration: 0.35 }}
              className="relative min-h-[25rem] overflow-hidden rounded-[1.8rem] border border-white/12 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(8,21,38,0.18))]"
            >
              <div className="absolute inset-x-0 top-0 h-12 bg-[linear-gradient(180deg,rgba(255,255,255,0.14),transparent)]" />
              <div className="absolute inset-x-0 bottom-0 h-4 bg-[#0c2034]/70" />
              <div className="absolute inset-x-0 bottom-4 h-px bg-white/20" />

              <AnimatePresence>
                {drops.map((drop) => (
                  <motion.div
                    key={drop.id}
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1, top: `${drop.progress * 84}%` }}
                    exit={{ opacity: 0, scale: 1.3, y: -18 }}
                    transition={{ top: { ease: 'linear', duration: 0.08 }, opacity: { duration: 0.2 }, scale: { duration: 0.2 } }}
                    className="absolute -translate-x-1/2"
                    style={{ left: `${drop.lane}%` }}
                  >
                    <WaterDrop equation={drop.equation} accent={drop.difficulty} active={targetDrop?.id === drop.id} />
                  </motion.div>
                ))}
              </AnimatePresence>

              <AnimatePresence>
                {burst ? (
                  <motion.div
                    key={burst.id}
                    initial={{ opacity: 0.8, scale: 0.4 }}
                    animate={{ opacity: 0, scale: 1.8 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                    className="pointer-events-none absolute -translate-x-1/2 rounded-full border border-white/40 bg-cyan-200/20"
                    style={{ left: `${burst.x}%`, top: `${burst.y * 84}%`, width: 88, height: 88 }}
                  />
                ) : null}
              </AnimatePresence>

              <AnimatePresence>
                {gameOver ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 flex items-center justify-center bg-[rgba(4,10,18,0.68)] p-4 backdrop-blur-sm"
                  >
                    <motion.div
                      initial={{ opacity: 0, scale: 0.92, y: 14 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                      className="w-full max-w-md rounded-[2rem] border border-white/12 bg-[linear-gradient(180deg,rgba(16,28,45,0.98),rgba(12,22,36,0.98))] p-6 text-center text-white shadow-[0_30px_80px_rgba(0,0,0,0.38)]"
                    >
                      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-cyan-100/60">Session Ended</p>
                      <h3 className="mt-4 text-[clamp(2rem,5vw,2.8rem)] font-semibold tracking-[-0.05em]">Game Over</h3>
                      <p className="mt-3 text-base leading-7 text-cyan-50/74">
                        The drop stream got past you. Take a breath, reset the board, and go again.
                      </p>

                      <div className="mt-6 grid grid-cols-2 gap-3 text-left">
                        <div className="rounded-[1.4rem] border border-white/10 bg-white/6 px-4 py-4">
                          <p className="text-xs uppercase tracking-[0.26em] text-cyan-100/54">Score</p>
                          <p className="mt-2 text-2xl font-semibold">{score}</p>
                        </div>
                        <div className="rounded-[1.4rem] border border-white/10 bg-white/6 px-4 py-4">
                          <p className="text-xs uppercase tracking-[0.26em] text-cyan-100/54">Best</p>
                          <p className="mt-2 text-2xl font-semibold">{highScore}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleRestart}
                        onTouchStart={() => undefined}
                        onTouchEnd={() => undefined}
                        className="mt-6 inline-flex min-h-14 min-w-14 items-center justify-center rounded-full bg-[linear-gradient(180deg,#36c9ef,#6c57c8)] px-8 py-4 text-lg font-semibold text-white shadow-[0_0_18px_rgba(54,201,239,0.18)] transition active:scale-95"
                      >
                        Start New Run
                      </button>
                    </motion.div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </motion.div>
          </div>

          <aside className="space-y-4 rounded-[2rem] border border-white/10 bg-white/6 p-4 text-white shadow-[0_20px_50px_rgba(7,22,44,0.2)] backdrop-blur-xl">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-100/70">Target</p>
              <div className="mt-3 rounded-[1.6rem] border border-white/15 bg-[#0c2238]/55 px-4 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                <p className="text-sm text-cyan-100/70">Current drop</p>
                <p className="mt-2 text-4xl font-semibold tracking-[-0.05em]">{targetDrop?.equation ?? '--'}</p>
                <p className="mt-2 text-sm text-cyan-100/70">Focus the lowest droplet first.</p>
              </div>
            </div>

            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-100/70">Answer</p>
              <input
                ref={hiddenInputRef}
                value={input}
                readOnly
                inputMode="numeric"
                aria-label="Current answer"
                className="sr-only"
              />
              <motion.div
                key={`${shakeKey}-${input}`}
                animate={input.length > 0 ? { scale: [1, 1.02, 1] } : undefined}
                className="mt-3 rounded-[1.6rem] border border-white/15 bg-[#081b2d]/70 px-4 py-5 text-4xl font-semibold tracking-[0.18em] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
              >
                {input || '...'}
              </motion.div>
            </div>

            <div className="rounded-[1.6rem] border border-white/15 bg-[#0c2238]/55 p-4">
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-100/70">Status</p>
              <p className="mt-3 text-sm leading-6 text-cyan-50/88">{status}</p>
            </div>

            <div className="hidden rounded-[1.6rem] border border-white/15 bg-[#081b2d]/72 p-4 lg:block">
              <div className="mb-3 flex items-center justify-between gap-3 text-white">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-100/72">Wave Numpad</p>
                {gameOver ? (
                  <button
                    type="button"
                    onClick={handleRestart}
                    onTouchStart={() => undefined}
                    onTouchEnd={() => undefined}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 active:scale-95"
                  >
                    Restart
                  </button>
                ) : null}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {numpadRows.flat().map((key) => (
                  <button
                    key={`desktop-${key}`}
                    type="button"
                    onClick={() => handlePress(key)}
                    onTouchStart={() => undefined}
                    onTouchEnd={() => undefined}
                    className="flex min-h-14 min-w-14 items-center justify-center rounded-[1.2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.18),rgba(255,255,255,0.08))] text-xl font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition active:scale-95"
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>

            <Link href="/" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition active:scale-95">
              Back to Hub
            </Link>
          </aside>
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-[#081b2d]/90 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4 shadow-[0_-18px_40px_rgba(3,9,20,0.35)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto max-w-5xl">
          <div className="mb-3 flex items-center justify-between gap-3 text-white">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-100/72">Wave Numpad</p>
            {gameOver ? (
              <button
                type="button"
                onClick={handleRestart}
                onTouchStart={() => undefined}
                onTouchEnd={() => undefined}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 active:scale-95"
              >
                Restart
              </button>
            ) : null}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {numpadRows.flat().map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handlePress(key)}
                onTouchStart={() => undefined}
                onTouchEnd={() => undefined}
                className="flex min-h-14 min-w-14 items-center justify-center rounded-[1.4rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.18),rgba(255,255,255,0.08))] text-2xl font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition active:scale-95"
              >
                {key}
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

function WaterDrop({ equation, accent, active }: { equation: string; accent: Difficulty; active: boolean }) {
  const glow = accent === 'Hard' ? '#1d4ed8' : accent === 'Medium' ? '#0ea5e9' : '#67e8f9';
  const gradientId = useId();
  const isEasy = accent === 'Easy';
  const width = isEasy ? 134 : 122;
  const height = isEasy ? 162 : 148;

  return (
    <motion.div animate={active ? { scale: [1, 1.06, 1] } : undefined} transition={{ duration: 0.8, repeat: Number.POSITIVE_INFINITY }}>
      <svg width={width} height={height} viewBox="0 0 122 148" fill="none" aria-hidden="true">
        <path
          d="M61 6c18 24 45 47 45 79 0 27-20 49-45 49S16 112 16 85C16 53 43 30 61 6Z"
          fill={`url(#${gradientId})`}
          stroke={active ? '#ffffff' : '#d7f4ff'}
          strokeWidth="3"
        />
        <path d="M35 53c7-11 14-19 26-32" stroke="rgba(255,255,255,0.45)" strokeWidth="6" strokeLinecap="round" />
        <defs>
          <linearGradient id={gradientId} x1="61" y1="6" x2="61" y2="134" gradientUnits="userSpaceOnUse">
            <stop stopColor="#c8f4ff" />
            <stop offset="0.45" stopColor="#6ad4ff" />
            <stop offset="1" stopColor="#5e47c8" />
          </linearGradient>
        </defs>
      </svg>
      <div
        className={`pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center font-semibold tracking-[-0.04em] text-slate-950 ${isEasy ? 'text-[1.5rem]' : 'text-[1.35rem]'}`}
        style={{ textShadow: `0 0 18px ${glow}` }}
      >
        {equation}
      </div>
    </motion.div>
  );
}
