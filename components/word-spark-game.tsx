'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { readHighScores, updateHighScore } from '@/lib/storage';

type Category = 'Animals' | 'Fruits' | 'Countries' | 'Sports' | 'Food' | 'Technology';

type WordEntry = {
  word: string;
  category: Category;
  emoji: string;
};

type Tile = {
  id: string;
  char: string;
};

const WORDS: WordEntry[] = [
  { word: 'APPLE', category: 'Fruits', emoji: '🍎' },
  { word: 'ORANGE', category: 'Fruits', emoji: '🍊' },
  { word: 'TIGER', category: 'Animals', emoji: '🐯' },
  { word: 'RABBIT', category: 'Animals', emoji: '🐰' },
  { word: 'BRAZIL', category: 'Countries', emoji: '🇧🇷' },
  { word: 'JAPAN', category: 'Countries', emoji: '🇯🇵' },
  { word: 'TENNIS', category: 'Sports', emoji: '🎾' },
  { word: 'CRICKET', category: 'Sports', emoji: '🏏' },
  { word: 'BURGER', category: 'Food', emoji: '🍔' },
  { word: 'NOODLES', category: 'Food', emoji: '🍜' },
  { word: 'LAPTOP', category: 'Technology', emoji: '💻' },
  { word: 'ROUTER', category: 'Technology', emoji: '📡' },
  { word: 'MONKEY', category: 'Animals', emoji: '🐵' },
  { word: 'PAPAYA', category: 'Fruits', emoji: '🥭' },
  { word: 'CANADA', category: 'Countries', emoji: '🇨🇦' },
  { word: 'HOCKEY', category: 'Sports', emoji: '🏒' },
  { word: 'PIZZA', category: 'Food', emoji: '🍕' },
  { word: 'CODING', category: 'Technology', emoji: '⌨️' },
];

const WORDS_PER_ROUND = 10;
const ROUND_TIME = 20;
const HINT_COST = 50;

function shuffleArray<T>(items: T[]) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}

function buildTiles(word: string) {
  return word.split('').map((char, index) => ({ id: `${char}-${index}-${Math.random().toString(36).slice(2, 7)}`, char }));
}

function scrambleWord(word: string) {
  const original = buildTiles(word);
  let shuffled = shuffleArray(original);

  if (shuffled.map((tile) => tile.char).join('') === word) {
    shuffled = shuffleArray(original);
  }

  return shuffled;
}

function chooseWords() {
  return shuffleArray(WORDS).slice(0, WORDS_PER_ROUND);
}

export function WordSparkGame() {
  const [deck, setDeck] = useState<WordEntry[]>([]);
  const [index, setIndex] = useState(0);
  const [scrambled, setScrambled] = useState<Tile[]>([]);
  const [placed, setPlaced] = useState<(Tile | null)[]>([]);
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [status, setStatus] = useState<'intro' | 'playing' | 'celebrate' | 'summary'>('intro');
  const [flash, setFlash] = useState<'idle' | 'success' | 'wrong'>('idle');
  const [message, setMessage] = useState('Tap letters into the answer row before the timer runs out.');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextWordTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deckRef = useRef<WordEntry[]>([]);

  useEffect(() => {
    const scores = readHighScores();
    setBest(scores['word-spark'] ?? 0);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (nextWordTimeoutRef.current) clearTimeout(nextWordTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    deckRef.current = deck;
  }, [deck]);

  const currentWord = deck[index];
  const solvedCount = useMemo(() => Math.min(index + (status === 'celebrate' ? 1 : 0), WORDS_PER_ROUND), [index, status]);
  const progress = (timeLeft / ROUND_TIME) * 100;

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const loadWord = (entry: WordEntry, nextIndex: number) => {
    stopTimer();
    setIndex(nextIndex);
    setScrambled(scrambleWord(entry.word));
    setPlaced(Array.from({ length: entry.word.length }, () => null));
    setTimeLeft(ROUND_TIME);
    setFlash('idle');
    setStatus('playing');
    setMessage(`Unscramble the word. ${entry.emoji} ${entry.category}`);

    timerRef.current = setInterval(() => {
      setTimeLeft((current) => {
        if (current <= 1) {
          stopTimer();
          setMessage(`Time up. The word was ${entry.word}.`);
          if (nextIndex >= WORDS_PER_ROUND - 1) {
            setStatus('summary');
          } else {
            nextWordTimeoutRef.current = setTimeout(() => {
              loadWord(deckRef.current[nextIndex + 1], nextIndex + 1);
            }, 1000);
          }
          return 0;
        }

        return current - 1;
      });
    }, 1000);
  };

  const startRound = () => {
    const nextDeck = chooseWords();
    deckRef.current = nextDeck;
    setDeck(nextDeck);
    setScore(0);
    setFlash('idle');
    setMessage('Read the category hint and build the word fast.');
    loadWord(nextDeck[0], 0);
  };

  const finishRound = (nextScore: number) => {
    stopTimer();
    setStatus('summary');
    const updated = updateHighScore('word-spark', nextScore);
    setBest(updated['word-spark'] ?? nextScore);
  };

  const handleSolved = () => {
    if (!currentWord) return;

    stopTimer();
    const earned = timeLeft * 5 + currentWord.word.length * 10;
    const nextScore = score + earned;
    setScore(nextScore);
    setFlash('success');
    setStatus('celebrate');
    setMessage(`Perfect. +${earned} points.`);

    const isLastWord = index >= WORDS_PER_ROUND - 1;
    if (isLastWord) {
      nextWordTimeoutRef.current = setTimeout(() => {
        finishRound(nextScore);
      }, 1200);
      return;
    }

    nextWordTimeoutRef.current = setTimeout(() => {
      loadWord(deckRef.current[index + 1], index + 1);
    }, 1200);
  };

  const handleCheck = (nextPlaced: (Tile | null)[]) => {
    if (!currentWord || nextPlaced.some((tile) => tile === null)) {
      return;
    }

    const answer = nextPlaced.map((tile) => tile?.char ?? '').join('');
    if (answer === currentWord.word) {
      handleSolved();
      return;
    }

    setFlash('wrong');
    setMessage('That order is off. Tap letters to rearrange.');
    window.setTimeout(() => setFlash('idle'), 360);
  };

  const placeTile = (tileId: string) => {
    if (status !== 'playing') return;

    const tile = scrambled.find((item) => item.id === tileId);
    const slotIndex = placed.findIndex((item) => item === null);
    if (!tile || slotIndex === -1) return;

    const nextScrambled = scrambled.filter((item) => item.id !== tileId);
    const nextPlaced = [...placed];
    nextPlaced[slotIndex] = tile;
    setScrambled(nextScrambled);
    setPlaced(nextPlaced);
    handleCheck(nextPlaced);
  };

  const returnTile = (slotIndex: number) => {
    if (status !== 'playing') return;

    const tile = placed[slotIndex];
    if (!tile) return;

    const nextPlaced = [...placed];
    nextPlaced[slotIndex] = null;
    setPlaced(nextPlaced);
    setScrambled([...scrambled, tile]);
  };

  const shuffleScrambled = () => {
    if (status !== 'playing') return;
    setScrambled((current) => shuffleArray(current));
  };

  const useHint = () => {
    if (!currentWord || status !== 'playing') return;

    const missingIndex = placed.findIndex((tile, slotIndex) => tile?.char !== currentWord.word[slotIndex]);
    if (missingIndex === -1) return;

    const correctChar = currentWord.word[missingIndex];
    const wrongPlacedIndex = placed.findIndex((tile, slotIndex) => slotIndex !== missingIndex && tile?.char === correctChar);
    let nextPlaced = [...placed];
    let nextScrambled = [...scrambled];

    if (wrongPlacedIndex !== -1) {
      const displaced = nextPlaced[wrongPlacedIndex];
      nextPlaced[wrongPlacedIndex] = null;
      if (displaced) nextScrambled.push(displaced);
    }

    const tileFromScrambledIndex = nextScrambled.findIndex((tile) => tile.char === correctChar);
    if (tileFromScrambledIndex === -1) return;

    const [tile] = nextScrambled.splice(tileFromScrambledIndex, 1);
    const existingTile = nextPlaced[missingIndex];
    if (existingTile) nextScrambled.push(existingTile);
    nextPlaced[missingIndex] = tile;

    const nextScore = Math.max(0, score - HINT_COST);
    setScore(nextScore);
    setScrambled(nextScrambled);
    setPlaced(nextPlaced);
    setMessage(`Hint used. -${HINT_COST} points.`);
    handleCheck(nextPlaced);
  };

  const skipWord = () => {
    if (!currentWord) return;

    stopTimer();
    setMessage(`Skipped. The word was ${currentWord.word}.`);
    setFlash('idle');

    if (index >= WORDS_PER_ROUND - 1) {
      finishRound(score);
      return;
    }

    nextWordTimeoutRef.current = setTimeout(() => {
      loadWord(deckRef.current[index + 1], index + 1);
    }, 800);
  };

  return (
    <main className="min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top,_rgba(45,212,191,0.14),_transparent_24%),linear-gradient(180deg,#061311_0%,#0a1a18_45%,#040908_100%)] px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 text-white sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-6xl flex-col gap-6">
        <header className="rounded-[2rem] border border-white/10 bg-white/5 p-5 backdrop-blur-xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.32em] text-teal-200/55">WordSpark</p>
              <h1 className="mt-2 text-[clamp(2.4rem,8vw,5rem)] font-semibold tracking-[-0.07em]">Unscramble under pressure</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/65">{message}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-[1.4rem] border border-white/10 bg-black/20 px-4 py-3 text-center">
                <p className="text-[11px] uppercase tracking-[0.24em] text-white/40">Score</p>
                <p className="mt-2 text-2xl font-semibold text-teal-200">{score}</p>
              </div>
              <div className="rounded-[1.4rem] border border-white/10 bg-black/20 px-4 py-3 text-center">
                <p className="text-[11px] uppercase tracking-[0.24em] text-white/40">Best</p>
                <p className="mt-2 text-2xl font-semibold text-emerald-200">{best}</p>
              </div>
              <div className="rounded-[1.4rem] border border-white/10 bg-black/20 px-4 py-3 text-center">
                <p className="text-[11px] uppercase tracking-[0.24em] text-white/40">Word</p>
                <p className="mt-2 text-2xl font-semibold">{Math.min(index + 1, WORDS_PER_ROUND)}/{WORDS_PER_ROUND}</p>
              </div>
              <div className="rounded-[1.4rem] border border-white/10 bg-black/20 px-4 py-3 text-center">
                <p className="text-[11px] uppercase tracking-[0.24em] text-white/40">Timer</p>
                <p className="mt-2 text-2xl font-semibold text-cyan-200">{timeLeft}s</p>
              </div>
            </div>
          </div>

          <div className="mt-5 overflow-hidden rounded-full border border-white/10 bg-white/6">
            <motion.div
              animate={{ width: `${progress}%` }}
              transition={{ ease: 'linear', duration: 0.2 }}
              className="h-3 rounded-full bg-[linear-gradient(90deg,#5eead4,#2dd4bf,#67e8f9)]"
            />
          </div>
        </header>

        <section className="grid flex-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5 backdrop-blur-xl">
            {status === 'intro' ? (
              <div className="flex min-h-[28rem] flex-col items-center justify-center text-center">
                <p className="text-sm uppercase tracking-[0.34em] text-teal-200/60">Tap To Build</p>
                <h2 className="mt-4 text-[clamp(2.2rem,7vw,4.5rem)] font-semibold tracking-[-0.06em]">10 scramble words</h2>
                <p className="mt-4 max-w-xl text-base leading-7 text-white/68">
                  Tap a letter tile to drop it into the next answer slot. Tap a placed tile to send it back. You get 20 seconds per word.
                </p>
                <button
                  type="button"
                  onClick={startRound}
                  className="mt-8 inline-flex min-h-14 min-w-40 items-center justify-center rounded-full bg-[linear-gradient(135deg,#5eead4,#2dd4bf)] px-7 text-base font-semibold text-slate-950 shadow-[0_10px_32px_rgba(45,212,191,0.28)]"
                >
                  Start Round
                </button>
              </div>
            ) : status === 'summary' ? (
              <div className="flex min-h-[28rem] flex-col items-center justify-center text-center">
                <p className="text-sm uppercase tracking-[0.34em] text-teal-200/60">Round Complete</p>
                <h2 className="mt-4 text-[clamp(2.2rem,7vw,4.5rem)] font-semibold tracking-[-0.06em]">{score} points</h2>
                <p className="mt-4 max-w-xl text-base leading-7 text-white/68">
                  You cleared {solvedCount} of {WORDS_PER_ROUND} words. Faster solves and longer words bank bigger scores.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={startRound}
                    className="inline-flex min-h-14 min-w-36 items-center justify-center rounded-full bg-[linear-gradient(135deg,#5eead4,#2dd4bf)] px-6 text-base font-semibold text-slate-950"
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
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="rounded-full border border-white/10 bg-black/20 px-4 py-2 text-sm text-white/80">
                    {currentWord?.emoji} {currentWord?.category}
                  </div>
                  <div className="rounded-full border border-white/10 bg-black/20 px-4 py-2 text-sm text-white/64">
                    Tap scrambled letters into the answer row
                  </div>
                </div>

                <motion.div
                  animate={flash === 'wrong' ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mt-6 rounded-[1.8rem] border border-white/10 bg-black/20 p-4"
                >
                  <div className="grid grid-cols-4 gap-3 sm:flex sm:flex-wrap sm:justify-center">
                    {placed.map((tile, slotIndex) => (
                      <button
                        key={`slot-${slotIndex}-${tile?.id ?? 'empty'}`}
                        type="button"
                        onClick={() => returnTile(slotIndex)}
                        onTouchStart={() => undefined}
                        className="flex min-h-14 min-w-12 items-center justify-center rounded-[1rem] border border-dashed border-white/12 bg-white/5 px-2 text-xl font-semibold uppercase text-white"
                      >
                        <AnimatePresence mode="wait">
                          {tile ? (
                            <motion.span
                              key={tile.id}
                              initial={{ scale: 0.75, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.75, opacity: 0 }}
                              className="block"
                            >
                              {tile.char}
                            </motion.span>
                          ) : (
                            <span className="text-white/20">·</span>
                          )}
                        </AnimatePresence>
                      </button>
                    ))}
                  </div>
                </motion.div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={shuffleScrambled}
                    className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-white/10 bg-white/7 px-5 text-sm font-semibold text-white sm:flex-none sm:min-w-40"
                  >
                    Shuffle
                  </button>
                  <button
                    type="button"
                    onClick={useHint}
                    className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-teal-200/20 bg-teal-300/10 px-5 text-sm font-semibold text-teal-100 sm:flex-none sm:min-w-40"
                  >
                    Hint -{HINT_COST}
                  </button>
                  <button
                    type="button"
                    onClick={skipWord}
                    className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-white/10 bg-white/7 px-5 text-sm font-semibold text-white sm:flex-none sm:min-w-32"
                  >
                    Skip
                  </button>
                </div>

                <div className="mt-6 rounded-[1.8rem] border border-white/10 bg-black/20 p-4">
                  <div className="flex flex-wrap gap-3">
                    {scrambled.map((tile) => (
                      <motion.button
                        key={tile.id}
                        type="button"
                        onClick={() => placeTile(tile.id)}
                        onTouchStart={() => undefined}
                        whileTap={{ scale: 0.94 }}
                        className="flex min-h-12 min-w-12 items-center justify-center rounded-[1rem] border border-teal-200/16 bg-[linear-gradient(180deg,rgba(45,212,191,0.18),rgba(7,17,16,0.5))] px-4 text-xl font-bold uppercase text-teal-50 shadow-[0_10px_24px_rgba(13,148,136,0.15)]"
                      >
                        {tile.char}
                      </motion.button>
                    ))}
                  </div>
                </div>

                <AnimatePresence>
                  {status === 'celebrate' && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: [1, 1.04, 1] }}
                      exit={{ opacity: 0 }}
                      className="mt-6 rounded-[1.8rem] border border-emerald-300/20 bg-emerald-400/10 p-5 text-center"
                    >
                      <p className="text-sm uppercase tracking-[0.32em] text-emerald-200/70">Word Complete</p>
                      <div className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-emerald-100">{currentWord?.word}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          <aside className="rounded-[2rem] border border-white/10 bg-white/5 p-5 backdrop-blur-xl">
            <p className="text-sm uppercase tracking-[0.32em] text-teal-200/55">Quick Guide</p>
            <div className="mt-4 space-y-4 text-sm leading-7 text-white/70">
              <p>Tap a scrambled tile to move it into the next empty answer slot.</p>
              <p>Tap any placed tile to send it back so you can rearrange the word.</p>
              <p>Hint reveals one correct letter but costs {HINT_COST} points.</p>
              <p>Score comes from time left and word length, so quick solves matter.</p>
            </div>

            <div className="mt-6 rounded-[1.6rem] border border-white/10 bg-black/20 p-4">
              <p className="text-sm uppercase tracking-[0.3em] text-white/46">Categories</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {['Animals', 'Fruits', 'Countries', 'Sports', 'Food', 'Technology'].map((category) => (
                  <span key={category} className="rounded-full border border-white/10 bg-white/6 px-3 py-2 text-xs text-white/76">
                    {category}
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
