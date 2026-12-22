import { useState } from 'react';
import { Eye, EyeOff, RotateCcw, Trophy } from 'lucide-react';
import { CATEGORY_META } from '../game/elements';
import { LEVELS } from '../game/rules';
import type { DifficultyId, PlayerState } from '../game/types';
import { ConfettiLayer } from './ConfettiLayer';
import { PlayerAvatar } from './PlayerAvatar';

interface VictoryScreenProps {
  difficulty: DifficultyId;
  players: PlayerState[];
  winnerIndex: number;
  totalTurns: number;
  onPlayAgain: () => void;
  onBackToTitle: () => void;
}

export function VictoryScreen({
  difficulty,
  players,
  winnerIndex,
  totalTurns,
  onPlayAgain,
  onBackToTitle,
}: VictoryScreenProps) {
  const level = LEVELS[difficulty];
  const [revealNames, setRevealNames] = useState(level.revealAnswerOnWrong);

  const winner = players[winnerIndex] ?? players[0];
  const ranked = [...players]
    .map((p, idx) => ({ p, idx }))
    .sort((a, b) => b.p.position - a.p.position || b.p.score - a.p.score);

  const totalAttempts = winner.correctCount + winner.wrongCount;
  const accuracy =
    totalAttempts > 0
      ? Math.round((winner.correctCount / totalAttempts) * 100)
      : 100;

  const anyMissed = players.some((p) => p.missed.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      style={{ backgroundColor: 'rgba(12, 22, 24, 0.64)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-heading"
    >
      <ConfettiLayer />
      <div
        className="relative z-50 animate-pop-in w-full max-w-2xl rounded-[10px] p-6 sm:p-7 max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--surface-panel)',
          color: 'var(--ink)',
          border: '2px solid var(--board-frame-edge)',
          boxShadow: '0 22px 48px rgba(0,0,0,0.34)',
        }}
      >
        {/* Winner Spotlight */}
        <div
          className="flex flex-col items-center text-center pb-5 border-b"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="relative mb-3">
            <PlayerAvatar
              archetype={winner.config.archetype}
              color={winner.config.color}
              accessory={winner.config.accessory}
              size={84}
              label={`${winner.config.name} wins`}
            />
            <span
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: 'var(--ladder)',
                color: '#fff',
                border: '2px solid var(--surface-panel)',
              }}
            >
              <Trophy className="w-4 h-4" />
            </span>
          </div>
          <h2
            id="victory-heading"
            className="font-display text-3xl font-bold tracking-tight"
          >
            {winner.config.name} wins
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--ink-muted)' }}>
            {level.label} mode · Square 50 · {winner.score} points
          </p>

          {/* 3 Mastery Stat Readouts */}
          <div
            className="grid grid-cols-3 divide-x w-full max-w-md mt-5 border rounded-[6px]"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--surface-tile-a)',
            }}
          >
            <div className="py-2.5 px-3">
              <div className="font-mono-num text-2xl font-bold">
                {totalTurns}
              </div>
              <div
                className="text-xs mt-0.5"
                style={{ color: 'var(--ink-muted)' }}
              >
                Turns
              </div>
            </div>
            <div className="py-2.5 px-3">
              <div className="font-mono-num text-2xl font-bold">
                {accuracy}%
              </div>
              <div
                className="text-xs mt-0.5"
                style={{ color: 'var(--ink-muted)' }}
              >
                Accuracy
              </div>
            </div>
            <div className="py-2.5 px-3">
              <div className="font-mono-num text-2xl font-bold">
                {winner.bestStreak}
              </div>
              <div
                className="text-xs mt-0.5"
                style={{ color: 'var(--ink-muted)' }}
              >
                Best streak
              </div>
            </div>
          </div>
        </div>

        {/* Final Standings */}
        <div
          className="py-5 border-b"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h3 className="text-sm font-bold mb-3">Final standings</h3>
          <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
            {ranked.map(({ p }, rankIdx) => (
              <div
                key={p.config.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="font-mono-num text-sm font-bold w-5"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    {rankIdx + 1}.
                  </span>
                  <PlayerAvatar
                    archetype={p.config.archetype}
                    color={p.config.color}
                    accessory={p.config.accessory}
                    size={30}
                    ring={false}
                  />
                  <span className="font-bold text-sm truncate">
                    {p.config.name}
                  </span>
                </div>
                <div
                  className="font-mono-num text-xs sm:text-sm whitespace-nowrap"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  Sq {p.position}/50 ·{' '}
                  <strong style={{ color: 'var(--ink)' }}>{p.score} pts</strong>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Missed Elements Review */}
        <div className="py-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h3 className="text-sm font-bold">Missed elements</h3>
            {anyMissed && !level.revealAnswerOnWrong && (
              <button
                type="button"
                onClick={() => setRevealNames((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer hover:underline"
                style={{ color: 'var(--ink-muted)' }}
              >
                {revealNames ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Hide answers</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Reveal answers</span>
                  </>
                )}
              </button>
            )}
          </div>
          <div className="space-y-4">
            {players.map((p) => (
              <div key={p.config.id}>
                <div className="flex items-center gap-2 mb-1.5">
                  <PlayerAvatar
                    archetype={p.config.archetype}
                    color={p.config.color}
                    accessory={p.config.accessory}
                    size={22}
                    ring={false}
                  />
                  <span className="text-sm font-bold">{p.config.name}</span>
                  <span
                    className="text-xs"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    ·{' '}
                    {p.missed.length === 0
                      ? 'None missed'
                      : `${p.missed.length} missed`}
                  </span>
                </div>
                {p.missed.length > 0 && (
                  <div className="grid sm:grid-cols-2 gap-2 pl-7">
                    {p.missed.map((el) => (
                      <div
                        key={el.number}
                        className="flex items-start gap-2.5 text-xs py-2 px-2.5 rounded-[4px]"
                        style={{
                          backgroundColor: 'var(--surface-tile-a)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        <span
                          className="font-mono-num font-semibold w-6 text-right pt-0.5"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          {el.number}
                        </span>
                        <span className="font-display font-bold text-sm w-7">
                          {el.symbol}
                        </span>
                        <div className="min-w-0">
                          {revealNames ? (
                            <>
                              <div className="font-bold truncate">{el.name}</div>
                              <div
                                className="leading-snug"
                                style={{ color: 'var(--ink-muted)' }}
                              >
                                {CATEGORY_META[el.category].label} · {el.clue}
                              </div>
                            </>
                          ) : (
                            <div
                              className="italic pt-0.5"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              Name hidden
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div
          className="flex items-center justify-end gap-3 pt-4 border-t"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <button
            type="button"
            onClick={onBackToTitle}
            className="btn-flat px-4 py-2.5 rounded-[6px] text-sm font-bold cursor-pointer"
          >
            Title screen
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="btn-press inline-flex items-center gap-2 px-6 py-2.5 rounded-[6px] text-sm font-bold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play again</span>
          </button>
        </div>
      </div>
    </div>
  );
}
