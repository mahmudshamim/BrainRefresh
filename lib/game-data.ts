export type GameCategory = 'MEMORY' | 'MATH' | 'ATTENTION' | 'SPEED' | 'LANGUAGE' | 'VISION';

export type GameDefinition = {
  slug: string;
  name: string;
  category: GameCategory;
  color: string;
  accent: string;
  difficulty: number;
  icon: 'brain' | 'calculator' | 'train' | 'palette' | 'lightning' | 'number' | 'text' | 'eye';
  blurb: string;
  preview: {
    label: string;
    values: string[];
  };
};

export const games: GameDefinition[] = [
  {
    slug: 'mind-grid',
    name: 'MindGrid',
    category: 'MEMORY',
    color: '#a855f7',
    accent: '#e879f9',
    difficulty: 4,
    icon: 'brain',
    blurb: 'Memorize shifting tile paths before the board wipes clean.',
    preview: { label: 'Pattern', values: ['01', '10', '11', '00'] },
  },
  {
    slug: 'think-fast',
    name: 'ThinkFast',
    category: 'MATH',
    color: '#38bdf8',
    accent: '#67e8f9',
    difficulty: 3,
    icon: 'calculator',
    blurb: 'Solve lightning arithmetic chains before the timer expires.',
    preview: { label: 'Solve', values: ['8+7', 'x2', '-5', '=25'] },
  },
  {
    slug: 'focus-track',
    name: 'FocusTrack',
    category: 'ATTENTION',
    color: '#22c55e',
    accent: '#86efac',
    difficulty: 4,
    icon: 'train',
    blurb: 'Stay locked on the target car while decoys crisscross the board.',
    preview: { label: 'Track', values: ['A1', 'B3', 'C2', 'B1'] },
  },
  {
    slug: 'color-blind',
    name: 'ColorBlind',
    category: 'ATTENTION',
    color: '#f472b6',
    accent: '#facc15',
    difficulty: 3,
    icon: 'palette',
    blurb: 'Pick the ink color, not the word, as the palette keeps mutating.',
    preview: { label: 'Hue', values: ['RED', 'BLUE', 'GREEN', 'GOLD'] },
  },
  {
    slug: 'quick-tap',
    name: 'QuickTap',
    category: 'SPEED',
    color: '#ef4444',
    accent: '#fb7185',
    difficulty: 2,
    icon: 'lightning',
    blurb: 'React instantly to flashes and dodge the fake-outs.',
    preview: { label: 'Pulse', values: ['TAP', 'WAIT', 'TAP', 'GO'] },
  },
  {
    slug: 'mem-digit',
    name: 'MemDigit',
    category: 'MEMORY',
    color: '#eab308',
    accent: '#fde047',
    difficulty: 5,
    icon: 'number',
    blurb: 'Hold longer digit chains in working memory and recall them cold.',
    preview: { label: 'Digits', values: ['4', '8', '1', '9'] },
  },
  {
    slug: 'word-spark',
    name: 'WordSpark',
    category: 'LANGUAGE',
    color: '#14b8a6',
    accent: '#5eead4',
    difficulty: 3,
    icon: 'text',
    blurb: 'Build fast word ladders from sizzling prompt fragments.',
    preview: { label: 'Spark', values: ['BR', 'AIN', 'FRE', 'SH'] },
  },
  {
    slug: 'sharp-eye',
    name: 'SharpEye',
    category: 'VISION',
    color: '#f97316',
    accent: '#fdba74',
    difficulty: 4,
    icon: 'eye',
    blurb: 'Spot micro-differences in dense visual fields before time runs out.',
    preview: { label: 'Scan', values: ['<>', '><', '<<', '>>'] },
  },
];

export const gameMap = Object.fromEntries(games.map((game) => [game.slug, game])) as Record<string, GameDefinition>;
