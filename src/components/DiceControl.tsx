interface DieFaceProps {
  value: number;
  rolling: boolean;
  rollCount: number;
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

export function DieFace({ value, rolling, rollCount }: DieFaceProps) {
  const safeVal = Math.min(6, Math.max(1, value));
  const pips = PIP_POSITIONS[safeVal] ?? PIP_POSITIONS[1];

  return (
    <div
      key={rollCount}
      className={rolling ? 'animate-dice-tumble shrink-0' : 'shrink-0'}
      aria-hidden="true"
    >
      <svg
        width="64"
        height="64"
        viewBox="0 0 100 100"
        className="block"
        style={{ filter: 'drop-shadow(0 6px 12px rgba(18, 52, 59, 0.22))' }}
      >
        <rect
          x="6"
          y="6"
          width="88"
          height="88"
          rx="20"
          fill="#fbfdfc"
          stroke="#12343b"
          strokeWidth="4.5"
        />
        <rect
          x="12"
          y="12"
          width="76"
          height="76"
          rx="14"
          fill="none"
          stroke="rgba(18, 52, 59, 0.08)"
          strokeWidth="2"
        />
        {pips.map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={safeVal === 1 ? 11.5 : 8.5}
            fill={safeVal === 1 ? '#be3a56' : '#12343b'}
          />
        ))}
      </svg>
    </div>
  );
}
