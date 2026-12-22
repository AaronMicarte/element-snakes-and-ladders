import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bot,
  Moon,
  Music,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CATEGORY_META } from './game/elements';
import {
  BOARD_SIZE,
  DIFFICULTY_IDS,
  LEVELS,
  buildMovePath,
  calculateTurnPoints,
  generateBoardElements,
  generateChoices,
  getBotAccuracy,
  getElementForSquare,
  getJumpDestination,
  isCloseSpelling,
  isCorrectElementAnswer,
  isSnakeSquare,
  resolveRoll,
} from './game/rules';
import { soundEngine } from './game/sound';
import { loadPreferences, savePreferences } from './game/storage';
import type {
  ActivityEntry,
  DifficultyId,
  ElementInfo,
  FeedbackState,
  GamePhase,
  PlayerConfig,
  PlayerState,
  QuizState,
  SavedPreferences,
  TurnStage,
} from './game/types';
import { AvatarCustomizer } from './components/AvatarCustomizer';
import { DieFace } from './components/DiceControl';
import { GameBoard } from './components/GameBoard';
import { PlayerAvatar } from './components/PlayerAvatar';
import { QuizPanel } from './components/QuizPanel';
import { TitleScreen } from './components/TitleScreen';
import { VictoryScreen } from './components/VictoryScreen';

function createInitialPlayers(
  configs: PlayerConfig[],
  count: number
): PlayerState[] {
  return configs.slice(0, count).map((cfg) => ({
    config: { ...cfg },
    position: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    shields: 0,
    correctCount: 0,
    wrongCount: 0,
    laddersClimbed: 0,
    snakesHit: 0,
    missed: [],
  }));
}

export default function App() {
  const initialPrefsRef = useRef<SavedPreferences | null>(null);
  if (initialPrefsRef.current === null) {
    initialPrefsRef.current = loadPreferences();
  }
  const initialPrefs = initialPrefsRef.current;

  const [prefs, setPrefs] = useState<SavedPreferences>(initialPrefs);
  const [phase, setPhase] = useState<GamePhase>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  });
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [showCategoryTints, setShowCategoryTints] = useState(true);

  const [boardElements, setBoardElements] = useState<ElementInfo[]>(() =>
    generateBoardElements(initialPrefs.difficulty)
  );
  const [players, setPlayers] = useState<PlayerState[]>(() =>
    createInitialPlayers(initialPrefs.players, initialPrefs.playerCount)
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [turnStage, setTurnStage] = useState<TurnStage>('ready');
  const [dieValue, setDieValue] = useState(1);
  const [rollCount, setRollCount] = useState(0);
  const [hopTick, setHopTick] = useState(0);
  const [movingPlayerIdx, setMovingPlayerIdx] = useState<number | null>(null);
  const [quiz, setQuiz] = useState<QuizState | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [highlightedJump, setHighlightedJump] = useState<{
    from: number;
    to: number;
    type: 'ladder' | 'snake';
  } | null>(null);
  const [totalTurns, setTotalTurns] = useState(0);
  const [winnerIdx, setWinnerIdx] = useState(0);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [shakeBoard, setShakeBoard] = useState(false);

  const timersRef = useRef<number[]>([]);
  const activityIdRef = useRef(1);
  const turnStageRef = useRef(turnStage);
  const phaseRef = useRef(phase);
  const currentIdxRef = useRef(currentIdx);
  const playersRef = useRef(players);
  const quizRef = useRef(quiz);
  const prefsRef = useRef(prefs);
  const boardElementsRef = useRef(boardElements);

  turnStageRef.current = turnStage;
  phaseRef.current = phase;
  currentIdxRef.current = currentIdx;
  playersRef.current = players;
  quizRef.current = quiz;
  prefsRef.current = prefs;
  boardElementsRef.current = boardElements;

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [prefs.theme]);

  // Sync SFX & background music settings
  useEffect(() => {
    soundEngine.setEnabled(prefs.soundEnabled);
  }, [prefs.soundEnabled]);

  useEffect(() => {
    soundEngine.setMusicEnabled(prefs.musicEnabled);
  }, [prefs.musicEnabled]);

  useEffect(() => {
    if (phase === 'playing' && prefs.musicEnabled) {
      soundEngine.startMusic();
    } else {
      soundEngine.stopMusic();
    }
    return () => {
      soundEngine.stopMusic();
    };
  }, [phase, prefs.musicEnabled]);

  useEffect(() => {
    savePreferences(prefs);
  }, [prefs]);

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  useEffect(() => () => clearScheduledTimers(), [clearScheduledTimers]);

  const pushActivity = useCallback(
    (player: PlayerConfig, text: string, kind: ActivityEntry['kind']) => {
      const id = activityIdRef.current++;
      setActivity((prev) =>
        [
          {
            id,
            playerName: player.name,
            playerColor: player.color,
            text,
            kind,
          },
          ...prev,
        ].slice(0, 6)
      );
    },
    []
  );

  const startNewGame = useCallback(
    (
      overrideDifficulty?: DifficultyId,
      overrideCount?: number,
      overridePlayers?: PlayerConfig[]
    ) => {
      clearScheduledTimers();
      soundEngine.unlock();
      soundEngine.playClick();

      const nextDiff = overrideDifficulty ?? prefsRef.current.difficulty;
      const nextCount = overrideCount ?? prefsRef.current.playerCount;
      const nextConfigs = overridePlayers ?? prefsRef.current.players;

      setBoardElements(generateBoardElements(nextDiff));
      setPlayers(createInitialPlayers(nextConfigs, nextCount));
      setCurrentIdx(0);
      setTurnStage('ready');
      setDieValue(1);
      setQuiz(null);
      setFeedback(null);
      setHighlightedJump(null);
      setMovingPlayerIdx(null);
      setTotalTurns(0);
      setWinnerIdx(0);
      setActivity([]);
      setShakeBoard(false);
      setPhase('playing');
    },
    [clearScheduledTimers]
  );

  const returnToTitle = useCallback(() => {
    clearScheduledTimers();
    soundEngine.stopMusic();
    setBoardElements(generateBoardElements(prefsRef.current.difficulty));
    setPlayers(
      createInitialPlayers(
        prefsRef.current.players,
        prefsRef.current.playerCount
      )
    );
    setQuiz(null);
    setFeedback(null);
    setHighlightedJump(null);
    setMovingPlayerIdx(null);
    setTurnStage('ready');
    setPhase('title');
  }, [clearScheduledTimers]);

  const advanceTurn = useCallback((keepCurrentPlayer = false) => {
    const count = playersRef.current.length;
    setCurrentIdx((prev) => (keepCurrentPlayer ? prev : (prev + 1) % count));
    setMovingPlayerIdx(null);
    setHighlightedJump(null);
    setQuiz(null);
    setTurnStage('ready');
  }, []);

  const finishVictory = useCallback((winnerIndex: number) => {
    soundEngine.playVictory();
    setWinnerIdx(winnerIndex);
    setFeedback(null);
    const finalScore = playersRef.current[winnerIndex]?.score ?? 0;
    setPrefs((prev) => ({
      ...prev,
      bestScore: Math.max(prev.bestScore, finalScore),
      winsCount: prev.winsCount + 1,
    }));
    setPhase('gameover');
  }, []);

  const handleAnswerSubmit = useCallback(
    (rawAnswer: string, timedOut = false) => {
      const activeQuiz = quizRef.current;
      if (!activeQuiz || turnStageRef.current !== 'quiz') return;

      const idx = currentIdxRef.current;
      const player = playersRef.current[idx];
      const diff = prefsRef.current.difficulty;
      const level = LEVELS[diff];
      const elapsed = (Date.now() - activeQuiz.startedAt) / 1000;
      const timeLeft = Math.max(0, activeQuiz.totalTime - elapsed);
      const correct =
        !timedOut && isCorrectElementAnswer(rawAnswer, activeQuiz.element);
      const closeMatch =
        !timedOut && !correct && isCloseSpelling(rawAnswer, activeQuiz.element);

      setQuiz(null);

      if (!correct) {
        if (timedOut) {
          soundEngine.playTimeout();
        } else {
          soundEngine.playWrong();
        }
        setShakeBoard(true);
        schedule(() => setShakeBoard(false), 340);

        setPlayers((prev) =>
          prev.map((p, i) => {
            if (i !== idx) return p;
            const alreadyMissed = p.missed.some(
              (m) => m.number === activeQuiz.element.number
            );
            return {
              ...p,
              position: activeQuiz.fromSquare,
              streak: 0,
              wrongCount: p.wrongCount + 1,
              missed: alreadyMissed
                ? p.missed
                : [...p.missed, activeQuiz.element],
            };
          })
        );

        const backLabel =
          activeQuiz.fromSquare > 0
            ? `square ${activeQuiz.fromSquare}`
            : 'start';

        setFeedback({
          kind: timedOut ? 'timeout' : 'wrong',
          title: timedOut
            ? 'Time is up'
            : closeMatch && level.revealAnswerOnWrong
              ? 'So close — check spelling'
              : 'Incorrect',
          detail: level.revealAnswerOnWrong
            ? `${activeQuiz.element.symbol} is ${activeQuiz.element.name}. Back to ${backLabel}.`
            : `No reveal in Extreme mode. Back to ${backLabel}.`,
          element: activeQuiz.element,
          closeMatch,
          fromSquare: activeQuiz.square,
          toSquare: activeQuiz.fromSquare,
        });

        pushActivity(
          player.config,
          level.revealAnswerOnWrong
            ? `${timedOut ? 'Timed out' : 'Missed'} ${activeQuiz.element.symbol} (${activeQuiz.element.name})`
            : `${timedOut ? 'Timed out' : 'Missed'} on square ${activeQuiz.square}`,
          'bad'
        );

        setTurnStage('feedback');
        schedule(() => {
          setFeedback(null);
          advanceTurn(false);
        }, 1500);
        return;
      }

      // Correct answer!
      const nextStreak = player.streak + 1;
      const earnedShield = nextStreak % 3 === 0 && player.shields < 2;
      const nextShields = Math.min(2, player.shields + (earnedShield ? 1 : 0));
      const earned = calculateTurnPoints(
        diff,
        timeLeft,
        activeQuiz.totalTime,
        nextStreak,
        activeQuiz.hintUsed
      );

      if (earnedShield) {
        soundEngine.playShieldEarn();
      } else {
        soundEngine.playCorrect(nextStreak);
      }

      const jumpTo = getJumpDestination(activeQuiz.square);
      const isLadder = jumpTo !== null && jumpTo > activeQuiz.square;
      const bonusRoll = activeQuiz.rolledSix;

      setPlayers((prev) =>
        prev.map((p, i) => {
          if (i !== idx) return p;
          return {
            ...p,
            score: p.score + earned,
            streak: nextStreak,
            bestStreak: Math.max(p.bestStreak, nextStreak),
            shields: nextShields,
            correctCount: p.correctCount + 1,
          };
        })
      );

      setFeedback({
        kind: earnedShield ? 'shield' : 'correct',
        title: earnedShield
          ? 'Correct · +1 Snake Shield'
          : `Correct · ${activeQuiz.element.name}`,
        detail: `${activeQuiz.element.symbol} (#${activeQuiz.element.number})${
          nextStreak >= 2 ? ` · ${nextStreak} in a row` : ''
        }${bonusRoll && activeQuiz.square < BOARD_SIZE ? ' · Bonus roll!' : ''}`,
        element: activeQuiz.element,
        pointsDelta: earned,
      });
      pushActivity(
        player.config,
        `Named ${activeQuiz.element.symbol} (+${earned}${
          earnedShield ? ', shield' : ''
        })`,
        'good'
      );
      setTurnStage('feedback');

      if (isLadder && jumpTo !== null) {
        schedule(() => {
          setTurnStage('jumping');
          setHighlightedJump({
            from: activeQuiz.square,
            to: jumpTo,
            type: 'ladder',
          });
          soundEngine.playLadder();
          setPlayers((prev) =>
            prev.map((p, i) => {
              if (i !== idx) return p;
              return {
                ...p,
                position: jumpTo,
                laddersClimbed: p.laddersClimbed + 1,
              };
            })
          );
          setFeedback({
            kind: 'ladder',
            title: `Ladder to square ${jumpTo}`,
            detail: `Climbed up from square ${activeQuiz.square}.${
              bonusRoll && jumpTo < BOARD_SIZE ? ' Bonus roll!' : ''
            }`,
            fromSquare: activeQuiz.square,
            toSquare: jumpTo,
          });
          pushActivity(
            player.config,
            `Ladder ${activeQuiz.square} → ${jumpTo}`,
            'jump'
          );

          schedule(() => {
            if (jumpTo === BOARD_SIZE) {
              finishVictory(idx);
              return;
            }
            setFeedback(null);
            advanceTurn(bonusRoll);
          }, 1200);
        }, 720);
        return;
      }

      if (activeQuiz.square === BOARD_SIZE) {
        schedule(() => finishVictory(idx), 780);
        return;
      }

      schedule(() => {
        if (bonusRoll) {
          soundEngine.playBonusRoll();
          setFeedback({
            kind: 'bonus',
            title: `${player.config.name} rolled a 6 — roll again`,
            detail: 'Correct answer earned a bonus turn.',
          });
          advanceTurn(true);
          schedule(() => setFeedback(null), 1150);
          return;
        }
        setFeedback(null);
        advanceTurn(false);
      }, 940);
    },
    [advanceTurn, finishVictory, pushActivity, schedule]
  );

  const handleRoll = useCallback(() => {
    if (phaseRef.current !== 'playing' || turnStageRef.current !== 'ready') {
      return;
    }

    soundEngine.unlock();
    soundEngine.playDiceRoll();
    setFeedback(null);
    setHighlightedJump(null);
    setTurnStage('rolling');

    const rolled = 1 + Math.floor(Math.random() * 6);
    setRollCount((c) => c + 1);
    setTotalTurns((t) => t + 1);

    const flickerValues = [
      1 + Math.floor(Math.random() * 6),
      1 + Math.floor(Math.random() * 6),
      rolled,
    ];
    flickerValues.forEach((val, idx) => {
      schedule(() => setDieValue(val), idx * 140);
    });

    schedule(() => {
      const pIdx = currentIdxRef.current;
      const player = playersRef.current[pIdx];
      const from = player.position;
      const { target, overshoot } = resolveRoll(from, rolled);

      if (overshoot) {
        soundEngine.playOvershoot();
        setFeedback({
          kind: 'overshoot',
          title: `Rolled ${rolled} — too high`,
          detail: `Need exactly ${BOARD_SIZE - from} to reach square ${BOARD_SIZE}.`,
        });
        pushActivity(
          player.config,
          `Rolled ${rolled} (needed ${BOARD_SIZE - from})`,
          'neutral'
        );
        setTurnStage('feedback');
        schedule(() => {
          setFeedback(null);
          advanceTurn(false);
        }, 1200);
        return;
      }

      const path = buildMovePath(from, target);
      setMovingPlayerIdx(pIdx);
      setTurnStage('moving');

      path.forEach((sq, stepIdx) => {
        schedule(() => {
          soundEngine.playHop(stepIdx);
          setHopTick((t) => t + 1);
          setPlayers((prev) =>
            prev.map((p, i) => (i === pIdx ? { ...p, position: sq } : p))
          );
        }, stepIdx * 200);
      });

      schedule(() => {
        setMovingPlayerIdx(null);

        // Snake-head squares are pure hazards — NO element quiz! Slide right down (unless shielded).
        if (isSnakeSquare(target)) {
          const dropTo = getJumpDestination(target)!;
          if (player.shields > 0) {
            soundEngine.playShieldSave();
            setPlayers((prev) =>
              prev.map((p, i) =>
                i === pIdx ? { ...p, shields: Math.max(0, p.shields - 1) } : p
              )
            );
            setFeedback({
              kind: 'shield',
              title: 'Snake shield blocked the bite',
              detail: `Stayed safely on square ${target} instead of dropping to ${dropTo}.`,
            });
            pushActivity(
              player.config,
              `Shield blocked snake on ${target}`,
              'jump'
            );
            setTurnStage('feedback');
            schedule(() => {
              setFeedback(null);
              advanceTurn(rolled === 6);
            }, 1350);
            return;
          }

          setTurnStage('jumping');
          setHighlightedJump({ from: target, to: dropTo, type: 'snake' });
          soundEngine.playSnake();
          setShakeBoard(true);
          schedule(() => setShakeBoard(false), 320);
          setPlayers((prev) =>
            prev.map((p, i) =>
              i === pIdx
                ? {
                    ...p,
                    position: dropTo,
                    snakesHit: p.snakesHit + 1,
                    streak: 0,
                  }
                : p
            )
          );
          setFeedback({
            kind: 'snake',
            title: `Snake hazard · down to ${dropTo}`,
            detail: `Landed on snake square ${target} and slid straight down.`,
            fromSquare: target,
            toSquare: dropTo,
          });
          pushActivity(player.config, `Snake ${target} → ${dropTo}`, 'bad');
          schedule(() => {
            setFeedback(null);
            advanceTurn(false);
          }, 1350);
          return;
        }

        const diff = prefsRef.current.difficulty;
        const level = LEVELS[diff];
        const element = getElementForSquare(
          target,
          diff,
          boardElementsRef.current
        );
        const options = level.multipleChoice
          ? generateChoices(element, level.poolSize)
          : [];
        setQuiz({
          element,
          square: target,
          fromSquare: from,
          rolledSix: rolled === 6,
          options,
          totalTime: level.timerSeconds,
          startedAt: Date.now(),
          hintUsed: false,
          revealedHint: null,
        });
        setTurnStage('quiz');
      }, path.length * 200 + 200);
    }, 450);
  }, [advanceTurn, pushActivity, schedule]);

  // Computer bot auto-turn
  useEffect(() => {
    if (phase !== 'playing') return;
    const activePlayer = players[currentIdx];
    if (!activePlayer?.config.isBot) return;

    if (turnStage === 'ready') {
      const id = window.setTimeout(() => {
        handleRoll();
      }, 650);
      return () => window.clearTimeout(id);
    }

    if (turnStage === 'quiz' && quiz) {
      const acc = getBotAccuracy(prefs.difficulty);
      const willSucceed = Math.random() < acc;
      const delay = 1050 + Math.random() * 850;
      const id = window.setTimeout(() => {
        handleAnswerSubmit(
          willSucceed ? quiz.element.name : '___wrong___',
          false
        );
      }, delay);
      return () => window.clearTimeout(id);
    }
  }, [
    phase,
    currentIdx,
    players,
    turnStage,
    quiz,
    prefs.difficulty,
    handleRoll,
    handleAnswerSubmit,
  ]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (customizerOpen) return;
      const inInput =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement;

      if (phase === 'title') {
        if (!inInput && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          startNewGame();
        }
        return;
      }

      if (e.key === 'Escape' || (!inInput && (e.key === 'p' || e.key === 'P'))) {
        if (phase === 'playing') {
          e.preventDefault();
          setPhase('paused');
        } else if (phase === 'paused') {
          e.preventDefault();
          setPhase('playing');
        }
        return;
      }

      if (inInput) return;

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setPrefs((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
        return;
      }

      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        soundEngine.unlock();
        setPrefs((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }));
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        if (phase === 'playing' || phase === 'paused' || phase === 'gameover') {
          e.preventDefault();
          startNewGame();
        }
        return;
      }

      if (phase === 'playing' && turnStage === 'ready' && e.key === ' ') {
        if (!playersRef.current[currentIdxRef.current]?.config.isBot) {
          e.preventDefault();
          handleRoll();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [customizerOpen, phase, turnStage, startNewGame, handleRoll]);

  const handleRequestHint = useCallback(() => {
    const level = LEVELS[prefsRef.current.difficulty];
    if (!level.hintsEnabled) return;
    setQuiz((prev) => {
      if (!prev || prev.revealedHint) return prev;
      soundEngine.playClick();
      const catLabel = CATEGORY_META[prev.element.category].label;
      const hint =
        prefsRef.current.difficulty === 2
          ? `${catLabel} · starts with “${prev.element.name[0]}” (${prev.element.name.length} letters)`
          : `${prev.element.clue}`;
      return { ...prev, hintUsed: true, revealedHint: hint };
    });
  }, []);

  const handleUpdatePlayer = useCallback(
    (index: number, next: PlayerConfig) => {
      setPrefs((prev) => {
        const playersCopy = prev.players.map((p, i) => (i === index ? next : p));
        return { ...prev, players: playersCopy };
      });
      setPlayers((prev) =>
        prev.map((p, i) => (i === index ? { ...p, config: next } : p))
      );
    },
    []
  );

  const handleChangePlayerCount = useCallback(
    (count: number) => {
      setPrefs((prev) => ({ ...prev, playerCount: count }));
      if (phase === 'title') {
        setPlayers(createInitialPlayers(prefsRef.current.players, count));
      } else {
        startNewGame(undefined, count);
      }
    },
    [phase, startNewGame]
  );

  const activePlayer = players[currentIdx] ?? players[0];
  const darkTheme = prefs.theme === 'dark';
  const currentLevel = LEVELS[prefs.difficulty];

  if (phase === 'title') {
    return (
      <>
        <TitleScreen
          playerCount={prefs.playerCount}
          players={prefs.players}
          difficulty={prefs.difficulty}
          bestScore={prefs.bestScore}
          winsCount={prefs.winsCount}
          onStart={() => startNewGame()}
          onChangeDifficulty={(difficulty) => {
            prefsRef.current = { ...prefsRef.current, difficulty };
            setPrefs((prev) => ({ ...prev, difficulty }));
            setBoardElements(generateBoardElements(difficulty));
          }}
          onOpenCustomizer={() => setCustomizerOpen(true)}
        />
        <AvatarCustomizer
          open={customizerOpen}
          playerCount={prefs.playerCount}
          players={prefs.players}
          onClose={() => setCustomizerOpen(false)}
          onUpdatePlayer={handleUpdatePlayer}
          onChangePlayerCount={handleChangePlayerCount}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Crisp Minimal Letterpress Utility Strip */}
      <div
        className="w-full px-4 sm:px-6 py-2 flex items-center justify-between gap-3 border-b"
        style={{
          backgroundColor: 'var(--surface-panel)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              returnToTitle();
            }}
            className="font-display text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap cursor-pointer hover:opacity-75"
          >
            <span className="sm:hidden">Elements</span>
            <span className="hidden sm:inline">Element Snakes &amp; Ladders</span>
          </button>
          <span
            className="hidden sm:inline text-xs font-medium whitespace-nowrap"
            style={{
              color:
                prefs.difficulty === 3 ? 'var(--snake)' : 'var(--ink-muted)',
            }}
          >
            · {currentLevel.label}
          </span>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              soundEngine.playClick();
              setShowCategoryTints((v) => !v);
            }}
            title={
              showCategoryTints
                ? 'Hide category colors'
                : 'Show category colors'
            }
            aria-label={
              showCategoryTints
                ? 'Hide category colors'
                : 'Show category colors'
            }
            aria-pressed={showCategoryTints}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-[4px] flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            style={{
              color: 'var(--ink)',
              opacity: showCategoryTints ? 1 : 0.45,
            }}
          >
            <Palette className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              soundEngine.playClick();
              setCustomizerOpen(true);
            }}
            title="Customize players"
            aria-label="Customize players"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-[4px] flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--ink)' }}
          >
            <Users className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              soundEngine.unlock();
              setPrefs((prev) => ({
                ...prev,
                musicEnabled: !prev.musicEnabled,
              }));
            }}
            title={
              prefs.musicEnabled
                ? 'Pause background music (B)'
                : 'Play background music (B)'
            }
            aria-label={
              prefs.musicEnabled
                ? 'Pause background music'
                : 'Play background music'
            }
            aria-pressed={prefs.musicEnabled}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-[4px] flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            style={{
              color: 'var(--ink)',
              opacity: prefs.musicEnabled ? 1 : 0.4,
            }}
          >
            <Music className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setPrefs((prev) => ({
                ...prev,
                soundEnabled: !prev.soundEnabled,
              }));
            }}
            title={
              prefs.soundEnabled
                ? 'Mute sound effects (M)'
                : 'Unmute sound effects (M)'
            }
            aria-label={
              prefs.soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'
            }
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-[4px] flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--ink)' }}
          >
            {prefs.soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4 opacity-45" />
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              soundEngine.playClick();
              setPrefs((prev) => ({
                ...prev,
                theme: prev.theme === 'dark' ? 'light' : 'dark',
              }));
            }}
            title={darkTheme ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label={
              darkTheme ? 'Switch to light theme' : 'Switch to dark theme'
            }
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-[4px] flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--ink)' }}
          >
            {darkTheme ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              soundEngine.playClick();
              setPhase((p) => (p === 'paused' ? 'playing' : 'paused'));
            }}
            title="Pause (P / Esc)"
            aria-label="Pause game"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-[4px] flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--ink)' }}
          >
            <Pause className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              startNewGame();
            }}
            title="Restart with fresh random board (R)"
            aria-label="Restart game with fresh random board"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-[4px] flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--ink)' }}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Tabletop Workspace */}
      <main className="flex-1 w-full max-w-[1160px] mx-auto px-3 sm:px-6 py-4 sm:py-5 flex flex-col gap-4">
        {/* Dominant Physical 10x5 Printed Board */}
        <div className={`w-full ${shakeBoard ? 'animate-shake-x' : ''}`}>
          <GameBoard
            difficulty={prefs.difficulty}
            boardElements={boardElements}
            players={players}
            currentPlayerIndex={currentIdx}
            darkTheme={darkTheme}
            activeSquare={quiz?.square ?? activePlayer.position}
            movingPlayerIndex={movingPlayerIdx}
            hopTick={hopTick}
            highlightedJump={highlightedJump}
            showCategoryTints={showCategoryTints}
          />
          {/* Quiet legend printed below the board edge */}
          <div
            className="flex items-center justify-between flex-wrap gap-2 mt-2.5 px-1 text-xs"
            style={{ color: 'var(--ink-muted)' }}
          >
            <div className="flex items-center flex-wrap gap-4">
              <span className="inline-flex items-center gap-1">
                <ArrowUp
                  className="w-3.5 h-3.5"
                  style={{ color: 'var(--ladder)' }}
                />
                <span>Ladder · answer right to climb</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <ArrowDown
                  className="w-3.5 h-3.5"
                  style={{ color: 'var(--snake)' }}
                />
                <span>Snake · instant slide</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Shield
                  className="w-3.5 h-3.5"
                  style={{ color: 'var(--ladder)' }}
                />
                <span>3 streak · shield</span>
              </span>
            </div>
            <span className="font-mono-num">6 rolls again · exact 50 wins</span>
          </div>
        </div>

        {/* Single Unified Letterpress Tabletop Tray (replaces separate floating cards) */}
        <section
          className="w-full rounded-[8px] grid md:grid-cols-2 lg:grid-cols-[310px_minmax(0,1fr)_270px] divide-y md:divide-y-0 lg:divide-x overflow-hidden"
          style={{
            backgroundColor: 'var(--surface-panel)',
            border: '1.5px solid var(--border-strong)',
            borderColor: 'var(--border-strong)',
            boxShadow: '0 6px 18px rgba(20, 36, 39, 0.08)',
          }}
        >
          {/* Zone 1: Active Player & Dice Tray */}
          <div
            className="p-4 sm:p-5 flex flex-col justify-between gap-4"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center gap-3">
              <PlayerAvatar
                archetype={activePlayer.config.archetype}
                color={activePlayer.config.color}
                accessory={activePlayer.config.accessory}
                size={48}
                label={`${activePlayer.config.name} turn`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xl font-bold truncate">
                    {activePlayer.config.name}’s turn
                  </span>
                  {activePlayer.config.isBot && (
                    <Bot
                      className="w-4 h-4 shrink-0 opacity-65"
                      aria-label="Computer player"
                    />
                  )}
                </div>
                <div
                  className="text-xs font-mono-num mt-0.5 flex items-center gap-1.5 flex-wrap"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <span>
                    Sq {activePlayer.position === 0 ? 'start' : activePlayer.position} · {activePlayer.score} pts
                  </span>
                  {activePlayer.shields > 0 && (
                    <span
                      className="inline-flex items-center gap-0.5 font-bold"
                      style={{ color: 'var(--ladder)' }}
                    >
                      · <Shield className="w-3 h-3" />
                      {activePlayer.shields}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <DieFace
                value={dieValue}
                rolling={turnStage === 'rolling'}
                rollCount={rollCount}
              />
              <button
                type="button"
                disabled={
                  turnStage !== 'ready' || Boolean(activePlayer.config.isBot)
                }
                onClick={handleRoll}
                className="btn-press flex-1 py-3 px-4 rounded-[6px] font-bold text-base cursor-pointer whitespace-nowrap"
              >
                {activePlayer.config.isBot
                  ? 'Bot rolling…'
                  : turnStage === 'rolling'
                    ? 'Rolling…'
                    : turnStage === 'moving'
                      ? 'Moving…'
                      : turnStage === 'quiz'
                        ? 'Answer prompt'
                        : 'Roll dice'}
              </button>
            </div>
          </div>

          {/* Zone 2: Element Quiz / Turn Outcome / Live Log */}
          <div
            className="p-4 sm:p-5 flex flex-col justify-center min-h-[172px]"
            style={{
              backgroundColor: 'var(--surface-tray)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {turnStage === 'quiz' && quiz ? (
              <QuizPanel
                quiz={quiz}
                difficulty={prefs.difficulty}
                multipleChoice={currentLevel.multipleChoice}
                darkTheme={darkTheme}
                paused={phase === 'paused' || customizerOpen}
                onSubmit={(ans) => handleAnswerSubmit(ans, false)}
                onRequestHint={handleRequestHint}
                onTimeout={() => handleAnswerSubmit('', true)}
                onUrgentTick={() => soundEngine.playTickUrgent()}
              />
            ) : feedback ? (
              <div
                role="status"
                aria-live="polite"
                className="animate-panel-enter"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong
                    className="font-display text-lg font-bold"
                    style={{
                      color:
                        feedback.kind === 'snake' ||
                        feedback.kind === 'wrong' ||
                        feedback.kind === 'timeout'
                          ? 'var(--snake)'
                          : feedback.kind === 'correct' ||
                              feedback.kind === 'ladder'
                            ? 'var(--ok)'
                            : 'var(--ink)',
                    }}
                  >
                    {feedback.title}
                  </strong>
                  {feedback.pointsDelta !== undefined && (
                    <span
                      className="font-mono-num text-sm font-bold"
                      style={{ color: 'var(--ok)' }}
                    >
                      +{feedback.pointsDelta}
                    </span>
                  )}
                </div>
                <p
                  className="text-sm mt-1 leading-relaxed"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {feedback.detail}
                </p>
              </div>
            ) : activity.length > 0 ? (
              <div>
                <div
                  className="text-xs font-medium mb-2"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  Move log
                </div>
                <ul className="space-y-1.5 text-sm">
                  {activity.slice(0, 4).map((item) => (
                    <li key={item.id} className="flex items-baseline gap-2">
                      <span
                        className="font-bold shrink-0"
                        style={{ color: item.playerColor }}
                      >
                        {item.playerName}
                      </span>
                      <span
                        className="truncate text-xs"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        {item.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div>
                <div className="font-display text-lg font-bold">
                  Ready to play
                </div>
                <p
                  className="text-xs mt-1 leading-relaxed max-w-[44ch]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {currentLevel.description}. Press Space or click Roll dice to
                  begin your first turn.
                </p>
              </div>
            )}
          </div>

          {/* Zone 3: Printed Score Sheet */}
          <div
            className="p-4 sm:p-5"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--ink-muted)' }}>
                Standings
              </h2>
              <span
                className="font-mono-num text-xs"
                style={{ color: 'var(--ink-muted)' }}
              >
                Turn {totalTurns}
              </span>
            </div>
            <div
              className="divide-y"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              {players.map((p, idx) => {
                const isTurn = idx === currentIdx;
                const progress = Math.min(100, (p.position / BOARD_SIZE) * 100);
                return (
                  <div
                    key={p.config.id}
                    className="py-2 first:pt-0 last:pb-0"
                    style={{ opacity: isTurn ? 1 : 0.78 }}
                  >
                    <div className="flex items-center gap-2">
                      <PlayerAvatar
                        archetype={p.config.archetype}
                        color={p.config.color}
                        accessory={p.config.accessory}
                        size={26}
                        ring={isTurn}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold truncate flex items-center gap-1">
                            {p.config.name}
                            {p.shields > 0 && (
                              <Shield
                                className="w-3.5 h-3.5 shrink-0"
                                style={{ color: 'var(--ladder)' }}
                                aria-label={`${p.shields} shield`}
                              />
                            )}
                          </span>
                          <span
                            className="font-mono-num text-xs whitespace-nowrap"
                            style={{ color: 'var(--ink-muted)' }}
                          >
                            {p.position}/50 ·{' '}
                            <strong style={{ color: 'var(--ink)' }}>
                              {p.score}
                            </strong>
                          </span>
                        </div>
                        <div
                          className="w-full h-1 overflow-hidden mt-1"
                          style={{ backgroundColor: 'var(--surface-muted)' }}
                        >
                          <div
                            className="h-full transition-transform duration-300 origin-left"
                            style={{
                              backgroundColor: p.config.color,
                              transform: `scaleX(${progress / 100})`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Pause Modal */}
      {phase === 'paused' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(12, 22, 24, 0.62)' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
        >
          <div
            className="animate-pop-in w-full max-w-sm rounded-[10px] p-6 text-center"
            style={{
              backgroundColor: 'var(--surface-panel)',
              color: 'var(--ink)',
              border: '2px solid var(--board-frame-edge)',
              boxShadow: '0 22px 48px rgba(0,0,0,0.34)',
            }}
          >
            <h2 id="pause-title" className="font-display text-2xl font-bold">
              Paused
            </h2>
            <p
              className="text-sm mt-1 mb-5"
              style={{ color: 'var(--ink-muted)' }}
            >
              Turn {totalTurns} · {currentLevel.label} mode
            </p>
            <div className="mb-5">
              <div
                className="text-xs font-medium mb-2"
                style={{ color: 'var(--ink-muted)' }}
              >
                Switch difficulty (reshuffles board)
              </div>
              <div
                className="inline-flex flex-wrap justify-center p-1 rounded-[6px] gap-1"
                style={{ backgroundColor: 'var(--surface-muted)' }}
              >
                {DIFFICULTY_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setPrefs((prev) => ({ ...prev, difficulty: id }));
                      startNewGame(id);
                    }}
                    className="px-2.5 py-1.5 rounded-[4px] text-xs font-bold cursor-pointer"
                    style={
                      prefs.difficulty === id
                        ? {
                            backgroundColor:
                              id === 3 ? 'var(--snake)' : 'var(--accent)',
                            color: '#f7f4ec',
                          }
                        : { color: 'var(--ink)' }
                    }
                  >
                    {LEVELS[id].label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setPhase('playing')}
                className="btn-press w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-[6px] text-sm font-bold cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhase('playing');
                  setCustomizerOpen(true);
                }}
                className="btn-flat w-full py-2.5 px-4 rounded-[6px] text-sm font-bold cursor-pointer"
              >
                Customize players
              </button>
              <button
                type="button"
                onClick={() => startNewGame()}
                className="btn-flat w-full py-2.5 px-4 rounded-[6px] text-sm font-bold cursor-pointer"
              >
                Restart &amp; reshuffle
              </button>
              <button
                type="button"
                onClick={returnToTitle}
                className="w-full py-2 px-4 text-xs font-medium cursor-pointer hover:underline"
                style={{ color: 'var(--ink-muted)' }}
              >
                Return to title
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Modal */}
      {phase === 'gameover' && (
        <VictoryScreen
          difficulty={prefs.difficulty}
          players={players}
          winnerIndex={winnerIdx}
          totalTurns={totalTurns}
          onPlayAgain={() => startNewGame()}
          onBackToTitle={returnToTitle}
        />
      )}

      {/* Player Avatar Customizer */}
      <AvatarCustomizer
        open={customizerOpen}
        playerCount={prefs.playerCount}
        players={prefs.players}
        onClose={() => setCustomizerOpen(false)}
        onUpdatePlayer={handleUpdatePlayer}
        onChangePlayerCount={handleChangePlayerCount}
      />
    </div>
  );
}
