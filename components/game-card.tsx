'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import type { GameDefinition } from '@/lib/game-data';
import {
  BrainIcon,
  CalculatorIcon,
  EyeIcon,
  LightningIcon,
  NumberIcon,
  PaletteIcon,
  TextIcon,
  TrainIcon,
} from '@/components/icons';

const iconMap = {
  brain: BrainIcon,
  calculator: CalculatorIcon,
  train: TrainIcon,
  palette: PaletteIcon,
  lightning: LightningIcon,
  number: NumberIcon,
  text: TextIcon,
  eye: EyeIcon,
};

export function GameCard({ game, highScore }: { game: GameDefinition; highScore: number }) {
  const Icon = iconMap[game.icon];

  return (
    <motion.div
      layout
      whileHover={{ y: -8, scale: 1.015 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      className="group relative"
      onTouchStart={() => undefined}
      onTouchEnd={() => undefined}
    >
      <div
        className="absolute inset-0 rounded-[2rem] opacity-45 blur-2xl transition duration-300 group-hover:opacity-75"
        style={{ background: `radial-gradient(circle at top, ${game.accent}40, transparent 70%)` }}
      />
      <Link
        href={`/games/${game.slug}`}
        className="relative flex h-full min-h-[21rem] flex-col overflow-hidden rounded-[2rem] border border-white/6 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.34)] backdrop-blur-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/80 active:scale-[0.99]"
      >
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${game.color}12, rgba(29, 26, 37, 0.98) 22%, rgba(25, 22, 33, 0.98) 100%)`,
          }}
        />
        <div className="relative flex h-full flex-col">
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-[1.4rem] border border-white/6 bg-white/5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
              <Icon className="h-8 w-8" style={{ color: game.accent }} />
            </div>
            <span className="text-xs font-medium uppercase tracking-[0.22em] text-white/42">{game.category}</span>
          </div>

          <div className="mt-6">
            <h2 className="text-[clamp(1.5rem,5vw,2rem)] font-semibold tracking-[-0.05em] text-white">{game.name}</h2>
            <p className="mt-2 text-sm leading-6 text-white/58">{game.blurb}</p>
          </div>

          <div className="mt-5 flex items-center gap-1.5 text-[1rem] text-amber-300">
            {Array.from({ length: 5 }, (_, index) => (
              <span key={index} aria-hidden="true" className={index < game.difficulty ? 'opacity-100' : 'opacity-25'}>
                ★
              </span>
            ))}
          </div>

          <div className="mt-auto flex items-end justify-between gap-3 pt-6">
            <div>
              <p className="text-sm text-white/48">High</p>
              <p className="mt-1 text-xl font-semibold tracking-[-0.04em] text-white">{compactNumber(highScore)}</p>
            </div>
              <span
                className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[linear-gradient(180deg,#36c9ef,#6c57c8)] text-base font-semibold text-white shadow-[0_0_16px_rgba(54,201,239,0.16)]"
              >
                ▶
              </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function compactNumber(value: number) {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}k`;
  }

  return `${value}`;
}
