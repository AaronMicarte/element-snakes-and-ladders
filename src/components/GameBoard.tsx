import { useMemo } from 'react';
import { CATEGORY_META } from '../game/elements';
import {
  BOARD_COLS,
  BOARD_SIZE,
  JUMPS,
  LADDERS,
  SNAKES,
  getBoardSquaresInGridOrder,
  getElementForSquare,
  getTokenOffset,
  isLadderSquare,
  isSnakeSquare,
  squareToPercent,
  squareToXY,
} from '../game/rules';
import type { DifficultyId, ElementInfo, PlayerState } from '../game/types';
import { PlayerAvatar } from './PlayerAvatar';

interface GameBoardProps {
  difficulty: DifficultyId;
  boardElements: ElementInfo[];
  players: PlayerState[];
  currentPlayerIndex: number;
  darkTheme: boolean;
  activeSquare: number | null;
  movingPlayerIndex: number | null;
  hopTick: number;
  highlightedJump: { from: number; to: number; type: 'ladder' | 'snake' } | null;
  showCategoryTints: boolean;
}

/**
 * Generates an organic tapered snake polygon + centerline + head position
 * inside the 100×50 SVG coordinate space.
 */
const SNAKE_CURVE_OVERRIDES: Record<
  number,
  { c1x: number; c1y: number; c2x: number; c2y: number }
> = {
  // 44→26 arches cleanly right-and-over so it never crosses square 36's snake head
  44: { c1x: 49, c1y: 3.5, c2x: 56, c2y: 12.5 },
  // 36→19 bows gracefully left/up away from square 15's head
  36: { c1x: 34, c1y: 15, c2x: 27, c2y: 26 },
  // 15→5 drops cleanly south-west without tangling ladder 9→24
  15: { c1x: 52, c1y: 41, c2x: 49, c2y: 43 },
};

function buildTaperedSnake(from: number, to: number, index: number) {
  const [x1, y1] = squareToXY(from);
  const [x2, y2] = squareToXY(to);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const dir = index % 2 === 0 ? 1 : -1;
  const sway = Math.min(7.2, Math.max(3.6, len * 0.17));

  const override = SNAKE_CURVE_OVERRIDES[from];
  const c1x = override ? override.c1x : x1 + dx * 0.25 + nx * sway * dir;
  const c1y = override ? override.c1y : y1 + dy * 0.25 + ny * sway * dir;
  const c2x = override ? override.c2x : x1 + dx * 0.72 - nx * sway * 0.8 * dir;
  const c2y = override ? override.c2y : y1 + dy * 0.72 - ny * sway * 0.8 * dir;

  const samples = 22;
  const spine: Array<[number, number]> = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const u = 1 - t;
    const px =
      u * u * u * x1 +
      3 * u * u * t * c1x +
      3 * u * t * t * c2x +
      t * t * t * x2;
    const py =
      u * u * u * y1 +
      3 * u * u * t * c1y +
      3 * u * t * t * c2y +
      t * t * t * y2;
    spine.push([px, py]);
  }

  const leftPts: string[] = [];
  const rightPts: string[] = [];
  const diamonds: Array<[number, number, number]> = [];

  for (let i = 0; i <= samples; i++) {
    const prev = spine[Math.max(0, i - 1)];
    const next = spine[Math.min(samples, i + 1)];
    const tx = next[0] - prev[0];
    const ty = next[1] - prev[1];
    const tl = Math.hypot(tx, ty) || 1;
    const pnx = -ty / tl;
    const pny = tx / tl;

    const t = i / samples;
    // Taper smoothly from neck (0.88) down to sharp tail tip (0.12)
    const halfWidth = 0.88 * Math.pow(1 - t, 0.76) + 0.12;
    leftPts.push(
      `${(spine[i][0] + pnx * halfWidth).toFixed(2)},${(spine[i][1] + pny * halfWidth).toFixed(2)}`
    );
    rightPts.unshift(
      `${(spine[i][0] - pnx * halfWidth).toFixed(2)},${(spine[i][1] - pny * halfWidth).toFixed(2)}`
    );

    if (i > 1 && i < samples - 2 && i % 3 === 0) {
      diamonds.push([spine[i][0], spine[i][1], halfWidth * 0.58]);
    }
  }

  const bodyPath = `M ${leftPts.join(' L ')} L ${rightPts.join(' L ')} Z`;
  const spinePath = `M ${x1} ${y1} C ${c1x} ${c1y} ${c2x} ${c2y} ${x2} ${y2}`;
  const headAngle =
    (Math.atan2(spine[0][1] - spine[2][1], spine[0][0] - spine[2][0]) * 180) /
    Math.PI;

  return { bodyPath, spinePath, diamonds, headX: x1, headY: y1, headAngle };
}

export function GameBoard({
  difficulty,
  boardElements,
  players,
  currentPlayerIndex,
  darkTheme,
  activeSquare,
  movingPlayerIndex,
  hopTick,
  highlightedJump,
  showCategoryTints,
}: GameBoardProps) {
  const squares = useMemo(() => getBoardSquaresInGridOrder(), []);

  const slotMap = useMemo(() => {
    const groups = new Map<number, number[]>();
    players.forEach((p, idx) => {
      const list = groups.get(p.position) ?? [];
      list.push(idx);
      groups.set(p.position, list);
    });
    const out = new Map<number, { indexOnSquare: number; total: number }>();
    groups.forEach((list) => {
      list.forEach((playerIdx, posIdx) => {
        out.set(playerIdx, { indexOnSquare: posIdx, total: list.length });
      });
    });
    return out;
  }, [players]);

  const snakeColor = darkTheme ? '#e06c85' : '#a9324b';
  const snakeBelly = darkTheme ? '#f9c2cc' : '#e9b0ba';
  const snakeOutline = darkTheme ? '#1f0e13' : '#571524';
  const ladderRail = darkTheme ? '#dfaa4e' : '#9c6614';
  const ladderOutline = darkTheme ? '#1e1508' : '#543507';
  const shadowColor = darkTheme ? 'rgba(0,0,0,0.42)' : 'rgba(20,36,39,0.22)';

  return (
    <div
      className="relative w-full aspect-[2/1] p-2 sm:p-3 select-none"
      style={{
        backgroundColor: 'var(--board-frame)',
        border: '3px solid var(--board-frame-edge)',
        borderRadius: '10px',
        boxShadow: darkTheme
          ? '0 20px 38px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255,255,255,0.08)'
          : '0 16px 30px rgba(20, 36, 39, 0.24), inset 0 1px 0 rgba(255,255,255,0.12)',
      }}
      data-testid="game-board"
    >
      {/* Subtle printed corner ticks */}
      <span className="hidden sm:block absolute top-1 left-1 w-1.5 h-1.5 rounded-full bg-white/15" aria-hidden="true" />
      <span className="hidden sm:block absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-white/15" aria-hidden="true" />
      <span className="hidden sm:block absolute bottom-1 left-1 w-1.5 h-1.5 rounded-full bg-white/15" aria-hidden="true" />
      <span className="hidden sm:block absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-white/15" aria-hidden="true" />

      <div className="relative w-full h-full">
        {/* 10x5 Crisp Letterpress Grid */}
        <div
          className="grid grid-cols-10 grid-rows-5 w-full h-full gap-[1px]"
          style={{ backgroundColor: 'var(--board-frame-edge)' }}
        >
          {squares.map((num) => {
            const index = num - 1;
            const row = Math.floor(index / BOARD_COLS);
            const col =
              row % 2 === 1
                ? BOARD_COLS - 1 - (index % BOARD_COLS)
                : index % BOARD_COLS;
            const isAlt = (row + col) % 2 === 1;
            const snakeHead = isSnakeSquare(num);
            const ladderBase = isLadderSquare(num);
            const jumpTo = JUMPS[num];
            const isFinish = num === BOARD_SIZE;

            const element = snakeHead
              ? null
              : getElementForSquare(num, difficulty, boardElements);
            const cat = element ? CATEGORY_META[element.category] : null;
            const isActive = activeSquare === num;

            const baseBg = snakeHead
              ? 'var(--surface-hazard)'
              : isAlt
                ? 'var(--surface-tile-b)'
                : 'var(--surface-tile-a)';

            const tintBg =
              !snakeHead && showCategoryTints && cat
                ? darkTheme
                  ? cat.darkTint
                  : cat.lightTint
                : 'transparent';

            const tileLabel = snakeHead
              ? `#${num} · Snake hazard to ${jumpTo}`
              : `#${num} · ${element!.symbol} (${cat!.label})${
                  ladderBase ? ` · Ladder to ${jumpTo}` : ''
                }`;

            return (
              <div
                key={num}
                data-square={num}
                className="relative flex flex-col items-center justify-center overflow-hidden"
                style={{
                  backgroundColor: baseBg,
                  backgroundImage: isFinish
                    ? darkTheme
                      ? 'linear-gradient(135deg, rgba(223,170,78,0.3), rgba(140,201,186,0.16))'
                      : 'linear-gradient(135deg, rgba(223,170,78,0.38), rgba(27,107,69,0.1))'
                    : snakeHead
                      ? 'repeating-linear-gradient(-45deg, transparent, transparent 5px, rgba(169,50,75,0.08) 5px, rgba(169,50,75,0.08) 10px)'
                      : `linear-gradient(${tintBg}, ${tintBg})`,
                  boxShadow: isActive
                    ? 'inset 0 0 0 2.5px var(--accent)'
                    : isFinish
                      ? 'inset 0 0 0 2px var(--ladder)'
                      : undefined,
                }}
                title={tileLabel}
              >
                {/* Square number */}
                <span
                  className="absolute top-[2px] left-[3px] sm:top-[4px] sm:left-[5px] font-mono-num leading-none font-medium"
                  style={{
                    fontSize: 'clamp(0.45rem, 0.9vw, 0.7rem)',
                    color: snakeHead ? 'var(--snake)' : 'var(--ink-muted)',
                  }}
                >
                  {num}
                </span>

                {/* Element symbol (omitted on snake hazard squares) */}
                {!snakeHead && (
                  <span
                    className="font-display font-bold leading-none mt-1"
                    style={{
                      fontSize: 'clamp(0.76rem, 2.25vw, 1.75rem)',
                      color: 'var(--ink)',
                    }}
                  >
                    {element!.symbol}
                  </span>
                )}


                {isFinish && (
                  <span
                    className="absolute bottom-[2px] sm:bottom-[4px] font-mono-num uppercase tracking-wide leading-none font-bold"
                    style={{
                      fontSize: 'clamp(0.32rem, 0.55vw, 0.5rem)',
                      color: darkTheme ? '#f0c675' : '#7b4f0b',
                    }}
                  >
                    Finish
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Hand-inked Brass Ladders & Tapered Snakes Overlay (100×50 exact 2:1) */}
        <svg
          viewBox="0 0 100 50"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Brass Ladders */}
          {LADDERS.map(({ from, to }) => {
            const [x1, y1] = squareToXY(from);
            const [x2, y2] = squareToXY(to);
            const len = Math.hypot(x2 - x1, y2 - y1) || 1;
            const nx = (-(y2 - y1) / len) * 0.94;
            const ny = ((x2 - x1) / len) * 0.94;
            const isHighlighted =
              highlightedJump?.type === 'ladder' &&
              highlightedJump.from === from;
            const rungs: number[] = [];
            for (let t = 0.12; t < 0.92; t += 3.8 / len) {
              rungs.push(t);
            }

            return (
              <g
                key={`lad-${from}-${to}`}
                opacity={isHighlighted ? 1 : 0.66}
              >
                {/* Drop shadow */}
                <g
                  stroke={shadowColor}
                  strokeWidth={isHighlighted ? 1.35 : 1.0}
                  transform="translate(0.32 0.4)"
                >
                  <path
                    d={`M ${x1 + nx} ${y1 + ny} L ${x2 + nx} ${y2 + ny} M ${x1 - nx} ${y1 - ny} L ${x2 - nx} ${y2 - ny}`}
                  />
                </g>
                {/* Dark ink outline */}
                <g stroke={ladderOutline} strokeWidth={isHighlighted ? 1.15 : 0.85}>
                  <path d={`M ${x1 + nx} ${y1 + ny} L ${x2 + nx} ${y2 + ny}`} />
                  <path d={`M ${x1 - nx} ${y1 - ny} L ${x2 - nx} ${y2 - ny}`} />
                  {rungs.map((t) => {
                    const rx = x1 + (x2 - x1) * t;
                    const ry = y1 + (y2 - y1) * t;
                    return (
                      <path
                        key={t}
                        d={`M ${rx + nx} ${ry + ny} L ${rx - nx} ${ry - ny}`}
                        strokeWidth={isHighlighted ? 0.95 : 0.72}
                      />
                    );
                  })}
                </g>
                {/* Warm brass inner fill */}
                <g stroke={ladderRail} strokeWidth={isHighlighted ? 0.72 : 0.52}>
                  <path d={`M ${x1 + nx} ${y1 + ny} L ${x2 + nx} ${y2 + ny}`} />
                  <path d={`M ${x1 - nx} ${y1 - ny} L ${x2 - nx} ${y2 - ny}`} />
                  {rungs.map((t) => {
                    const rx = x1 + (x2 - x1) * t;
                    const ry = y1 + (y2 - y1) * t;
                    return (
                      <path
                        key={t}
                        d={`M ${rx + nx} ${ry + ny} L ${rx - nx} ${ry - ny}`}
                        strokeWidth={isHighlighted ? 0.56 : 0.42}
                      />
                    );
                  })}
                </g>
              </g>
            );
          })}

          {/* Tapered Illustrated Snakes */}
          {SNAKES.map(({ from, to }, idx) => {
            const snake = buildTaperedSnake(from, to, idx);
            const isHighlighted =
              highlightedJump?.type === 'snake' &&
              highlightedJump.from === from;

            return (
              <g
                key={`snk-${from}-${to}`}
                opacity={isHighlighted ? 1 : 0.8}
              >
                {/* Shadow */}
                <path
                  d={snake.bodyPath}
                  fill={shadowColor}
                  transform="translate(0.32 0.44)"
                />
                {/* Tapered inked body */}
                <path
                  d={snake.bodyPath}
                  fill={snakeColor}
                  stroke={snakeOutline}
                  strokeWidth="0.26"
                />
                {/* Subtle diamond dorsal pattern */}
                {snake.diamonds.map(([dx, dy, r], dIdx) => (
                  <circle
                    key={dIdx}
                    cx={dx}
                    cy={dy}
                    r={r}
                    fill={snakeBelly}
                    opacity="0.72"
                  />
                ))}
                {/* Expressive inked head sitting cleanly over hazard square */}
                <g
                  transform={`translate(${snake.headX} ${snake.headY}) rotate(${snake.headAngle})`}
                >
                  {/* Forked tongue */}
                  <path
                    d="M 1.9 0 L 3.3 0 L 4.0 -0.55 M 3.3 0 L 4.0 0.55"
                    stroke={snakeColor}
                    strokeWidth="0.26"
                    fill="none"
                  />
                  {/* Head shape */}
                  <path
                    d="M -1.4 -1.2 C 0.1 -1.8 1.9 -1.2 2.2 0 C 1.9 1.2 0.1 1.8 -1.4 1.2 C -1.8 0.6 -1.8 -0.6 -1.4 -1.2 Z"
                    fill={snakeColor}
                    stroke={snakeOutline}
                    strokeWidth="0.3"
                  />
                  <circle cx="0.65" cy="-0.6" r="0.38" fill="#fbf7ee" />
                  <circle cx="0.65" cy="0.6" r="0.38" fill="#fbf7ee" />
                  <circle cx="0.78" cy="-0.6" r="0.18" fill="#161616" />
                  <circle cx="0.78" cy="0.6" r="0.18" fill="#161616" />
                </g>
              </g>
            );
          })}
        </svg>

        {/* High-contrast Destination Labels rendered cleanly above SVG overlay */}
        <div
          className="grid grid-cols-10 grid-rows-5 absolute inset-0 pointer-events-none z-[15]"
          aria-hidden="true"
        >
          {squares.map((num) => {
            const snakeHead = isSnakeSquare(num);
            const ladderBase = isLadderSquare(num);
            const jumpTo = JUMPS[num];
            return (
              <div key={`lbl-${num}`} className="relative">
                {snakeHead && (
                  <span
                    className="absolute bottom-[2px] sm:bottom-[4px] left-1/2 -translate-x-1/2 font-mono-num font-bold leading-none px-1 py-[1px] rounded-[2px] whitespace-nowrap"
                    style={{
                      fontSize: 'clamp(0.4rem, 0.78vw, 0.62rem)',
                      color: darkTheme ? '#ffd5de' : '#821c33',
                      backgroundColor: darkTheme
                        ? 'rgba(54, 32, 38, 0.94)'
                        : 'rgba(248, 232, 235, 0.94)',
                      border: darkTheme
                        ? '1px solid rgba(224,108,133,0.55)'
                        : '1px solid rgba(169,50,75,0.45)',
                    }}
                  >
                    ↓{jumpTo}
                  </span>
                )}
                {ladderBase && (
                  <span
                    className="absolute top-[2px] right-[2px] sm:top-[4px] sm:right-[4px] font-mono-num font-bold leading-none px-1 py-[1px] rounded-[2px] whitespace-nowrap"
                    style={{
                      fontSize: 'clamp(0.36rem, 0.68vw, 0.56rem)',
                      color: darkTheme ? '#f5cf82' : '#734808',
                      backgroundColor: darkTheme
                        ? 'rgba(24, 40, 43, 0.88)'
                        : 'rgba(250, 247, 240, 0.9)',
                    }}
                  >
                    ↑{jumpTo}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Custom Animated Player Tokens */}
        <div className="absolute inset-0 pointer-events-none z-20">
          {players.map((player, idx) => {
            const [cx, cy] = squareToPercent(player.position);
            const slot = slotMap.get(idx) ?? { indexOnSquare: 0, total: 1 };
            const offset = getTokenOffset(slot.indexOnSquare, slot.total);
            const isCurrent = idx === currentPlayerIndex;
            const isHopping = movingPlayerIndex === idx;
            const clampedX = Math.min(95, Math.max(5, cx + offset.dx * 0.9));
            const clampedY = Math.min(
              91.6,
              Math.max(8.4, cy + offset.dy * 0.95 + (slot.total === 1 ? 1.8 : 0.8))
            );

            return (
              <div
                key={player.config.id}
                className="absolute"
                style={{
                  left: `${clampedX}%`,
                  top: `${clampedY}%`,
                  width: '6.6%',
                  height: '13.2%',
                  transform: 'translate(-50%, -50%)',
                  zIndex: isCurrent ? 30 : 20 + idx,
                  transition: isHopping
                    ? 'left 190ms cubic-bezier(0.22, 1, 0.36, 1), top 190ms cubic-bezier(0.22, 1, 0.36, 1)'
                    : 'left 520ms cubic-bezier(0.22, 1, 0.36, 1), top 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {isCurrent && (
                  <div
                    className="animate-pulse-ring absolute left-1/2 top-1/2 w-[124%] h-[124%] rounded-full"
                    style={{
                      border: `2px solid ${player.config.color}`,
                    }}
                  />
                )}
                <div
                  key={isHopping ? `hop-${hopTick}` : `idle-${player.config.id}`}
                  className={
                    isHopping
                      ? 'animate-token-hop w-full h-full flex items-center justify-center'
                      : isCurrent
                        ? 'animate-token-idle w-full h-full flex items-center justify-center'
                        : 'w-full h-full flex items-center justify-center'
                  }
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    transform: 'translate(-50%, -50%)',
                    filter:
                      player.shields > 0
                        ? 'drop-shadow(0 0 6px rgba(223, 170, 78, 0.95)) drop-shadow(0 2px 3px rgba(10, 26, 30, 0.38))'
                        : 'drop-shadow(0 2.5px 4px rgba(10, 26, 30, 0.38))',
                  }}
                >
                  <div
                    style={{
                      transform: `scale(${offset.scale})`,
                      width: '100%',
                      height: '100%',
                    }}
                  >
                    <PlayerAvatar
                      archetype={player.config.archetype}
                      color={player.config.color}
                      accessory={player.config.accessory}
                      size={44}
                      className="w-full h-full"
                      ring={true}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
