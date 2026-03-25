'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { readHighScores, updateHighScore } from '@/lib/storage';

type Phase = 'idle' | 'waiting' | 'ready' | 'result' | 'summary' | 'too-soon';

const totalRounds = 5;
const worldAverage = 250;
const BEST_REACTION_KEY = 'brainrefresh-quick-tap-best-reaction';

function average(values: number[]) {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function ratingFor(value: number) {
  if (value < 150) return 'Superhuman';
  if (value < 250) return 'Fast';
  if (value < 400) return 'Average';
  return 'Slow';
}

function waitDelay() {
  return 1000 + Math.random() * 4000;
}

function bestScoreFromResults(values: number[], penalties: number) {
  if (values.length === 0) return 0;
  const avg = average(values);
  const best = Math.min(...values);
  return Math.max(0, 1000 - avg - penalties * 75 + Math.max(0, 280 - best));
}

export function QuickTapGame() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [round, setRound] = useState(1);
  const [results, setResults] = useState<number[]>([]);
  const [currentReaction, setCurrentReaction] = useState<number | null>(null);
  const [bestScore, setBestScore] = useState(0);
  const [bestReaction, setBestReaction] = useState<number | null>(null);
  const [message, setMessage] = useState('Tap anywhere to begin. Wait for green.');
  const [penalties, setPenalties] = useState(0);
  const startTimeRef = useRef<number | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTouchRef = useRef(0);

  useEffect(() => {
    const scores = readHighScores();
    setBestScore(scores['quick-tap'] ?? 0);

    try {
      const saved = window.localStorage.getItem(BEST_REACTION_KEY);
      setBestReaction(saved ? Number(saved) : null);
    } catch {
      setBestReaction(null);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const avg = useMemo(() => average(results), [results]);
  const bestRound = useMemo(() => (results.length ? Math.min(...results) : 0), [results]);
  const currentRunScore = useMemo(() => bestScoreFromResults(results, penalties), [results, penalties]);

  const beginWaiting = (nextRound: number) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setRound(nextRound);
    setCurrentReaction(null);
    setPhase('waiting');
    setMessage("Wait for green... don't tap early.");
    timeoutRef.current = setTimeout(() => {
      startTimeRef.current = performance.now();
      setPhase('ready');
      setMessage('TAP!');
    }, waitDelay());
  };

  const handleTap = () => {
    if (phase === 'idle') {
      setResults([]);
      setPenalties(0);
      beginWaiting(1);
      return;
    }

    if (phase === 'waiting') {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setPenalties((prev) => prev + 1);
      setPhase('too-soon');
      setMessage('Too Soon! Tap to retry this round.');
      return;
    }

    if (phase === 'too-soon') {
      beginWaiting(round);
      return;
    }

    if (phase === 'ready') {
      const end = performance.now();
      const reaction = Math.max(1, Math.round(end - (startTimeRef.current ?? end)));
      const nextResults = [...results, reaction];
      setResults(nextResults);
      setCurrentReaction(reaction);
      setPhase('result');
      setMessage(`${reaction}ms - ${ratingFor(reaction)}`);

      if (nextResults.length >= totalRounds) {
        const score = bestScoreFromResults(nextResults, penalties);
        const updated = updateHighScore('quick-tap', score);
        setBestScore(updated['quick-tap'] ?? score);
        setPhase('summary');
        setMessage(`Average ${average(nextResults)}ms. ${ratingFor(average(nextResults))} reflexes.`);
      }
      return;
    }

    if (phase === 'result') {
      beginWaiting(results.length + 1);
      return;
    }

    if (phase === 'summary') {
      setResults([]);
      setPenalties(0);
      setCurrentReaction(null);
      beginWaiting(1);
    }
  };

  const resetSession = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setResults([]);
    setPenalties(0);
    setCurrentReaction(null);
    setRound(1);
    setPhase('idle');
    setMessage('Tap anywhere to begin. Wait for green.');
  };

  useEffect(() => {
    if (!results.length) return;

    const fastest = Math.min(...results);
    if (bestReaction !== null && fastest >= bestReaction) return;

    setBestReaction(fastest);
    try {
      window.localStorage.setItem(BEST_REACTION_KEY, String(fastest));
    } catch {}
  }, [bestReaction, results]);

  const handleTouchStart = () => {
    lastTouchRef.current = Date.now();
    handleTap();
  };

  const handleClick = () => {
    if (Date.now() - lastTouchRef.current < 450) {
      return;
    }
    handleTap();
  };

  const backgroundClass =
    phase === 'ready'
      ? 'bg-[radial-gradient(circle_at_top,_rgba(134,239,172,0.34),_transparent_24%),linear-gradient(180deg,#14532d_0%,#16a34a_45%,#052e16_100%)]'
      : phase === 'too-soon'
        ? 'bg-[radial-gradient(circle_at_top,_rgba(248,113,113,0.3),_transparent_24%),linear-gradient(180deg,#450a0a_0%,#991b1b_45%,#1f0909_100%)]'
        : 'bg-[radial-gradient(circle_at_top,_rgba(248,113,113,0.18),_transparent_22%),linear-gradient(180deg,#180d10_0%,#3b1218_45%,#09090b_100%)]';

  return (
    <main className={`relative min-h-screen overflow-hidden text-white ${backgroundClass}`}>
      <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:18px_18px]" />
      <div
        role="button"
        tabIndex={0}
        aria-label="Reaction test tap area"
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            handleTap();
          }
        }}
        className="relative flex min-h-screen w-full flex-col px-4 py-5 text-left [touch-action:manipulation] sm:px-6 lg:px-8"
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.34em] text-white/48">QuickTap</p>
            <h1 className="mt-2 text-[clamp(2.4rem,8vw,5rem)] font-semibold tracking-[-0.06em]">Reaction Test</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/68">Wait for green, then tap instantly. Early taps cost you rhythm and score.</p>
          </div>
          <div className="rounded-[1.6rem] border border-white/10 bg-black/20 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <p className="text-xs uppercase tracking-[0.28em] text-white/44">Personal Best</p>
            <p className="mt-2 text-2xl font-semibold tracking-[-0.04em]">{bestReaction ? `${bestReaction}ms` : '--'}</p>
            <p className="mt-1 text-xs text-white/44">Best score {bestScore}</p>
          </div>
        </header>

        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
          <div className="rounded-full border border-white/10 bg-white/8 px-4 py-2">Round {Math.min(round, totalRounds)} / {totalRounds}</div>
          <div className="rounded-full border border-white/10 bg-white/8 px-4 py-2">World Avg {worldAverage}ms</div>
          <div className="rounded-full border border-white/10 bg-white/8 px-4 py-2">Penalties {penalties}</div>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${phase}-${round}-${results.length}`}
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -12 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-4xl"
            >
              {phase === 'ready' ? (
                <motion.div
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ duration: 0.8, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
                  className="text-[clamp(4rem,16vw,9rem)] font-black tracking-[-0.08em] text-emerald-100"
                >
                  TAP!
                </motion.div>
              ) : currentReaction && phase !== 'summary' ? (
                <motion.div
                  initial={{ scale: 0.96, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={phase === 'too-soon' ? 'text-rose-100' : ''}
                >
                  <div className="text-[clamp(3.6rem,14vw,8rem)] font-black tracking-[-0.08em]">{currentReaction}ms</div>
                  <p className="mt-3 text-[clamp(1.2rem,3.6vw,2rem)] font-semibold text-white/82">{ratingFor(currentReaction)}</p>
                </motion.div>
              ) : phase === 'summary' ? (
                <div>
                  <div className="text-[clamp(3rem,10vw,6rem)] font-black tracking-[-0.08em]">{avg}ms</div>
                  <p className="mt-3 text-[clamp(1.2rem,3.6vw,2rem)] font-semibold text-white/82">Average - {ratingFor(avg)}</p>
                  <p className="mt-2 text-lg text-white/70">Best round {bestRound}ms</p>
                  <p className="mt-2 text-sm uppercase tracking-[0.24em] text-white/42">
                    {avg <= worldAverage ? `${worldAverage - avg}ms faster than world average` : `${avg - worldAverage}ms slower than world average`}
                  </p>
                </div>
              ) : (
                <motion.div
                  animate={phase === 'too-soon' ? { x: [0, -14, 14, -10, 10, 0] } : undefined}
                  transition={{ duration: 0.34 }}
                >
                  <div className="text-[clamp(2.6rem,10vw,5rem)] font-black tracking-[-0.08em]">
                    {phase === 'too-soon' ? 'Too Soon!' : phase === 'waiting' ? '...' : 'Tap To Start'}
                  </div>
                  <p className="mt-4 text-[clamp(1rem,3vw,1.4rem)] text-white/72">{message}</p>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mx-auto mt-6 w-full max-w-4xl rounded-[2rem] border border-white/10 bg-black/20 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div className="flex items-end gap-3">
            {Array.from({ length: totalRounds }, (_, index) => {
              const value = results[index];
              const height = value ? Math.max(24, 180 - value * 0.28) : 18;
              return (
                <div key={index} className="flex flex-1 flex-col items-center gap-2">
                  <div className="text-xs text-white/48">R{index + 1}</div>
                  <div className="flex h-44 w-full items-end justify-center rounded-[1.3rem] bg-white/5 px-2 pb-2">
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height, opacity: value ? 1 : 0.25 }}
                      className="w-full rounded-[1rem] bg-[linear-gradient(180deg,#36c9ef,#6c57c8)]"
                    />
                  </div>
                  <div className="text-xs text-white/64">{value ? `${value}ms` : '--'}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              event.preventDefault();
              resetSession();
            }}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 bg-white/8 px-5 py-3 text-sm font-semibold text-white"
          >
            Reset Session
          </button>
          <Link href="/" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 bg-white/8 px-5 py-3 text-sm font-semibold text-white">
            Back to Hub
          </Link>
        </div>
      </div>
    </main>
  );
}
