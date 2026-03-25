'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AnimatedBackground } from '@/components/animated-background';
import { GameCard } from '@/components/game-card';
import { MobileNav } from '@/components/mobile-nav';
import { games } from '@/lib/game-data';
import { readHighScores, type HighScoreMap } from '@/lib/storage';

const filters = ['ALL GAMES', 'MEMORY', 'MATH', 'ATTENTION', 'LANGUAGE', 'VISION', 'SPEED'] as const;

export default function HomePage() {
  const [scores, setScores] = useState<HighScoreMap>({});
  const [activeFilter, setActiveFilter] = useState<(typeof filters)[number]>('ALL GAMES');

  useEffect(() => {
    const syncScores = () => setScores(readHighScores());
    syncScores();
    window.addEventListener('storage', syncScores);
    window.addEventListener('focus', syncScores);
    return () => {
      window.removeEventListener('storage', syncScores);
      window.removeEventListener('focus', syncScores);
    };
  }, []);

  const totalXp = useMemo(() => Object.values(scores).reduce((sum, score) => sum + score, 0), [scores]);
  const activeStreak = useMemo(() => Object.values(scores).filter((score) => score > 0).length, [scores]);
  const leaderboard = useMemo(
    () => [...games].sort((a, b) => (scores[b.slug] ?? 0) - (scores[a.slug] ?? 0)),
    [scores],
  );
  const weeklyTop = useMemo(() => leaderboard.slice(0, 6), [leaderboard]);
  const dailyGoalProgress = Math.max(18, Math.min(96, totalXp > 0 ? Math.round((activeStreak / games.length) * 100 + Math.min(totalXp / 40, 28)) : 0));
  const weeklyGain = useMemo(() => {
    const base = Math.max(3, activeStreak * 4);
    return Math.min(28, base + Math.round(totalXp / 220));
  }, [activeStreak, totalXp]);
  const visibleGames = useMemo(
    () => (activeFilter === 'ALL GAMES' ? games : games.filter((game) => game.category === activeFilter)),
    [activeFilter],
  );

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#121219] text-white">
      <AnimatedBackground />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(192,132,252,0.1),transparent_24%),radial-gradient(circle_at_top_right,rgba(34,211,238,0.08),transparent_22%),radial-gradient(circle_at_bottom,rgba(251,146,60,0.05),transparent_18%)]" />
      <div className="relative mx-auto max-w-7xl px-4 pb-32 pt-5 sm:px-6 lg:px-8 lg:pb-12">
        <motion.header
          initial={{ opacity: 0, y: -18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="sticky top-4 z-30 rounded-[2rem] border border-white/8 bg-[#14131d]/90 px-4 py-4 shadow-[0_20px_60px_rgba(0,0,0,0.38)] backdrop-blur-xl"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[1.35rem] border border-fuchsia-300/20 bg-fuchsia-300/8 text-fuchsia-300 shadow-[0_0_24px_rgba(217,70,239,0.14)]">
                <span className="text-2xl">⌘</span>
              </div>
              <div className="min-w-0">
                <p className="truncate text-[0.68rem] font-semibold uppercase tracking-[0.34em] text-fuchsia-300/62">BrainRefresh</p>
                <h1 className="truncate text-[clamp(1.3rem,5vw,2rem)] font-semibold tracking-[-0.03em] text-fuchsia-300">BRAINREFRESH</h1>
              </div>
            </div>
            <div className="shrink-0 rounded-full border border-white/8 bg-white/5 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <p className="text-sm font-semibold text-fuchsia-200">{compactNumber(totalXp)} XP • {activeStreak}</p>
            </div>
          </div>
        </motion.header>

        <section id="home" className="pt-6">
          <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.45 }}
              className="relative overflow-hidden rounded-[2.3rem] border border-white/6 bg-[linear-gradient(180deg,rgba(32,27,42,0.96),rgba(24,21,32,0.96))] p-6 shadow-[0_30px_80px_rgba(0,0,0,0.42)]"
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(192,132,252,0.12),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(34,211,238,0.08),transparent_26%)]" />
              <div className="relative">
                <div className="inline-flex min-h-11 items-center rounded-full border border-fuchsia-300/14 bg-fuchsia-300/12 px-4 py-2 text-sm font-semibold uppercase tracking-[0.18em] text-fuchsia-200">
                  Daily Quest
                </div>
                <h2 className="mt-6 max-w-[9ch] text-[clamp(2.6rem,12vw,5rem)] font-semibold leading-[0.92] tracking-[-0.06em]">
                  Expand Your
                  <span className="mt-1 block text-cyan-300">Neural Path</span>
                </h2>
                <p className="mt-5 max-w-[24ch] text-[clamp(1rem,4vw,1.2rem)] leading-8 text-white/66">
                  Complete 3 memory challenges today to earn a focused-state badge.
                </p>
                <div className="mt-8 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onTouchStart={() => undefined}
                    onTouchEnd={() => undefined}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-[linear-gradient(180deg,#36c9ef,#6c57c8)] px-8 py-4 text-lg font-semibold text-white shadow-[0_0_18px_rgba(54,201,239,0.18)] transition active:scale-95"
                  >
                    Start Session
                  </button>
                  <div className="hidden h-28 w-28 items-center justify-center rounded-[2rem] bg-cyan-300/8 text-7xl text-cyan-300/24 sm:flex">
                    ⚡
                  </div>
                </div>
              </div>
            </motion.section>

            <motion.aside
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.45 }}
              className="grid gap-4 sm:grid-cols-3 xl:grid-cols-1"
            >
              <MetricCard label="Total XP" value={compactNumber(totalXp)} accent="text-cyan-300" />
              <MetricCard label="Current Streak" value={activeStreak > 0 ? `${activeStreak} days` : '0 days'} accent="text-orange-300" />
              <MetricCard label="Best Mode" value={leaderboard[0]?.name ?? 'MindGrid'} accent="text-fuchsia-300" />
            </motion.aside>
          </div>

          <div className="no-scrollbar mt-7 flex gap-3 overflow-x-auto pb-2">
            {filters.map((filter) => {
              const active = filter === activeFilter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  onTouchStart={() => undefined}
                  onTouchEnd={() => undefined}
                  className={
                    active
                      ? 'inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(180deg,#36c9ef,#6c57c8)] px-6 py-3 text-base font-semibold text-white shadow-[0_0_18px_rgba(54,201,239,0.18)]'
                      : 'inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-white/6 bg-[#2b2934] px-6 py-3 text-base font-semibold text-white/68'
                  }
                >
                  {filter}
                </button>
              );
            })}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-5 xl:grid-cols-3 2xl:grid-cols-4">
            {visibleGames.map((game, index) => (
              <motion.div
                key={game.slug}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * index, duration: 0.4 }}
              >
                <GameCard game={game} highScore={scores[game.slug] ?? 0} />
              </motion.div>
            ))}
          </div>
        </section>

        <section id="scores" className="mt-10 space-y-6">
          <div className="space-y-4 xl:hidden">
            <div className="overflow-hidden rounded-[2rem] border border-white/8 bg-[linear-gradient(180deg,rgba(32,27,42,0.96),rgba(24,21,32,0.96))] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.36)]">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.34em] text-white/42">Global Ranking</p>
              <h2 className="mt-4 text-[clamp(1.8rem,7vw,2.6rem)] font-semibold tracking-[-0.06em]">
                Level 24 <span className="bg-[linear-gradient(180deg,#d493ff,#a855f7)] bg-clip-text text-transparent">Elite</span>
              </h2>
              <p className="mt-2 text-sm leading-6 text-white/56">Top 4% of cognitive athletes this week.</p>
              <div className="mt-5 flex items-center justify-between gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.22em]">
                <span className="text-cyan-300/70">Next Tier Master</span>
                <span className="text-white/72">{Math.min(1500, totalXp)}/{Math.max(1500, totalXp + 320)} XP</span>
              </div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/8">
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,#d493ff,#c86dff,#36c9ef)]"
                  style={{ width: `${Math.max(12, Math.min(100, (totalXp / 1500) * 100 || 18))}%` }}
                />
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/8 bg-[linear-gradient(180deg,rgba(26,23,33,0.98),rgba(20,18,28,0.94))] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.34em] text-white/42">Daily Goal</p>
              <div className="mt-5 flex items-center justify-center">
                <ProgressRing progress={dailyGoalProgress} />
              </div>
              <p className="mt-4 text-center text-sm leading-6 text-white/52">3 more games to reach your peak potential today.</p>
            </div>

            <div className="rounded-[2rem] border border-white/8 bg-[linear-gradient(180deg,rgba(26,23,33,0.98),rgba(20,18,28,0.94))] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Game Performances</h2>
                <span className="text-sm text-white/42">⇅</span>
              </div>
              <div className="mt-4 space-y-3">
                {weeklyTop.map((game, index) => {
                  const value = scores[game.slug] ?? 0;
                  return (
                    <div key={game.slug} className="flex items-center justify-between rounded-[1.4rem] border border-white/8 bg-black/20 px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-11 w-11 items-center justify-center rounded-[1rem] text-base font-semibold text-white"
                          style={{ background: `linear-gradient(180deg, ${game.color}35, rgba(255,255,255,0.03))` }}
                        >
                          {index + 1}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">{game.name}</p>
                          <p className="mt-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.22em]" style={{ color: game.accent }}>
                            {game.category}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-white">{value.toLocaleString()}</p>
                        <p className="mt-0.5 text-[0.62rem] uppercase tracking-[0.2em] text-cyan-300/72">
                          {index === 0 ? 'Personal Best' : `Avg ${Math.max(180, Math.round(value * 0.72) || 180)}`}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="overflow-hidden rounded-[2rem] border border-white/8 bg-[linear-gradient(180deg,rgba(29,24,36,0.98),rgba(30,22,21,0.92))] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
              <p className="text-lg font-semibold">Weekly Insight</p>
              <p className="mt-4 text-sm leading-7 text-white/64">
                Your <span className="font-semibold text-cyan-300">Spatial Reasoning</span> has increased by <span className="font-semibold text-cyan-300">{weeklyGain}%</span> since last week.
                You perform best in the morning between 8:00 AM and 10:00 AM.
              </p>
              <button
                type="button"
                onTouchStart={() => undefined}
                onTouchEnd={() => undefined}
                className="mt-6 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-[linear-gradient(180deg,#36c9ef,#6c57c8)] px-5 py-3 text-sm font-semibold text-white shadow-[0_0_18px_rgba(54,201,239,0.18)]"
              >
                View Full Analysis
              </button>
            </div>
          </div>

          <div className="hidden gap-6 xl:grid xl:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[2rem] border border-white/8 bg-[linear-gradient(180deg,rgba(28,24,37,0.96),rgba(20,18,28,0.92))] p-5 backdrop-blur-xl">
            <p className="text-sm uppercase tracking-[0.32em] text-white/55">Leaderboard</p>
            <div className="mt-4 space-y-3">
              {leaderboard.map((game, index) => (
                <div key={game.slug} className="flex items-center justify-between rounded-[1.4rem] border border-white/8 bg-black/20 px-4 py-4">
                  <div>
                    <p className="text-sm text-white/48">#{String(index + 1).padStart(2, '0')}</p>
                    <p className="text-lg font-semibold">{game.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-white/52">High Score</p>
                    <p className="text-xl font-semibold" style={{ color: game.accent }}>{(scores[game.slug] ?? 0).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div id="settings" className="rounded-[2rem] border border-white/8 bg-[linear-gradient(180deg,rgba(28,24,37,0.96),rgba(20,18,28,0.92))] p-5 backdrop-blur-xl">
            <p className="text-sm uppercase tracking-[0.32em] text-white/55">Settings</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <SettingTile title="Touch Ready" detail="Every primary control stays thumb-friendly and above the 44px tap target threshold." accent="#a855f7" />
              <SettingTile title="Offline Friendly" detail="PWA manifest is in place so the hub is ready for Add to Home Screen setup." accent="#22d3ee" />
              <SettingTile title="Safe Area" detail="Bottom navigation padding respects env(safe-area-inset-bottom) on iPhone devices." accent="#22c55e" />
              <SettingTile title="Quick Resume" detail="High scores stay saved in localStorage and show up again when you return." accent="#f97316" />
            </div>
          </div>
          </div>
        </section>
      </div>
      <MobileNav />
    </main>
  );
}

function MetricCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-[1.8rem] border border-white/6 bg-[linear-gradient(180deg,rgba(35,31,46,0.96),rgba(24,21,33,0.94))] px-5 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
      <p className="text-xs uppercase tracking-[0.28em] text-white/46">{label}</p>
      <p className={`mt-3 text-[clamp(1.35rem,4vw,2rem)] font-semibold tracking-[-0.05em] ${accent}`}>{value}</p>
    </div>
  );
}

function SettingTile({ title, detail, accent }: { title: string; detail: string; accent: string }) {
  return (
    <div className="rounded-[1.5rem] border border-white/8 bg-black/20 p-4">
      <div className="h-2 w-14 rounded-full" style={{ backgroundColor: accent }} />
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-white/64">{detail}</p>
    </div>
  );
}

function compactNumber(value: number) {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K`;
  }

  return `${value}`;
}

function ProgressRing({ progress }: { progress: number }) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative flex h-40 w-40 items-center justify-center">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
        <circle cx="70" cy="70" r={radius} className="fill-none stroke-white/8" strokeWidth="10" />
        <circle
          cx="70"
          cy="70"
          r={radius}
          className="fill-none stroke-[url(#goal-ring)]"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
        <defs>
          <linearGradient id="goal-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#36c9ef" />
            <stop offset="100%" stopColor="#6c57c8" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 m-auto flex h-24 w-24 items-center justify-center rounded-full border border-white/8 bg-[#191722] text-3xl font-semibold tracking-[-0.05em] text-white">
        {progress}%
      </div>
    </div>
  );
}
