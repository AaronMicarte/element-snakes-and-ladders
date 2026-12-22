export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type TurnStage =
  | 'ready'
  | 'rolling'
  | 'moving'
  | 'quiz'
  | 'feedback'
  | 'jumping';

export type DifficultyId = 0 | 1 | 2 | 3;

export type ElementCategory =
  | 'nonmetal'
  | 'noble'
  | 'alkali'
  | 'alkaline'
  | 'metalloid'
  | 'halogen'
  | 'post-transition'
  | 'transition'
  | 'lanthanide'
  | 'actinide';

export interface ElementInfo {
  number: number;
  symbol: string;
  name: string;
  alt?: string;
  category: ElementCategory;
  clue: string;
}

export interface LevelConfig {
  id: DifficultyId;
  label: string;
  shortLabel: string;
  poolSize: number;
  timerSeconds: number;
  multipleChoice: boolean;
  hintsEnabled: boolean;
  revealAnswerOnWrong: boolean;
  description: string;
  pointsPerCorrect: number;
}

export type AvatarArchetype =
  | 'flask'
  | 'atom'
  | 'owl'
  | 'beaker'
  | 'crystal'
  | 'magnet'
  | 'molecule'
  | 'flame';

export type AvatarAccessory =
  | 'none'
  | 'goggles'
  | 'crown'
  | 'bowtie'
  | 'cap'
  | 'halo'
  | 'leaf';

export interface PlayerConfig {
  id: string;
  name: string;
  color: string;
  archetype: AvatarArchetype;
  accessory: AvatarAccessory;
  isBot?: boolean;
}

export interface PlayerState {
  config: PlayerConfig;
  position: number;
  score: number;
  streak: number;
  bestStreak: number;
  shields: number;
  correctCount: number;
  wrongCount: number;
  laddersClimbed: number;
  snakesHit: number;
  missed: ElementInfo[];
}

export interface QuizState {
  element: ElementInfo;
  square: number;
  fromSquare: number;
  rolledSix: boolean;
  options: string[];
  totalTime: number;
  startedAt: number;
  hintUsed: boolean;
  revealedHint: string | null;
}

export interface FeedbackState {
  kind:
    | 'correct'
    | 'wrong'
    | 'timeout'
    | 'overshoot'
    | 'ladder'
    | 'snake'
    | 'shield'
    | 'bonus'
    | 'win';
  title: string;
  detail: string;
  element?: ElementInfo;
  pointsDelta?: number;
  closeMatch?: boolean;
  fromSquare?: number;
  toSquare?: number;
}

export interface ActivityEntry {
  id: number;
  playerName: string;
  playerColor: string;
  text: string;
  kind: 'neutral' | 'good' | 'bad' | 'jump';
}

export interface SavedPreferences {
  playerCount: number;
  difficulty: DifficultyId;
  soundEnabled: boolean;
  musicEnabled: boolean;
  theme: 'light' | 'dark';
  players: PlayerConfig[];
  bestScore: number;
  winsCount: number;
}
