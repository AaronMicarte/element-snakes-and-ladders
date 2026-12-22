import { useMemo } from 'react';

const CONFETTI_COLORS = [
  '#d63653',
  '#ebb65a',
  '#148a57',
  '#245ec9',
  '#8236c4',
  '#8ad6c6',
];

export function ConfettiLayer() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => ({
        id: i,
        left: `${(i * 2.4 + Math.sin(i * 7) * 3 + 100) % 100}%`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: `${(i % 12) * 0.14}s`,
        duration: `${2.6 + (i % 5) * 0.45}s`,
        drift: `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 6) * 14)}px`,
        spin: `${360 + (i % 4) * 180}deg`,
        w: i % 3 === 0 ? 10 : 7,
        h: i % 3 === 0 ? 6 : 11,
      })),
    []
  );

  return (
    <div
      className="fixed inset-0 pointer-events-none z-40 overflow-hidden"
      aria-hidden="true"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 rounded-[2px]"
          style={
            {
              left: p.left,
              width: p.w,
              height: p.h,
              backgroundColor: p.color,
              animation: `confetti-drop ${p.duration} cubic-bezier(0.25, 0.46, 0.45, 0.94) ${p.delay} infinite`,
              '--drift': p.drift,
              '--spin': p.spin,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
