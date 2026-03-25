'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { readHighScores, updateHighScore } from '@/lib/storage';

type NodeDef = {
  id: string;
  x: number;
  y: number;
  kind: 'junction' | 'station';
  color?: string;
  label?: string;
};

type Train = {
  id: number;
  colorKey: ColorKey;
  fromId: string;
  toId: string;
  previousId: string | null;
  destinationId: string;
  progress: number;
  speed: number;
};

type Explosion = {
  x: number;
  y: number;
};

type ColorKey = 'green' | 'cyan' | 'purple' | 'amber';

type StationPair = {
  colorKey: ColorKey;
  label: string;
  start: string;
  end: string;
};

const colors: Record<ColorKey, { train: string; glow: string; building: string }> = {
  green: { train: '#86efac', glow: 'rgba(134,239,172,0.45)', building: '#22c55e' },
  cyan: { train: '#67e8f9', glow: 'rgba(103,232,249,0.45)', building: '#06b6d4' },
  purple: { train: '#d8b4fe', glow: 'rgba(216,180,254,0.45)', building: '#a855f7' },
  amber: { train: '#fcd34d', glow: 'rgba(252,211,77,0.45)', building: '#f59e0b' },
};

const nodes: NodeDef[] = [
  { id: 'a1', x: 180, y: 150, kind: 'junction' },
  { id: 'b1', x: 500, y: 150, kind: 'junction' },
  { id: 'c1', x: 820, y: 150, kind: 'junction' },
  { id: 'a2', x: 180, y: 350, kind: 'junction' },
  { id: 'b2', x: 500, y: 350, kind: 'junction' },
  { id: 'c2', x: 820, y: 350, kind: 'junction' },
  { id: 'a3', x: 180, y: 550, kind: 'junction' },
  { id: 'b3', x: 500, y: 550, kind: 'junction' },
  { id: 'c3', x: 820, y: 550, kind: 'junction' },
  { id: 'west', x: 34, y: 350, kind: 'station', color: colors.green.building, label: 'Green West' },
  { id: 'east', x: 966, y: 350, kind: 'station', color: colors.green.building, label: 'Green East' },
  { id: 'north', x: 500, y: 34, kind: 'station', color: colors.cyan.building, label: 'Cyan North' },
  { id: 'south', x: 500, y: 666, kind: 'station', color: colors.cyan.building, label: 'Cyan South' },
  { id: 'northwest', x: 180, y: 34, kind: 'station', color: colors.purple.building, label: 'Purple North' },
  { id: 'southeast', x: 820, y: 666, kind: 'station', color: colors.purple.building, label: 'Purple South' },
  { id: 'northeast', x: 820, y: 34, kind: 'station', color: colors.amber.building, label: 'Amber North' },
  { id: 'southwest', x: 180, y: 666, kind: 'station', color: colors.amber.building, label: 'Amber South' },
];

const edges: Array<[string, string]> = [
  ['a1', 'b1'],
  ['b1', 'c1'],
  ['a2', 'b2'],
  ['b2', 'c2'],
  ['a3', 'b3'],
  ['b3', 'c3'],
  ['a1', 'a2'],
  ['a2', 'a3'],
  ['b1', 'b2'],
  ['b2', 'b3'],
  ['c1', 'c2'],
  ['c2', 'c3'],
  ['west', 'a2'],
  ['east', 'c2'],
  ['north', 'b1'],
  ['south', 'b3'],
  ['northwest', 'a1'],
  ['southeast', 'c3'],
  ['northeast', 'c1'],
  ['southwest', 'a3'],
];

const stationPairs: StationPair[] = [
  { colorKey: 'green', label: 'Green Line', start: 'west', end: 'east' },
  { colorKey: 'cyan', label: 'Cyan Line', start: 'north', end: 'south' },
  { colorKey: 'purple', label: 'Purple Line', start: 'northwest', end: 'southeast' },
  { colorKey: 'amber', label: 'Amber Line', start: 'northeast', end: 'southwest' },
];

const nodeMap = Object.fromEntries(nodes.map((node) => [node.id, node] as const));
const neighbors = edges.reduce<Record<string, string[]>>((acc, [a, b]) => {
  acc[a] ??= [];
  acc[b] ??= [];
  acc[a].push(b);
  acc[b].push(a);
  return acc;
}, {});
const junctionIds = nodes.filter((node) => node.kind === 'junction').map((node) => node.id);

function distance(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function getTrainPoint(train: Train) {
  const from = nodeMap[train.fromId];
  const to = nodeMap[train.toId];
  return {
    x: lerp(from.x, to.x, train.progress),
    y: lerp(from.y, to.y, train.progress),
  };
}

function chooseNextNode(currentId: string, previousId: string | null, junctionState: Record<string, number>) {
  const options = [...(neighbors[currentId] ?? [])].sort();
  const available = previousId ? options.filter((nodeId) => nodeId !== previousId) : options;
  const pickFrom = available.length > 0 ? available : options;

  if (pickFrom.length === 0) {
    return null;
  }

  const state = junctionState[currentId] ?? 0;
  return pickFrom[state % pickFrom.length];
}

function baseSpeed(isMobile: boolean, delivered: number) {
  const start = isMobile ? 0.11 : 0.145;
  return Math.min(start + delivered * 0.0045, isMobile ? 0.18 : 0.24);
}

function spawnInterval(isMobile: boolean, delivered: number) {
  const start = isMobile ? 4100 : 3300;
  return Math.max(isMobile ? 2400 : 1700, start - delivered * 55);
}

export function FocusTrackGame() {
  const [trains, setTrains] = useState<Train[]>([]);
  const [junctionState, setJunctionState] = useState<Record<string, number>>(() =>
    Object.fromEntries(junctionIds.map((id) => [id, 0])),
  );
  const [score, setScore] = useState(0);
  const [delivered, setDelivered] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [status, setStatus] = useState('Switch the glowing junctions and route each train to its matching station color.');
  const [gameOver, setGameOver] = useState(false);
  const [explosion, setExplosion] = useState<Explosion | null>(null);
  const [portraitPrompt, setPortraitPrompt] = useState(false);
  const nextTrainId = useRef(1);
  const lastTick = useRef<number | null>(null);
  const spawnTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMobileRef = useRef(false);

  useEffect(() => {
    const scores = readHighScores();
    setHighScore(scores['focus-track'] ?? 0);
  }, []);

  useEffect(() => {
    const syncViewport = () => {
      if (typeof window === 'undefined') {
        return;
      }
      isMobileRef.current = window.innerWidth < 1024;
      setPortraitPrompt(window.innerWidth < 900 && window.innerHeight > window.innerWidth);
    };

    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  useEffect(() => {
    if (gameOver) {
      if (spawnTimeout.current) {
        clearTimeout(spawnTimeout.current);
      }
      return;
    }

    const spawnTrain = () => {
      const pair = stationPairs[Math.floor(Math.random() * stationPairs.length)];
      const reverse = Math.random() > 0.5;
      const source = reverse ? pair.end : pair.start;
      const destination = reverse ? pair.start : pair.end;
      const firstHop = neighbors[source]?.[0];
      if (!firstHop) {
        return;
      }

      setTrains((current) => [
        ...current,
        {
          id: nextTrainId.current++,
          colorKey: pair.colorKey,
          fromId: source,
          toId: firstHop,
          previousId: source,
          destinationId: destination,
          progress: 0,
          speed: baseSpeed(isMobileRef.current, delivered),
        },
      ]);

      setStatus(`${pair.label} inbound. Keep it on the right switches.`);
      spawnTimeout.current = setTimeout(spawnTrain, spawnInterval(isMobileRef.current, delivered));
    };

    spawnTimeout.current = setTimeout(spawnTrain, 1200);
    return () => {
      if (spawnTimeout.current) {
        clearTimeout(spawnTimeout.current);
      }
    };
  }, [delivered, gameOver]);

  useEffect(() => {
    if (gameOver) {
      return;
    }

    let frame = 0;
    const tick = (time: number) => {
      if (lastTick.current == null) {
        lastTick.current = time;
      }
      const delta = Math.min(48, time - lastTick.current);
      lastTick.current = time;

      setTrains((current) => {
        const moved: Train[] = [];

        for (const train of current) {
          let nextTrain = { ...train, progress: train.progress + (delta / 1000) * train.speed };

          while (nextTrain.progress >= 1) {
            const arrivedId = nextTrain.toId;
            if (nodeMap[arrivedId].kind === 'station') {
              if (arrivedId === nextTrain.destinationId) {
                const gained = 120 + Math.round(nextTrain.speed * 220);
                setScore((prev) => {
                  const next = prev + gained;
                  const updated = updateHighScore('focus-track', next);
                  setHighScore(updated['focus-track'] ?? next);
                  return next;
                });
                setDelivered((prev) => prev + 1);
                setStatus(`${stationPairs.find((pair) => pair.colorKey === nextTrain.colorKey)?.label} delivered. +${gained}`);
              } else {
                setStatus('Wrong station reached. That train is lost, but the yard is still live.');
              }
              nextTrain = null as never;
              break;
            }

            const onward = chooseNextNode(arrivedId, nextTrain.fromId, junctionState);
            if (!onward) {
              nextTrain = null as never;
              break;
            }

            nextTrain = {
              ...nextTrain,
              fromId: arrivedId,
              toId: onward,
              previousId: nextTrain.fromId,
              progress: nextTrain.progress - 1,
              speed: baseSpeed(isMobileRef.current, delivered),
            };
          }

          if (nextTrain) {
            moved.push(nextTrain);
          }
        }

        for (let i = 0; i < moved.length; i += 1) {
          for (let j = i + 1; j < moved.length; j += 1) {
            const a = getTrainPoint(moved[i]);
            const b = getTrainPoint(moved[j]);
            if (distance(a, b) < 34) {
              setGameOver(true);
              setExplosion({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
              setStatus('Collision in the yard. Reset the switches and start a new run.');
              return [];
            }
          }
        }

        return moved;
      });

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [delivered, gameOver, junctionState]);

  const restart = () => {
    setTrains([]);
    setScore(0);
    setDelivered(0);
    setGameOver(false);
    setExplosion(null);
    setStatus('Fresh dispatch. Tap junctions to re-route every train safely.');
    setJunctionState(Object.fromEntries(junctionIds.map((id) => [id, 0])));
    lastTick.current = null;
  };

  const toggleJunction = (id: string) => {
    if (gameOver) {
      return;
    }
    setJunctionState((current) => ({ ...current, [id]: (current[id] + 1) % Math.max(1, (neighbors[id]?.length ?? 1) - 1 || 1) }));
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#11161d] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(34,197,94,0.18),_transparent_20%),radial-gradient(circle_at_bottom_right,_rgba(132,204,22,0.12),_transparent_18%)]" />
      <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:18px_18px]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.04),rgba(0,0,0,0.22))]" />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-3 py-4 sm:px-6 lg:px-8">
        <header className="flex items-start justify-between gap-4 rounded-[2rem] border border-white/10 bg-white/6 px-4 py-4 shadow-[0_20px_60px_rgba(0,0,0,0.28)] backdrop-blur-xl">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.34em] text-green-200/64">FocusTrack</p>
            <h1 className="mt-2 text-[clamp(2rem,6vw,3.6rem)] font-semibold tracking-[-0.06em]">Switch every route.</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-white/64">
              Tap junction circles to change the active path. Deliver matching trains to their colored stations and avoid collisions at all costs.
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-white/10 bg-[#0d2132]/80 px-4 py-3 text-right shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <p className="text-xs uppercase tracking-[0.28em] text-green-200/56">Score</p>
            <p className="mt-1 text-3xl font-semibold tracking-[-0.04em]">{score}</p>
            <p className="text-xs text-green-200/56">Best {highScore}</p>
          </div>
        </header>

        {portraitPrompt ? (
          <div className="mt-4 rounded-[1.5rem] border border-green-300/16 bg-green-300/10 px-4 py-3 text-sm text-green-100/84">
            Landscape orientation is recommended on mobile for easier switching.
          </div>
        ) : null}

        <section className="mt-4 grid flex-1 gap-4 lg:grid-cols-[1fr_18rem]">
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(18,41,26,0.92),rgba(17,31,22,0.96))] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-green-100/56">Yard Control</p>
                <p className="mt-1 text-lg font-semibold">Delivered {delivered}</p>
              </div>
              <div className="rounded-full border border-white/10 bg-white/6 px-4 py-2 text-sm text-green-100/76">
                Touch junctions to rotate routes
              </div>
            </div>

            <div className="relative mx-auto aspect-[10/7] w-full touch-none overflow-hidden rounded-[1.6rem] border border-white/10 bg-[linear-gradient(180deg,rgba(41,84,53,0.96),rgba(28,60,38,0.98))] [touch-action:none]">
              <svg viewBox="0 0 1000 700" className="h-full w-full">
                <defs>
                  <pattern id="grass" width="28" height="28" patternUnits="userSpaceOnUse">
                    <circle cx="6" cy="8" r="1" fill="rgba(255,255,255,0.06)" />
                    <circle cx="18" cy="16" r="1.2" fill="rgba(255,255,255,0.04)" />
                    <path d="M10 24c4-6 6-8 10-12" stroke="rgba(255,255,255,0.04)" strokeWidth="1.5" strokeLinecap="round" />
                  </pattern>
                </defs>
                <rect width="1000" height="700" fill="url(#grass)" />
                <rect width="1000" height="700" fill="rgba(9,18,12,0.18)" />

                {edges.map(([fromId, toId]) => {
                  const from = nodeMap[fromId];
                  const to = nodeMap[toId];
                  return (
                    <g key={`${fromId}-${toId}`}>
                      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="rgba(219,234,254,0.22)" strokeWidth="18" strokeLinecap="round" />
                      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="rgba(255,255,255,0.72)" strokeWidth="4" strokeDasharray="10 10" strokeLinecap="round" />
                    </g>
                  );
                })}

                {nodes.filter((node) => node.kind === 'station').map((station) => (
                  <g key={station.id} transform={`translate(${station.x - 26} ${station.y - 24})`}>
                    <rect width="52" height="48" rx="10" fill={station.color} opacity="0.95" />
                    <rect x="10" y="14" width="12" height="12" rx="3" fill="rgba(17,24,39,0.45)" />
                    <rect x="30" y="14" width="12" height="12" rx="3" fill="rgba(17,24,39,0.45)" />
                    <rect x="20" y="30" width="12" height="18" rx="3" fill="rgba(17,24,39,0.55)" />
                  </g>
                ))}

                {nodes.filter((node) => node.kind === 'junction').map((junction) => (
                  <g key={junction.id} transform={`translate(${junction.x} ${junction.y})`}>
                    <circle r="28" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.12)" />
                    <circle r="12" fill="rgba(134,239,172,0.95)" />
                    <circle r="18" fill="none" stroke="rgba(134,239,172,0.26)" strokeWidth="6" />
                  </g>
                ))}

                {trains.map((train) => {
                  const point = getTrainPoint(train);
                  const from = nodeMap[train.fromId];
                  const to = nodeMap[train.toId];
                  const angle = Math.atan2(to.y - from.y, to.x - from.x) * (180 / Math.PI);
                  const tone = colors[train.colorKey];
                  return (
                    <g key={train.id} transform={`translate(${point.x} ${point.y}) rotate(${angle})`}>
                      <rect x="-28" y="-12" width="56" height="24" rx="10" fill={tone.train} stroke="rgba(15,23,42,0.48)" strokeWidth="2" />
                      <rect x="-8" y="-8" width="18" height="16" rx="4" fill="rgba(15,23,42,0.32)" />
                      <circle cx="-16" cy="14" r="4" fill="#0f172a" />
                      <circle cx="16" cy="14" r="4" fill="#0f172a" />
                    </g>
                  );
                })}

                <AnimatePresence>
                  {explosion ? (
                    <motion.g
                      initial={{ opacity: 1, scale: 0.5 }}
                      animate={{ opacity: 0, scale: 2.2 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                      transform={`translate(${explosion.x} ${explosion.y})`}
                    >
                      <circle r="18" fill="#fde68a" />
                      <circle r="34" fill="rgba(248,113,113,0.55)" />
                      <circle r="52" fill="rgba(248,113,113,0.22)" />
                    </motion.g>
                  ) : null}
                </AnimatePresence>
              </svg>

              {junctionIds.map((id) => {
                const node = nodeMap[id];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={`Switch ${id} junction`}
                    onClick={() => toggleJunction(id)}
                    onTouchStart={() => toggleJunction(id)}
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-green-200/26 bg-green-300/10 shadow-[0_0_22px_rgba(134,239,172,0.18)] backdrop-blur-sm transition hover:bg-green-300/16 active:scale-95"
                    style={{ left: `${(node.x / 1000) * 100}%`, top: `${(node.y / 700) * 100}%`, width: 48, height: 48 }}
                  >
                    <span className="sr-only">Switch</span>
                  </button>
                );
              })}

              <AnimatePresence>
                {gameOver ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 flex items-center justify-center bg-[rgba(4,10,7,0.64)] p-4 backdrop-blur-sm"
                  >
                    <motion.div
                      initial={{ opacity: 0, y: 18, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(17,28,23,0.98),rgba(14,23,18,0.98))] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.32)]"
                    >
                      <p className="text-xs uppercase tracking-[0.32em] text-green-200/56">Rail Failure</p>
                      <h3 className="mt-3 text-4xl font-semibold tracking-[-0.05em]">Collision</h3>
                      <p className="mt-3 text-base leading-7 text-white/68">
                        Two trains crossed the same line. Reset the yard and start routing again.
                      </p>
                      <div className="mt-5 grid grid-cols-2 gap-3 text-left">
                        <div className="rounded-[1.3rem] border border-white/10 bg-white/6 px-4 py-4">
                          <p className="text-xs uppercase tracking-[0.24em] text-green-200/54">Score</p>
                          <p className="mt-2 text-2xl font-semibold">{score}</p>
                        </div>
                        <div className="rounded-[1.3rem] border border-white/10 bg-white/6 px-4 py-4">
                          <p className="text-xs uppercase tracking-[0.24em] text-green-200/54">Delivered</p>
                          <p className="mt-2 text-2xl font-semibold">{delivered}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={restart}
                        onTouchStart={() => undefined}
                        onTouchEnd={() => undefined}
                        className="mt-6 inline-flex min-h-14 min-w-14 items-center justify-center rounded-full bg-[linear-gradient(180deg,#4ade80,#22c55e)] px-8 py-4 text-lg font-semibold text-[#06210f] shadow-[0_0_20px_rgba(74,222,128,0.2)] transition active:scale-95"
                      >
                        Start New Run
                      </button>
                    </motion.div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>

          <aside className="space-y-4 rounded-[2rem] border border-white/10 bg-white/6 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.24)] backdrop-blur-xl">
            <div className="rounded-[1.6rem] border border-white/10 bg-[#0d2132]/76 p-4">
              <p className="text-xs uppercase tracking-[0.28em] text-green-200/54">Status</p>
              <p className="mt-3 text-sm leading-7 text-white/72">{status}</p>
            </div>
            <div className="rounded-[1.6rem] border border-white/10 bg-[#0d2132]/76 p-4">
              <p className="text-xs uppercase tracking-[0.28em] text-green-200/54">Lines</p>
              <div className="mt-4 space-y-3">
                {stationPairs.map((pair) => (
                  <div key={pair.colorKey} className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/5 px-3 py-3">
                    <span className="h-4 w-4 rounded-full" style={{ backgroundColor: colors[pair.colorKey].building, boxShadow: `0 0 18px ${colors[pair.colorKey].glow}` }} />
                    <span className="text-sm text-white/74">{pair.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-[1.6rem] border border-white/10 bg-[#0d2132]/76 p-4">
              <p className="text-xs uppercase tracking-[0.28em] text-green-200/54">Controls</p>
              <ul className="mt-3 space-y-3 text-sm leading-6 text-white/68">
                <li>Tap a junction circle to rotate its outgoing route.</li>
                <li>Guide each train into the station that matches its color.</li>
                <li>The yard speeds up as your delivered score climbs.</li>
              </ul>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={restart}
                onTouchStart={() => undefined}
                onTouchEnd={() => undefined}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-[linear-gradient(180deg,#4ade80,#22c55e)] px-5 py-3 text-sm font-semibold text-[#06210f] transition active:scale-95"
              >
                Restart
              </button>
              <Link href="/" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 bg-white/8 px-5 py-3 text-sm font-semibold text-white transition active:scale-95">
                Back to Hub
              </Link>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
