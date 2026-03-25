'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { GameDefinition } from '@/lib/game-data';
import { readHighScores, updateHighScore } from '@/lib/storage';

function buildSequence(seed: string) {
  return Array.from({ length: 6 }, (_, index) => `${seed[index % seed.length]?.toUpperCase() ?? 'X'}${index + 1}`);
}

export function GameShell({ game }: { game: GameDefinition }) {
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const sequence = useMemo(() => buildSequence(game.name.replace(/\s/g, '')), [game.name]);

  useEffect(() => {
    const scores = readHighScores();
    setHighScore(scores[game.slug] ?? 0);
  }, [game.slug]);

  const bankScore = (nextScore: number) => {
    const updated = updateHighScore(game.slug, nextScore);
    setHighScore(updated[game.slug] ?? nextScore);
  };

  const handleBoost = () => {
    const bonus = 40 + combo * 12;
    const nextScore = score + bonus;
    const nextCombo = combo >= 5 ? 1 : combo + 1;
    setScore(nextScore);
    setCombo(nextCombo);
    bankScore(nextScore);
  };

  const handleReset = () => {
    setScore(0);
    setCombo(1);
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#06070d] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.14),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(249,115,22,0.16),_transparent_28%),radial-gradient(circle_at_left,_rgba(168,85,247,0.16),_transparent_35%)]" />
      <div className="relative mx-auto flex min-h-[calc(100vh-3rem)] max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-white/55">BrainRefresh Session</p>
            <h1 className="mt-2 text-3xl font-semibold">{game.name}</h1>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">Score <span className="ml-2 font-semibold text-cyan-300">{score}</span></div>
            <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">Best <span className="ml-2 font-semibold" style={{ color: game.accent }}>{highScore}</span></div>
            <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">Combo <span className="ml-2 font-semibold text-orange-300">x{combo}</span></div>
          </div>
        </header>

        <section className="grid flex-1 gap-6 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5 backdrop-blur-xl">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-white/55">Live Drill</p>
                <h2 className="mt-2 text-2xl font-semibold">Tap in rhythm to bank score</h2>
              </div>
              <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs tracking-[0.24em] text-white/70">{game.category}</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {sequence.map((tile, index) => (
                <motion.button
                  key={tile}
                  type="button"
                  onClick={handleBoost}
                  onTouchStart={() => undefined}
                  onTouchEnd={() => undefined}
                  whileTap={{ scale: 0.96 }}
                  animate={{ y: [0, index % 2 === 0 ? -6 : 6, 0] }}
                  transition={{ duration: 2 + index * 0.1, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
                  className="flex min-h-28 min-w-11 items-center justify-center rounded-[1.5rem] border border-white/10 bg-black/25 px-4 py-5 text-2xl font-semibold tracking-[0.24em] shadow-[inset_0_0_30px_rgba(255,255,255,0.03)] active:brightness-125"
                  style={{ boxShadow: `inset 0 0 30px rgba(255,255,255,0.03), 0 0 0 1px ${game.color}22` }}
                >
                  {tile}
                </motion.button>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleBoost}
                onTouchStart={() => undefined}
                onTouchEnd={() => undefined}
                className="min-h-11 min-w-11 rounded-2xl px-5 py-3 font-semibold text-slate-950 transition active:scale-95"
                style={{ backgroundColor: game.accent }}
              >
                Bank Focus Burst
              </button>
              <button
                type="button"
                onClick={handleReset}
                onTouchStart={() => undefined}
                onTouchEnd={() => undefined}
                className="min-h-11 min-w-11 rounded-2xl border border-white/10 bg-white/5 px-5 py-3 font-semibold text-white/80 transition active:scale-95"
              >
                Reset Run
              </button>
            </div>
          </div>

          <aside className="space-y-6 rounded-[2rem] border border-white/10 bg-white/5 p-5 backdrop-blur-xl">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-white/55">Mission Brief</p>
              <p className="mt-3 text-base leading-7 text-white/72">{game.blurb} Each tap adds points and preserves your best run in local storage, so this route doubles as a working game placeholder and score sandbox.</p>
            </div>

            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-white/55">Flow Pattern</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {sequence.map((step) => (
                  <span key={step} className="rounded-full border border-white/10 bg-black/20 px-3 py-2 text-sm text-white/74">
                    {step}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-[1.5rem] border border-white/10 bg-black/20 p-4">
              <p className="text-sm uppercase tracking-[0.28em] text-white/55">Tips</p>
              <ul className="mt-3 space-y-3 text-sm leading-6 text-white/70">
                <li>Tap the floating tiles or the main action button - both count.</li>
                <li>Runs auto-save if the new score beats your previous best.</li>
                <li>Everything is touch-friendly, so it feels good on phones too.</li>
              </ul>
            </div>

            <Link href="/" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 font-semibold text-white transition active:scale-95">
              Back to Hub
            </Link>
          </aside>
        </section>
      </div>
    </main>
  );
}
