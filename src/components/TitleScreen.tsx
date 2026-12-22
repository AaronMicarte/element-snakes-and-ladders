import { useState } from 'react';
import { Play, Users } from 'lucide-react';
import { DIFFICULTY_IDS, LEVELS } from '../game/rules';
import { soundEngine } from '../game/sound';
import type { DifficultyId, PlayerConfig } from '../game/types';
import { PlayerAvatar } from './PlayerAvatar';

const TITLE_BG_PATH = '/src/assets/images/title_bg_1797838146744.jpg';

interface TitleScreenProps {
  playerCount: number;
  players: PlayerConfig[];
  difficulty: DifficultyId;
  bestScore: number;
  winsCount: number;
  onStart: () => void;
  onChangeDifficulty: (d: DifficultyId) => void;
  onOpenCustomizer: () => void;
}

export function TitleScreen({
  playerCount,
  players,
  difficulty,
  bestScore,
  winsCount,
  onStart,
  onChangeDifficulty,
  onOpenCustomizer,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between"
      style={{
        backgroundColor: '#dfe9e6',
        color: '#1a2d30',
      }}
      aria-label="Element Snakes and Ladders title screen"
    >
      {/* Full-bleed illustrated gouache key-art backdrop */}
      {!imgFailed ? (
        <img
          src={TITLE_BG_PATH}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-right select-none pointer-events-none"
        />
      ) : (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 82% 28%, rgba(183,121,31,0.16), transparent 45%), radial-gradient(circle at 18% 82%, rgba(190,58,86,0.12), transparent 45%), #dfe9e6',
          }}
        />
      )}

      {/* Legibility scrim on narrow viewports */}
      <div
        className="absolute inset-0 pointer-events-none lg:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(223,233,230,0.92) 0%, rgba(223,233,230,0.82) 70%, rgba(223,233,230,0.92) 100%)',
        }}
      />

      {/* Main focal lockup in calm left/center negative space */}
      <div className="relative z-10 flex-1 flex items-center px-6 sm:px-12 lg:px-20 py-10">
        <div className="max-w-xl w-full">
          {/* Iconic animated periodic tiles cluster */}
          <div className="flex items-center gap-3 mb-7" aria-hidden="true">
            {[
              { n: '16', s: 'S', rot: '-4deg', delay: '0s', bg: '#faf7f0' },
              { n: '7', s: 'N', rot: '2.5deg', delay: '0.6s', bg: '#eaf1ec' },
              { n: '19', s: 'K', rot: '-2deg', delay: '1.2s', bg: '#f6eedb' },
            ].map((tile) => (
              <div
                key={tile.s}
                className="animate-float-tile relative w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-[6px] flex items-center justify-center"
                style={
                  {
                    backgroundColor: tile.bg,
                    border: '2px solid #1a2d30',
                    boxShadow: '0 4px 0 #1a2d30, 0 10px 18px rgba(26, 45, 48, 0.14)',
                    '--tile-rot': tile.rot,
                    animationDelay: tile.delay,
                  } as React.CSSProperties
                }
              >
                <span className="font-mono-num text-[11px] font-semibold absolute top-1.5 left-2 text-[#4b5f61]">
                  {tile.n}
                </span>
                <span className="font-display text-3xl sm:text-4xl font-bold text-[#1a2d30] mt-1">
                  {tile.s}
                </span>
              </div>
            ))}
          </div>

          {/* Editorial Title Lockup */}
          <h1
            className="font-display font-bold tracking-tight leading-[1.03] text-[#1a2d30]"
            style={{
              fontSize: 'clamp(2.5rem, 5.2vw, 4.1rem)',
              textWrap: 'balance',
            }}
          >
            Element Snakes and Ladders
          </h1>

          <p className="mt-4 text-base sm:text-lg text-[#2e484c] max-w-[42ch] leading-relaxed">
            Fifty shuffled squares. Climb brass ladders, drop straight down snake hazards, and earn shields with three right in a row.
          </p>

          {/* Difficulty segmented selector (Easy / Medium / Hard / Extreme) */}
          <div className="mt-7">
            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[8px]"
              style={{
                backgroundColor: 'rgba(26, 45, 48, 0.08)',
                border: '1px solid rgba(26, 45, 48, 0.16)',
              }}
            >
              {DIFFICULTY_IDS.map((id) => {
                const lvl = LEVELS[id];
                const active = difficulty === id;
                const isExtreme = id === 3;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeDifficulty(id);
                    }}
                    className="px-3.5 py-2 rounded-[6px] text-sm font-bold cursor-pointer transition-colors whitespace-nowrap"
                    style={
                      active
                        ? {
                            backgroundColor: isExtreme ? '#a9324b' : '#1a3d42',
                            color: '#f7f4ec',
                          }
                        : { color: isExtreme ? '#8a2339' : '#1a2d30' }
                    }
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#3b5256] mt-2 font-medium">
              {LEVELS[difficulty].description}
            </p>
          </div>

          {/* Player roster strip */}
          <div className="mt-6 flex items-center flex-wrap gap-3">
            <div className="flex items-center -space-x-2">
              {players.slice(0, playerCount).map((p) => (
                <div
                  key={p.id}
                  className="rounded-full"
                  style={{ filter: 'drop-shadow(0 3px 6px rgba(18,52,59,0.22))' }}
                  title={p.name}
                >
                  <PlayerAvatar
                    archetype={p.archetype}
                    color={p.color}
                    accessory={p.accessory}
                    size={42}
                    ring={true}
                  />
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenCustomizer();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[6px] text-sm font-bold cursor-pointer transition-colors hover:bg-[#faf7f0]"
              style={{
                backgroundColor: 'rgba(245, 242, 234, 0.92)',
                color: '#1a2d30',
                border: '1.5px solid rgba(26, 45, 48, 0.3)',
                boxShadow: '0 2px 0 rgba(26, 45, 48, 0.16)',
              }}
            >
              <Users className="w-4 h-4" />
              <span>Customize players ({playerCount})</span>
            </button>
          </div>

          {/* Primary Start Action */}
          <div className="mt-8 flex items-center flex-wrap gap-5">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-[6px] text-lg font-bold cursor-pointer transition-transform hover:brightness-110 active:translate-y-[2px]"
              style={{
                backgroundColor: '#1a3d42',
                color: '#f7f4ec',
                border: '1.5px solid #0f2528',
                boxShadow: '0 4px 0 #0f2528, 0 10px 22px rgba(15, 37, 40, 0.24)',
              }}
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Play game</span>
            </button>

            {(bestScore > 0 || winsCount > 0) && (
              <div className="text-sm text-[#35565c] font-mono-num">
                Best {bestScore} · {winsCount} {winsCount === 1 ? 'win' : 'wins'}
              </div>
            )}
          </div>

          {/* Flat borderless control hint in calm negative space */}
          <p className="mt-6 text-xs text-[#3b5d63] font-medium">
            Space Roll · 1–4 Choose · B Music · M SFX · Esc Pause
          </p>
        </div>
      </div>
    </section>
  );
}
