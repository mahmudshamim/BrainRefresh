'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { readHighScores, updateHighScore } from '@/lib/storage';

type ColorKey = 'RED' | 'BLUE' | 'GREEN' | 'YELLOW' | 'ORANGE' | 'PURPLE' | 'BLACK' | 'PINK';

type Prompt = {
  word: ColorKey;
  ink: ColorKey;
  options: ColorKey[];
};

const colorMap: Record<ColorKey, { label: string; hex: string; ring: string }> = {
  RED: { label: 'Red', hex: '#ef4444', ring: 'rgba(239,68,68,0.28)' },
  BLUE: { label: 'Blue', hex: '#3b82f6', ring: 'rgba(59,130,246,0.28)' },
  GREEN: { label: 'Green', hex: '#22c55e', ring: 'rgba(34,197,94,0.28)' },
  YELLOW: { label: 'Yellow', hex: '#facc15', ring: 'rgba(250,204,21,0.28)' },
  ORANGE: { label: 'Orange', hex: '#f97316', ring: 'rgba(249,115,22,0.28)' },
  PURPLE: { label: 'Purple', hex: '#a855f7', ring: 'rgba(168,85,247,0.28)' },
  BLACK: { label: 'Black', hex: '#111827', ring: 'rgba(255,255,255,0.12)' },
  PINK: { label: 'Pink', hex: '#ec4899', ring: 'rgba(236,72,153,0.28)' },
};

const allColors = Object.keys(colorMap) as ColorKey[];
const totalDuration = 30000;

function shuffle<T>(items: T[]) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function buildPrompt(score: number): Prompt {
  const word = allColors[Math.floor(Math.random() * allColors.length)];
  const inkChoices = allColors.filter((color) => color !== word);
  const ink = inkChoices[Math.floor(Math.random() * inkChoices.length)];
  const optionCount = score >= 180 ? 4 : 4;
  const decoys = shuffle(allColors.filter((color) => color !== ink)).slice(0, optionCount - 1);
  const options = shuffle([ink, ...decoys]);
  return { word, ink, options };
}

function nextDelay(score: number) {
  if (score >= 220) return 380;
  if (score >= 120) return 520;
  return 700;
}

export function ColorBlindGame() {
  const [prompt, setPrompt] = useState<Prompt>(() => buildPrompt(0));
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(totalDuration);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [status, setStatus] = useState('Read the COLOR, not the WORD.');
  const timerRef = useRef<number | null>(null);
  const transitionRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const scores = readHighScores();
    setHighScore(scores['color-blind'] ?? 0);
  }, []);

  useEffect(() => {
    if (!started || finished) {
      return;
    }

    const startTime = performance.now();
    const initial = timeLeft;

    const tick = (now: number) => {
      const remaining = Math.max(0, initial - (now - startTime));
      setTimeLeft(remaining);
      if (remaining <= 0) {
        setFinished(true);
        setStatus('Time up. Lock in and start another round.');
        return;
      }
      timerRef.current = requestAnimationFrame(tick);
    };

    timerRef.current = requestAnimationFrame(tick);
    return () => {
      if (timerRef.current) cancelAnimationFrame(timerRef.current);
    };
  }, [finished, started, timeLeft]);

  useEffect(() => {
    if (!finished) {
      return;
    }

    const updated = updateHighScore('color-blind', score);
    setHighScore(updated['color-blind'] ?? score);
  }, [finished, score]);

  useEffect(() => {
    return () => {
      if (transitionRef.current) clearTimeout(transitionRef.current);
      if (timerRef.current) cancelAnimationFrame(timerRef.current);
    };
  }, []);

  const multiplier = useMemo(() => 1 + Math.floor(combo / 4) * 0.25, [combo]);
  const progress = Math.max(0, timeLeft / totalDuration);

  const queueNext = (nextScore: number) => {
    if (transitionRef.current) clearTimeout(transitionRef.current);
    transitionRef.current = setTimeout(() => {
      setPrompt(buildPrompt(nextScore));
      setFlash(null);
    }, nextDelay(nextScore));
  };

  const handleChoice = (choice: ColorKey) => {
    if (!started || finished) {
      return;
    }

    if (choice === prompt.ink) {
      const speedBonus = Math.max(0, Math.round(progress * 8));
      const gained = Math.round((10 + speedBonus) * multiplier);
      const nextScore = score + gained;
      setScore(nextScore);
      setCombo((prev) => prev + 1);
      setFlash('correct');
      setStatus('Correct. Follow the ink, ignore the word.');
      queueNext(nextScore);
      return;
    }

    const nextScore = Math.max(0, score - 5);
    setScore(nextScore);
    setCombo(0);
    setFlash('wrong');
    setShakeKey((prev) => prev + 1);
    setStatus('Wrong color. Read the ink, not the text.');
    queueNext(nextScore);
  };

  const restart = () => {
    if (transitionRef.current) clearTimeout(transitionRef.current);
    if (timerRef.current) cancelAnimationFrame(timerRef.current);
    setPrompt(buildPrompt(0));
    setScore(0);
    setCombo(0);
    setTimeLeft(totalDuration);
    setFinished(false);
    setStarted(true);
    setFlash(null);
    setStatus('Read the COLOR, not the WORD.');
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0f1016] px-4 pb-[calc(env(safe-area-inset-bottom)+7rem)] pt-5 text-white sm:px-6 lg:px-8 lg:pb-8">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(236,72,153,0.12),_transparent_20%),radial-gradient(circle_at_bottom,_rgba(59,130,246,0.12),_transparent_24%)]" />
      <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:18px_18px]" />

      <div className="relative w-full max-w-4xl">
        <div className="mb-4 h-3 overflow-hidden rounded-full border border-white/10 bg-white/6">
          <motion.div
            className="h-full rounded-full bg-[linear-gradient(90deg,#22c55e,#facc15,#ef4444)]"
            animate={{ width: `${progress * 100}%` }}
            transition={{ ease: 'linear', duration: 0.1 }}
          />
        </div>

        <div className="rounded-[2.25rem] border border-white/10 bg-[linear-gradient(180deg,rgba(21,22,31,0.96),rgba(15,16,23,0.98))] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.36)] backdrop-blur-xl sm:p-7">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.34em] text-white/48">ColorBlind</p>
              <h1 className="mt-2 text-[clamp(1.7rem,4vw,2.8rem)] font-semibold tracking-[-0.05em]">Read the COLOR, not the WORD.</h1>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Metric label="Score" value={String(score)} />
              <Metric label="Combo" value={`x${multiplier.toFixed(2).replace('.00', '')}`} />
              <Metric label="Best" value={String(highScore)} className="col-span-2 sm:col-span-1" />
            </div>
          </header>

          <motion.section
            key={shakeKey}
            animate={flash === 'wrong' ? { x: [0, -10, 10, -8, 8, 0] } : undefined}
            transition={{ duration: 0.35 }}
            className="relative mt-6 overflow-hidden rounded-[2rem] border border-white/10 bg-[#121420] px-4 py-8 sm:px-8 sm:py-12"
          >
            <motion.div
              animate={
                flash === 'correct'
                  ? { opacity: [0, 0.22, 0] }
                  : flash === 'wrong'
                    ? { opacity: [0, 0.2, 0] }
                    : { opacity: 0 }
              }
              transition={{ duration: 0.45 }}
              className={flash === 'wrong' ? 'absolute inset-0 bg-red-500/18' : 'absolute inset-0 bg-emerald-400/14'}
            />

            <p className="text-center text-sm uppercase tracking-[0.28em] text-white/45">Ink Challenge</p>
            <div className="mt-6 flex min-h-[12rem] items-center justify-center">
              <motion.div
                key={`${prompt.word}-${prompt.ink}-${score}`}
                initial={{ opacity: 0, scale: 0.92, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="text-center font-black tracking-[-0.06em]"
                style={{
                  color: colorMap[prompt.ink].hex,
                  fontSize: 'clamp(48px, 12vw, 96px)',
                  lineHeight: 0.95,
                }}
              >
                {prompt.word}
              </motion.div>
            </div>
            <p className="mt-4 text-center text-sm leading-6 text-white/60">{status}</p>
          </motion.section>

          <section className="mt-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {prompt.options.map((option) => {
                const tone = colorMap[option];
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => handleChoice(option)}
                    onTouchStart={() => undefined}
                    onTouchEnd={() => undefined}
                    className="flex min-h-[72px] min-w-[72px] items-center justify-center gap-3 rounded-[1.6rem] border border-white/10 bg-white/5 px-4 py-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition active:scale-95"
                    style={{ boxShadow: `inset 0 1px 0 rgba(255,255,255,0.05), 0 0 0 1px ${tone.ring}` }}
                  >
                    <span className="h-8 w-8 rounded-full" style={{ backgroundColor: tone.hex, boxShadow: `0 0 18px ${tone.ring}` }} />
                    <span className="text-sm font-semibold uppercase tracking-[0.12em] text-white/86">{tone.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={restart}
              onTouchStart={() => undefined}
              onTouchEnd={() => undefined}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-[linear-gradient(180deg,#36c9ef,#6c57c8)] px-5 py-3 text-sm font-semibold text-white shadow-[0_0_18px_rgba(54,201,239,0.18)] transition active:scale-95"
            >
              Restart
            </button>
            <Link href="/" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 bg-white/8 px-5 py-3 text-sm font-semibold text-white transition active:scale-95">
              Back to Hub
            </Link>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {!started || finished ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex items-center justify-center bg-[rgba(8,9,14,0.72)] p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(22,22,31,0.98),rgba(15,16,23,0.98))] p-6 text-center shadow-[0_30px_80px_rgba(0,0,0,0.42)]"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.34em] text-white/48">30 Second Challenge</p>
              <h2 className="mt-4 text-[clamp(2rem,6vw,3rem)] font-semibold tracking-[-0.06em]">
                {finished ? 'Round Complete' : 'ColorBlind'}
              </h2>
              <p className="mt-4 text-base leading-7 text-white/70">
                {finished
                  ? 'Time is up. Tap below to start a fresh run and beat your last score.'
                  : 'The word is a trap. Ignore what it says and tap the ink color you actually see.'}
              </p>
              <div className="mt-5 rounded-[1.5rem] border border-white/10 bg-white/6 px-4 py-4 text-left">
                <p className="text-xs uppercase tracking-[0.28em] text-white/48">Current Best</p>
                <p className="mt-2 text-2xl font-semibold">{highScore}</p>
                {finished ? <p className="mt-2 text-sm text-white/60">Last score: {score}</p> : null}
              </div>
              <button
                type="button"
                onClick={() => {
                  setStarted(true);
                  restart();
                }}
                onTouchStart={() => undefined}
                onTouchEnd={() => undefined}
                className="mt-6 inline-flex min-h-14 min-w-14 items-center justify-center rounded-full bg-[linear-gradient(180deg,#36c9ef,#6c57c8)] px-8 py-4 text-lg font-semibold text-white shadow-[0_0_18px_rgba(54,201,239,0.18)] transition active:scale-95"
              >
                {finished ? 'Play Again' : 'Start Challenge'}
              </button>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}

function Metric({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return (
    <div className={`rounded-[1.3rem] border border-white/10 bg-white/6 px-4 py-3 ${className}`}>
      <p className="text-xs uppercase tracking-[0.26em] text-white/44">{label}</p>
      <p className="mt-2 text-xl font-semibold tracking-[-0.04em]">{value}</p>
    </div>
  );
}
