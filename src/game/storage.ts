import { DEFAULT_PLAYERS } from './rules';
import type { PlayerConfig, SavedPreferences } from './types';

const STORAGE_KEY = 'element_snakes_ladders_v3';

export function getDefaultPreferences(): SavedPreferences {
  return {
    playerCount: 2,
    difficulty: 1,
    soundEnabled: true,
    musicEnabled: true,
    theme: 'light',
    players: DEFAULT_PLAYERS.map((p) => ({ ...p })),
    bestScore: 0,
    winsCount: 0,
  };
}

export function loadPreferences(): SavedPreferences {
  const fallback = getDefaultPreferences();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedPreferences>;
    const players: PlayerConfig[] = DEFAULT_PLAYERS.map((def, i) => {
      const saved = Array.isArray(parsed.players) ? parsed.players[i] : undefined;
      if (!saved || typeof saved !== 'object') return { ...def };
      return {
        id: def.id,
        name:
          typeof saved.name === 'string' && saved.name.trim()
            ? saved.name.trim().slice(0, 14)
            : def.name,
        color: typeof saved.color === 'string' ? saved.color : def.color,
        archetype: saved.archetype ?? def.archetype,
        accessory: saved.accessory ?? def.accessory,
        isBot: Boolean(saved.isBot),
      };
    });

    const difficulty =
      parsed.difficulty === 0 ||
      parsed.difficulty === 1 ||
      parsed.difficulty === 2 ||
      parsed.difficulty === 3
        ? parsed.difficulty
        : fallback.difficulty;

    const playerCount =
      typeof parsed.playerCount === 'number' &&
      parsed.playerCount >= 1 &&
      parsed.playerCount <= 4
        ? Math.floor(parsed.playerCount)
        : fallback.playerCount;

    return {
      playerCount,
      difficulty,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : fallback.soundEnabled,
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean'
          ? parsed.musicEnabled
          : fallback.musicEnabled,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      players,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      winsCount: typeof parsed.winsCount === 'number' ? parsed.winsCount : 0,
    };
  } catch {
    return fallback;
  }
}

export function savePreferences(prefs: SavedPreferences): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}
