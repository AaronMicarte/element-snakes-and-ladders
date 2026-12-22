import { useEffect, useRef, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { CATEGORY_META } from '../game/elements';
import { LEVELS, formatTimeLeft } from '../game/rules';
import type { DifficultyId, QuizState } from '../game/types';

interface QuizPanelProps {
  quiz: QuizState;
  difficulty: DifficultyId;
  multipleChoice: boolean;
  darkTheme: boolean;
  paused: boolean;
  onSubmit: (answer: string) => void;
  onRequestHint: () => void;
  onTimeout: () => void;
  onUrgentTick: () => void;
}

export function QuizPanel({
  quiz,
  difficulty,
  multipleChoice,
  darkTheme,
  paused,
  onSubmit,
  onRequestHint,
  onTimeout,
  onUrgentTick,
}: QuizPanelProps) {
  const [typed, setTyped] = useState('');
  const [displaySec, setDisplaySec] = useState(quiz.totalTime);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const remainingRef = useRef<number>(quiz.totalTime);
  const lastUrgentSecRef = useRef<number>(999);
  const firedTimeoutRef = useRef(false);
  const onTimeoutRef = useRef(onTimeout);
  const onUrgentTickRef = useRef(onUrgentTick);
  onTimeoutRef.current = onTimeout;
  onUrgentTickRef.current = onUrgentTick;

  const level = LEVELS[difficulty];

  useEffect(() => {
    setTyped('');
    firedTimeoutRef.current = false;
    lastUrgentSecRef.current = 999;
    remainingRef.current = quiz.totalTime;
    setDisplaySec(quiz.totalTime);
    if (window.innerWidth < 1024) {
      panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (!multipleChoice) {
      const id = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(id);
    }
  }, [quiz.startedAt, quiz.element.number, multipleChoice, quiz.totalTime]);

  useEffect(() => {
    if (paused) return;
    let rafId = 0;
    let lastTs = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      remainingRef.current = Math.max(0, remainingRef.current - dt);
      const left = remainingRef.current;
      const ratio = quiz.totalTime > 0 ? left / quiz.totalTime : 0;

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${ratio})`;
        barRef.current.style.backgroundColor =
          left <= 3.5
            ? 'var(--snake)'
            : left <= 6.5
              ? 'var(--ladder)'
              : 'var(--accent)';
      }

      const ceiled = Math.ceil(left);
      setDisplaySec((prev) => (prev !== ceiled ? ceiled : prev));

      if (left > 0 && left <= 3 && ceiled < lastUrgentSecRef.current) {
        lastUrgentSecRef.current = ceiled;
        onUrgentTickRef.current();
      }

      if (left <= 0) {
        if (!firedTimeoutRef.current) {
          firedTimeoutRef.current = true;
          onTimeoutRef.current();
        }
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [quiz.startedAt, quiz.totalTime, paused]);

  useEffect(() => {
    if (!multipleChoice) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx >= 0 && quiz.options[idx]) {
        e.preventDefault();
        onSubmit(quiz.options[idx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [multipleChoice, quiz.options, onSubmit]);

  const cat = CATEGORY_META[quiz.element.category];
  const isUrgent = displaySec <= 4;

  return (
    <div
      ref={panelRef}
      className="animate-panel-enter"
      data-testid="quiz-panel"
    >
      {/* Timer hairline row */}
      <div className="flex items-center justify-between gap-3 mb-1.5">
        <span
          className="text-xs font-medium"
          style={{ color: isUrgent ? 'var(--snake)' : 'var(--ink-muted)' }}
        >
          Square {quiz.square}
          {level.hintsEnabled ? ` · ${cat.label}` : ' · Extreme'}
        </span>
        <span
          className="font-mono-num text-sm font-semibold"
          style={{ color: isUrgent ? 'var(--snake)' : 'var(--ink)' }}
          aria-live="off"
        >
          {formatTimeLeft(displaySec)}
        </span>
      </div>

      <div
        className="w-full h-1.5 overflow-hidden mb-3.5"
        style={{ backgroundColor: 'var(--surface-muted)', borderRadius: '2px' }}
      >
        <div
          ref={barRef}
          className="h-full w-full origin-left transition-colors duration-200"
          style={{
            backgroundColor: 'var(--accent)',
            transform: 'scaleX(1)',
          }}
        />
      </div>

      {/* Specimen Tile & Prompt */}
      <div className="flex items-center gap-4 mb-3.5">
        <div
          className="relative w-[72px] h-[72px] shrink-0 flex flex-col items-center justify-center rounded-[6px]"
          style={{
            backgroundColor: darkTheme ? cat.darkTint : 'var(--surface-tile-a)',
            border: '2px solid var(--ink)',
          }}
        >
          <span
            className="absolute top-1 left-1.5 font-mono-num text-[10px] font-semibold"
            style={{ color: 'var(--ink-muted)' }}
          >
            {quiz.element.number}
          </span>
          <span className="font-display text-3xl font-bold leading-none mt-1">
            {quiz.element.symbol}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-base font-bold leading-snug">
            Name this element
          </div>
          <p
            className="text-xs mt-0.5 leading-relaxed"
            style={{ color: 'var(--ink-muted)' }}
          >
            {level.revealAnswerOnWrong
              ? 'Wrong sends you back to your previous square.'
              : 'No hints and no reveal if you miss.'}
          </p>
        </div>
      </div>

      {/* Hint row (hidden completely in Extreme mode) */}
      {level.hintsEnabled &&
        (quiz.revealedHint ? (
          <div
            className="text-xs px-3 py-1.5 rounded-[4px] mb-3 leading-relaxed"
            style={{
              backgroundColor: 'var(--ladder-soft)',
              color: 'var(--ink)',
            }}
          >
            <strong>Hint:</strong> {quiz.revealedHint}
          </div>
        ) : (
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={onRequestHint}
              className="inline-flex items-center gap-1 text-xs font-medium cursor-pointer hover:underline"
              style={{ color: 'var(--ladder)' }}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Hint (-25% pts)</span>
            </button>
          </div>
        ))}

      {/* Answer controls */}
      {multipleChoice ? (
        <div className="grid grid-cols-2 gap-2">
          {quiz.options.map((option, idx) => (
            <button
              key={option}
              type="button"
              onClick={() => onSubmit(option)}
              className="btn-flat px-3 py-2 rounded-[6px] text-sm font-bold text-left cursor-pointer flex items-center gap-1.5"
            >
              <span
                className="font-mono-num text-xs opacity-55 shrink-0"
                aria-hidden="true"
              >
                {idx + 1}.
              </span>
              <span className="truncate">{option}</span>
            </button>
          ))}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.trim()) {
              onSubmit(typed);
            }
          }}
          className="flex gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Type element name…"
            aria-label="Element name"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="min-w-0 flex-1 px-3 py-2 rounded-[6px] text-sm font-medium outline-none focus-visible:ring-2"
            style={{
              backgroundColor: 'var(--surface-tile-a)',
              color: 'var(--ink)',
              border: '1.5px solid var(--border-strong)',
            }}
          />
          <button
            type="submit"
            disabled={!typed.trim()}
            className="btn-press px-4 py-2 rounded-[6px] text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            Answer
          </button>
        </form>
      )}
    </div>
  );
}
