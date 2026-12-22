import { ELEMENTS } from './elements';
import type {
  AvatarAccessory,
  AvatarArchetype,
  DifficultyId,
  ElementInfo,
  LevelConfig,
  PlayerConfig,
} from './types';

export const BOARD_COLS = 10;
export const BOARD_ROWS = 5;
export const BOARD_SIZE = BOARD_COLS * BOARD_ROWS; // 50 squares

export const JUMPS: Record<number, number> = {
  // Ladders (up)
  3: 18,
  9: 24,
  17: 34,
  22: 39,
  30: 46,
  // Snakes (down) — pure hazard squares (no element quiz!)
  15: 5,
  27: 11,
  36: 19,
  44: 26,
  49: 32,
};

export const LADDERS = Object.entries(JUMPS)
  .map(([from, to]) => ({ from: Number(from), to }))
  .filter((j) => j.to > j.from);

export const SNAKES = Object.entries(JUMPS)
  .map(([from, to]) => ({ from: Number(from), to }))
  .filter((j) => j.to < j.from);

export function isSnakeSquare(square: number): boolean {
  const dest = JUMPS[square];
  return dest !== undefined && dest < square;
}

export function isLadderSquare(square: number): boolean {
  const dest = JUMPS[square];
  return dest !== undefined && dest > square;
}

export const LEVELS: Record<DifficultyId, LevelConfig> = {
  0: {
    id: 0,
    label: 'Easy',
    shortLabel: 'Easy',
    poolSize: 20,
    timerSeconds: 15,
    multipleChoice: true,
    hintsEnabled: true,
    revealAnswerOnWrong: true,
    description: 'Elements 1–20 · Multiple choice · 15s',
    pointsPerCorrect: 100,
  },
  1: {
    id: 1,
    label: 'Medium',
    shortLabel: 'Medium',
    poolSize: 40,
    timerSeconds: 12,
    multipleChoice: false,
    hintsEnabled: true,
    revealAnswerOnWrong: true,
    description: 'Elements 1–40 · Type the name · 12s',
    pointsPerCorrect: 150,
  },
  2: {
    id: 2,
    label: 'Hard',
    shortLabel: 'Hard',
    poolSize: 100,
    timerSeconds: 12,
    multipleChoice: false,
    hintsEnabled: true,
    revealAnswerOnWrong: true,
    description: 'All 100 elements · Type the name · 12s',
    pointsPerCorrect: 250,
  },
  3: {
    id: 3,
    label: 'Extreme',
    shortLabel: 'Extreme',
    poolSize: 100,
    timerSeconds: 10,
    multipleChoice: false,
    hintsEnabled: false,
    revealAnswerOnWrong: false,
    description: 'All 100 · No hints · No answer reveal · 10s',
    pointsPerCorrect: 350,
  },
};

export const DIFFICULTY_IDS: DifficultyId[] = [0, 1, 2, 3];

export const AVATAR_COLORS = [
  { id: 'crimson', label: 'Crimson', hex: '#c8344d' },
  { id: 'cobalt', label: 'Cobalt', hex: '#2356b5' },
  { id: 'emerald', label: 'Emerald', hex: '#147a4e' },
  { id: 'plum', label: 'Plum', hex: '#7634ad' },
  { id: 'amber', label: 'Amber', hex: '#b86d14' },
  { id: 'teal', label: 'Teal', hex: '#0e6f78' },
] as const;

export const AVATAR_ARCHETYPES: Array<{
  id: AvatarArchetype;
  label: string;
}> = [
  { id: 'flask', label: 'Flask' },
  { id: 'atom', label: 'Atom' },
  { id: 'owl', label: 'Lab Owl' },
  { id: 'beaker', label: 'Beaker' },
  { id: 'crystal', label: 'Crystal' },
  { id: 'magnet', label: 'Magnet' },
  { id: 'molecule', label: 'Molecule' },
  { id: 'flame', label: 'Burner' },
];

export const AVATAR_ACCESSORIES: Array<{
  id: AvatarAccessory;
  label: string;
}> = [
  { id: 'none', label: 'None' },
  { id: 'goggles', label: 'Goggles' },
  { id: 'crown', label: 'Crown' },
  { id: 'bowtie', label: 'Bow tie' },
  { id: 'cap', label: 'Grad cap' },
  { id: 'halo', label: 'Halo' },
  { id: 'leaf', label: 'Leaf' },
];

export const DEFAULT_PLAYERS: PlayerConfig[] = [
  {
    id: 'p1',
    name: 'Red',
    color: '#c8344d',
    archetype: 'flask',
    accessory: 'goggles',
    isBot: false,
  },
  {
    id: 'p2',
    name: 'Blue',
    color: '#2356b5',
    archetype: 'atom',
    accessory: 'none',
    isBot: false,
  },
  {
    id: 'p3',
    name: 'Green',
    color: '#147a4e',
    archetype: 'owl',
    accessory: 'cap',
    isBot: false,
  },
  {
    id: 'p4',
    name: 'Purple',
    color: '#7634ad',
    archetype: 'crystal',
    accessory: 'crown',
    isBot: false,
  },
];

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Builds a fresh randomized 50-element board array from the chosen difficulty pool.
 * Prevents immediate duplicate neighbors across pool boundaries.
 */
export function generateBoardElements(
  difficulty: DifficultyId,
  rng: () => number = Math.random
): ElementInfo[] {
  const poolSize = LEVELS[difficulty].poolSize;
  const pool = ELEMENTS.slice(0, Math.min(poolSize, ELEMENTS.length));
  const result: ElementInfo[] = [];

  while (result.length < BOARD_SIZE) {
    const batch = shuffleArray(pool, rng);
    if (
      result.length > 0 &&
      batch.length > 1 &&
      batch[0].number === result[result.length - 1].number
    ) {
      [batch[0], batch[1]] = [batch[1], batch[0]];
    }
    for (const el of batch) {
      if (result.length >= BOARD_SIZE) break;
      result.push(el);
    }
  }
  return result;
}

/**
 * Returns [x, y] coordinates inside a 100×50 SVG coordinate space (10 cols × 5 rows).
 * Square 1 is bottom-left; rows alternate direction (serpentine).
 */
export function squareToXY(square: number): [number, number] {
  if (square <= 0) {
    return [5, 45];
  }
  const clamped = Math.min(BOARD_SIZE, Math.max(1, square));
  const index = clamped - 1;
  const row = Math.floor(index / BOARD_COLS);
  const col =
    row % 2 === 1 ? BOARD_COLS - 1 - (index % BOARD_COLS) : index % BOARD_COLS;
  return [col * 10 + 5, (BOARD_ROWS - 1 - row) * 10 + 5];
}

/**
 * Returns [xPercent, yPercent] CSS positioning percentages (0–100) for a 10×5 grid.
 */
export function squareToPercent(square: number): [number, number] {
  const [x, y] = squareToXY(square);
  return [x, (y / (BOARD_ROWS * 10)) * 100];
}

/**
 * Returns all 50 square numbers in visual top-to-bottom, left-to-right grid order.
 */
export function getBoardSquaresInGridOrder(): number[] {
  const squares: number[] = [];
  for (let row = BOARD_ROWS - 1; row >= 0; row--) {
    for (let col = 0; col < BOARD_COLS; col++) {
      const n =
        row * BOARD_COLS + (row % 2 === 1 ? BOARD_COLS - 1 - col : col) + 1;
      squares.push(n);
    }
  }
  return squares;
}

/**
 * Returns the step-by-step squares visited when rolling from `from` to `to`.
 */
export function buildMovePath(from: number, to: number): number[] {
  if (to <= from) return [];
  const path: number[] = [];
  for (let s = from + 1; s <= Math.min(BOARD_SIZE, to); s++) {
    path.push(s);
  }
  return path;
}

/**
 * Returns the full hop sequence for a roll, bouncing backward from BOARD_SIZE
 * when the roll goes past the final square (e.g. 48 + 5 -> [49, 50, 49, 48, 47]).
 */
export function buildBouncePath(from: number, dieValue: number): number[] {
  const next = from + dieValue;
  if (next <= BOARD_SIZE) {
    return buildMovePath(from, next);
  }
  const path: number[] = [];
  for (let s = from + 1; s <= BOARD_SIZE; s++) {
    path.push(s);
  }
  const bounce = next - BOARD_SIZE;
  const target = Math.max(1, BOARD_SIZE - bounce);
  for (let s = BOARD_SIZE - 1; s >= target; s--) {
    path.push(s);
  }
  return path;
}

export function getElementForSquare(
  square: number,
  difficulty: DifficultyId,
  boardElements?: ElementInfo[]
): ElementInfo {
  const clamped = Math.min(BOARD_SIZE, Math.max(1, square));
  if (boardElements && boardElements[clamped - 1]) {
    return boardElements[clamped - 1];
  }
  const poolSize = LEVELS[difficulty].poolSize;
  const index = ((clamped - 1) % poolSize + poolSize) % poolSize;
  return ELEMENTS[index];
}

export function isCorrectElementAnswer(
  rawInput: string,
  target: ElementInfo
): boolean {
  const cleaned = rawInput.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cleaned) return false;
  if (cleaned === target.name.toLowerCase()) return true;
  if (target.alt && cleaned === target.alt.toLowerCase()) return true;
  return false;
}

export function levenshteinDistance(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 0;
  if (s.length === 0) return t.length;
  if (t.length === 0) return s.length;

  const prev = new Array<number>(t.length + 1);
  const curr = new Array<number>(t.length + 1);
  for (let j = 0; j <= t.length; j++) prev[j] = j;

  for (let i = 1; i <= s.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        curr[j - 1] + 1,
        prev[j] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= t.length; j++) prev[j] = curr[j];
  }
  return prev[t.length];
}

export function isCloseSpelling(
  rawInput: string,
  target: ElementInfo
): boolean {
  const cleaned = rawInput.trim().toLowerCase();
  if (cleaned.length < 3 || isCorrectElementAnswer(cleaned, target)) {
    return false;
  }
  const distName = levenshteinDistance(cleaned, target.name);
  const distAlt = target.alt
    ? levenshteinDistance(cleaned, target.alt)
    : Infinity;
  return Math.min(distName, distAlt) <= 2;
}

export function generateChoices(
  target: ElementInfo,
  poolSize: number,
  rng: () => number = Math.random
): string[] {
  const choices = new Set<string>([target.name]);
  const maxPool = Math.min(poolSize, ELEMENTS.length);
  let guard = 0;
  while (choices.size < 4 && guard < 100) {
    guard++;
    const pick = ELEMENTS[Math.floor(rng() * maxPool)].name;
    choices.add(pick);
  }
  return Array.from(choices).sort((a, b) => a.localeCompare(b));
}

export function calculateTurnPoints(
  difficulty: DifficultyId,
  timeLeft: number,
  totalTime: number,
  nextStreak: number,
  hintUsed: boolean
): number {
  const base = LEVELS[difficulty].pointsPerCorrect;
  const speedRatio =
    totalTime > 0 ? Math.max(0, Math.min(1, timeLeft / totalTime)) : 0;
  const speedBonus = Math.round(speedRatio * 50);
  const streakBonus = Math.min(4, Math.max(0, nextStreak - 1)) * 25;
  const hintPenalty = hintUsed ? Math.round(base * 0.25) : 0;
  return Math.max(25, base + speedBonus + streakBonus - hintPenalty);
}

export function resolveRoll(
  from: number,
  dieValue: number
): { target: number; overshoot: boolean } {
  const next = from + dieValue;
  if (next > BOARD_SIZE) {
    const bounce = next - BOARD_SIZE;
    return { target: Math.max(1, BOARD_SIZE - bounce), overshoot: true };
  }
  return { target: next, overshoot: false };
}

export function getJumpDestination(square: number): number | null {
  return JUMPS[square] ?? null;
}

export function getTokenOffset(
  indexOnSquare: number,
  totalOnSquare: number
): { dx: number; dy: number; scale: number } {
  if (totalOnSquare <= 1) return { dx: 0, dy: 0, scale: 1 };
  if (totalOnSquare === 2) {
    return {
      dx: indexOnSquare === 0 ? -1.9 : 1.9,
      dy: indexOnSquare === 0 ? -1.8 : 1.8,
      scale: 0.84,
    };
  }
  if (totalOnSquare === 3) {
    const pts = [
      { dx: -2.0, dy: -2.8 },
      { dx: 2.0, dy: -2.8 },
      { dx: 0, dy: 3.2 },
    ];
    return { ...pts[indexOnSquare % 3], scale: 0.78 };
  }
  const pts = [
    { dx: -2.1, dy: -3.2 },
    { dx: 2.1, dy: -3.2 },
    { dx: -2.1, dy: 3.2 },
    { dx: 2.1, dy: 3.2 },
  ];
  return { ...pts[indexOnSquare % 4], scale: 0.74 };
}

export function formatTimeLeft(seconds: number): string {
  return `${Math.max(0, Math.ceil(seconds))}s`;
}

export function getBotAccuracy(difficulty: DifficultyId): number {
  if (difficulty === 0) return 0.78;
  if (difficulty === 1) return 0.68;
  if (difficulty === 2) return 0.56;
  return 0.45;
}
