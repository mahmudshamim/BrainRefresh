import { notFound } from 'next/navigation';
import { ColorBlindGame } from '@/components/color-blind-game';
import { FocusTrackGame } from '@/components/focus-track-game';
import { MemDigitGame } from '@/components/mem-digit-game';
import { QuickTapGame } from '@/components/quick-tap-game';
import { SharpEyeGame } from '@/components/sharp-eye-game';
import { ThinkFastGame } from '@/components/think-fast-game';
import { WordSparkGame } from '@/components/word-spark-game';
import { GameShell } from '@/components/game-shell';
import { gameMap, games } from '@/lib/game-data';

export function generateStaticParams() {
  return games.map((game) => ({ slug: game.slug }));
}

export default async function GamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const game = gameMap[slug];

  if (!game) {
    notFound();
  }

  if (slug === 'think-fast') {
    return <ThinkFastGame />;
  }

  if (slug === 'focus-track') {
    return <FocusTrackGame />;
  }

  if (slug === 'color-blind') {
    return <ColorBlindGame />;
  }

  if (slug === 'quick-tap') {
    return <QuickTapGame />;
  }

  if (slug === 'mem-digit') {
    return <MemDigitGame />;
  }

  if (slug === 'word-spark') {
    return <WordSparkGame />;
  }

  if (slug === 'sharp-eye') {
    return <SharpEyeGame />;
  }

  return <GameShell game={game} />;
}
