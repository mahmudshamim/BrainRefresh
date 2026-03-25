'use client';

import { motion } from 'framer-motion';

const particles = Array.from({ length: 18 }, (_, index) => ({
  id: index,
  size: 4 + (index % 5) * 2,
  left: `${(index * 17) % 100}%`,
  top: `${(index * 23) % 100}%`,
  duration: 9 + (index % 6),
  delay: index * 0.3,
}));

export function AnimatedBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.2),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(249,115,22,0.16),_transparent_30%),radial-gradient(circle_at_left,_rgba(168,85,247,0.18),_transparent_35%)]" />
      <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(125,211,252,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(125,211,252,0.12)_1px,transparent_1px)] [background-size:3.4rem_3.4rem]" />
      <svg className="absolute inset-0 h-full w-full opacity-25" viewBox="0 0 1200 900" fill="none" aria-hidden="true">
        <path d="M90 180C240 80 320 120 410 210S600 340 740 260s190-10 310 80" stroke="url(#line)" strokeWidth="2" />
        <path d="M120 640c150-90 260-40 360 20s240 40 350-30 220-60 310 20" stroke="url(#line)" strokeWidth="2" />
        <path d="M220 420c70-120 200-160 330-80s260 120 430 10" stroke="url(#line)" strokeWidth="2" />
        <defs>
          <linearGradient id="line" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#22d3ee" />
            <stop offset="0.5" stopColor="#a855f7" />
            <stop offset="1" stopColor="#f97316" />
          </linearGradient>
        </defs>
      </svg>
      {particles.map((particle) => (
        <motion.span
          key={particle.id}
          className="absolute rounded-full bg-cyan-300/70 shadow-[0_0_18px_rgba(34,211,238,0.65)]"
          style={{
            width: particle.size,
            height: particle.size,
            left: particle.left,
            top: particle.top,
          }}
          animate={{
            y: [0, -18, 12, 0],
            x: [0, 8, -12, 0],
            opacity: [0.35, 0.9, 0.4],
            scale: [1, 1.4, 0.85, 1],
          }}
          transition={{
            duration: particle.duration,
            repeat: Number.POSITIVE_INFINITY,
            ease: 'easeInOut',
            delay: particle.delay,
          }}
        />
      ))}
    </div>
  );
}
