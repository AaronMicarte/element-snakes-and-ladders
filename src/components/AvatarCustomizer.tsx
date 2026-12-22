import { useEffect, useState } from 'react';
import { Bot, Check, Shuffle, User, X } from 'lucide-react';
import {
  AVATAR_ACCESSORIES,
  AVATAR_ARCHETYPES,
  AVATAR_COLORS,
} from '../game/rules';
import { soundEngine } from '../game/sound';
import type { PlayerConfig } from '../game/types';
import { PlayerAvatar } from './PlayerAvatar';

interface AvatarCustomizerProps {
  open: boolean;
  playerCount: number;
  players: PlayerConfig[];
  onClose: () => void;
  onUpdatePlayer: (index: number, next: PlayerConfig) => void;
  onChangePlayerCount: (count: number) => void;
}

export function AvatarCustomizer({
  open,
  playerCount,
  players,
  onClose,
  onUpdatePlayer,
  onChangePlayerCount,
}: AvatarCustomizerProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (activeIdx >= playerCount) {
      setActiveIdx(Math.max(0, playerCount - 1));
    }
  }, [activeIdx, playerCount]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const current = players[activeIdx];

  const randomizeCurrent = () => {
    soundEngine.playClick();
    const archetype =
      AVATAR_ARCHETYPES[Math.floor(Math.random() * AVATAR_ARCHETYPES.length)].id;
    const accessory =
      AVATAR_ACCESSORIES[Math.floor(Math.random() * AVATAR_ACCESSORIES.length)].id;
    const color =
      AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)].hex;
    onUpdatePlayer(activeIdx, { ...current, archetype, accessory, color });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 26, 30, 0.58)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="customizer-title"
      onClick={onClose}
    >
      <div
        className="animate-panel-enter w-full max-w-2xl rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--surface-panel)',
          color: 'var(--ink)',
          border: '1px solid var(--border-hairline)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
          <div>
            <h2 id="customizer-title" className="font-display text-2xl font-bold tracking-tight">
              Customize players
            </h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--ink-muted)' }}>
              Pick a mascot, enamel color, flair, and optional computer opponent.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Close player customizer"
            className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center cursor-pointer transition-colors hover:opacity-80"
            style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--ink)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Player count selector */}
        <div className="flex items-center justify-between flex-wrap gap-3 py-4">
          <span className="text-sm font-medium" style={{ color: 'var(--ink-muted)' }}>
            Number of players
          </span>
          <div className="flex items-center gap-1.5 p-1 rounded-xl" style={{ backgroundColor: 'var(--surface-muted)' }}>
            {[1, 2, 3, 4].map((count) => {
              const active = count === playerCount;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onChangePlayerCount(count);
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-sm font-bold cursor-pointer transition-colors whitespace-nowrap"
                  style={
                    active
                      ? { backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }
                      : { color: 'var(--ink)' }
                  }
                >
                  {count} {count === 1 ? 'player' : 'players'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Player tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pb-5">
          {players.slice(0, playerCount).map((p, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setActiveIdx(idx);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl cursor-pointer transition-all text-left"
                style={{
                  backgroundColor: active ? 'var(--surface-muted)' : 'transparent',
                  border: active
                    ? '2px solid var(--accent)'
                    : '1px solid var(--border-hairline)',
                }}
              >
                <PlayerAvatar
                  archetype={p.archetype}
                  color={p.color}
                  accessory={p.accessory}
                  size={34}
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{p.name}</div>
                  <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                    {p.isBot ? 'Computer' : `Player ${idx + 1}`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Editor body */}
        <div className="grid md:grid-cols-[200px_1fr] gap-6 pt-2">
          <div className="flex flex-col items-center gap-3 p-4 rounded-2xl" style={{ backgroundColor: 'var(--surface-bg)' }}>
            <PlayerAvatar
              archetype={current.archetype}
              color={current.color}
              accessory={current.accessory}
              size={112}
              label={`${current.name} avatar preview`}
            />
            <div className="w-full">
              <label htmlFor="player-name-input" className="block text-xs font-medium mb-1" style={{ color: 'var(--ink-muted)' }}>
                Display name
              </label>
              <input
                id="player-name-input"
                type="text"
                maxLength={14}
                value={current.name}
                onChange={(e) =>
                  onUpdatePlayer(activeIdx, { ...current, name: e.target.value })
                }
                placeholder={`Player ${activeIdx + 1}`}
                className="w-full px-3 py-2 rounded-lg text-sm font-medium outline-none focus-visible:ring-2"
                style={{
                  backgroundColor: 'var(--surface-panel)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--ink)',
                }}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onUpdatePlayer(activeIdx, { ...current, isBot: !current.isBot });
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors"
              style={{
                backgroundColor: current.isBot ? 'var(--accent)' : 'var(--surface-panel)',
                color: current.isBot ? 'var(--accent-ink)' : 'var(--ink)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              {current.isBot ? <Bot className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
              <span>{current.isBot ? 'Computer player' : 'Human player'}</span>
            </button>
            <button
              type="button"
              onClick={randomizeCurrent}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer hover:opacity-80"
              style={{ color: 'var(--ink-muted)' }}
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Randomize look</span>
            </button>
          </div>

          <div className="space-y-5">
            {/* Mascot picker */}
            <div>
              <h3 className="text-sm font-bold mb-2">Mascot</h3>
              <div className="grid grid-cols-4 gap-2">
                {AVATAR_ARCHETYPES.map((item) => {
                  const selected = current.archetype === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onUpdatePlayer(activeIdx, { ...current, archetype: item.id });
                      }}
                      className="flex flex-col items-center gap-1 p-2 rounded-xl cursor-pointer transition-transform active:scale-95"
                      style={{
                        backgroundColor: selected ? 'var(--surface-muted)' : 'transparent',
                        border: selected
                          ? '2px solid var(--accent)'
                          : '1px solid var(--border-hairline)',
                      }}
                    >
                      <PlayerAvatar
                        archetype={item.id}
                        color={current.color}
                        accessory={current.accessory}
                        size={38}
                        ring={false}
                      />
                      <span className="text-xs font-medium whitespace-nowrap">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color picker */}
            <div>
              <h3 className="text-sm font-bold mb-2">Color</h3>
              <div className="flex flex-wrap gap-2.5">
                {AVATAR_COLORS.map((swatch) => {
                  const selected = current.color === swatch.hex;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      aria-label={`Color ${swatch.label}`}
                      aria-pressed={selected}
                      onClick={() => {
                        soundEngine.playClick();
                        onUpdatePlayer(activeIdx, { ...current, color: swatch.hex });
                      }}
                      className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
                      style={{
                        backgroundColor: swatch.hex,
                        border: selected ? '3px solid var(--ink)' : '2px solid #ffffff',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.16)',
                      }}
                    >
                      {selected && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accessory picker */}
            <div>
              <h3 className="text-sm font-bold mb-2">Accessory</h3>
              <div className="flex flex-wrap gap-2">
                {AVATAR_ACCESSORIES.map((acc) => {
                  const selected = current.accessory === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onUpdatePlayer(activeIdx, { ...current, accessory: acc.id });
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                      style={
                        selected
                          ? { backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }
                          : {
                              backgroundColor: 'var(--surface-bg)',
                              color: 'var(--ink)',
                              border: '1px solid var(--border-hairline)',
                            }
                      }
                    >
                      {acc.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-5 mt-5 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="px-6 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }}
          >
            Save players
          </button>
        </div>
      </div>
    </div>
  );
}
