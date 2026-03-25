export const STORAGE_KEY = 'brainrefresh-high-scores';

export type HighScoreMap = Record<string, number>;

export function readHighScores(): HighScoreMap {
  if (typeof window === 'undefined') {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as HighScoreMap) : {};
  } catch {
    return {};
  }
}

export function writeHighScores(scores: HighScoreMap) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
}

export function updateHighScore(slug: string, nextScore: number) {
  const currentScores = readHighScores();
  const current = currentScores[slug] ?? 0;
  if (nextScore <= current) {
    return currentScores;
  }

  const updated = { ...currentScores, [slug]: nextScore };
  writeHighScores(updated);
  return updated;
}
