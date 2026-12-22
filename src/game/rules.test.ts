import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS } from './elements';
import {
  BOARD_SIZE,
  DIFFICULTY_IDS,
  JUMPS,
  LADDERS,
  LEVELS,
  SNAKES,
  buildBouncePath,
  buildMovePath,
  calculateTurnPoints,
  generateBoardElements,
  generateChoices,
  getBoardSquaresInGridOrder,
  getElementForSquare,
  getJumpDestination,
  isCloseSpelling,
  isCorrectElementAnswer,
  isLadderSquare,
  isSnakeSquare,
  levenshteinDistance,
  resolveRoll,
  squareToPercent,
  squareToXY,
} from './rules';

test('board is 50 squares with balanced 5 ladders and 5 snakes inside bounds', () => {
  assert.equal(BOARD_SIZE, 50);
  assert.equal(LADDERS.length, 5);
  assert.equal(SNAKES.length, 5);
  assert.equal(isSnakeSquare(49), true);
  assert.equal(isSnakeSquare(3), false);
  assert.equal(isLadderSquare(3), true);
  assert.equal(isLadderSquare(49), false);
  for (const [from, to] of Object.entries(JUMPS)) {
    const f = Number(from);
    assert.ok(f >= 1 && f < BOARD_SIZE);
    assert.ok(to >= 1 && to <= BOARD_SIZE);
  }
});

test('extreme difficulty disables hints and disables answer reveal on wrong', () => {
  assert.deepEqual(DIFFICULTY_IDS, [0, 1, 2, 3]);
  assert.equal(LEVELS[3].label, 'Extreme');
  assert.equal(LEVELS[3].hintsEnabled, false);
  assert.equal(LEVELS[3].revealAnswerOnWrong, false);
  assert.equal(LEVELS[3].poolSize, 100);
  assert.equal(LEVELS[2].hintsEnabled, true);
  assert.equal(LEVELS[2].revealAnswerOnWrong, true);
});

test('elements dataset has 100 unique symbols and sequential atomic numbers', () => {
  assert.equal(ELEMENTS.length, 100);
  const symbols = new Set(ELEMENTS.map((e) => e.symbol));
  assert.equal(symbols.size, 100);
  assert.equal(ELEMENTS[0].symbol, 'H');
  assert.equal(ELEMENTS[99].symbol, 'Fm');
});

test('squareToXY follows serpentine 10x5 ordering inside 100x50 space', () => {
  assert.deepEqual(squareToXY(0), [5, 45]);
  assert.deepEqual(squareToXY(1), [5, 45]);
  assert.deepEqual(squareToXY(10), [95, 45]);
  assert.deepEqual(squareToXY(11), [95, 35]);
  assert.deepEqual(squareToXY(20), [5, 35]);
  assert.deepEqual(squareToXY(41), [5, 5]);
  assert.deepEqual(squareToXY(50), [95, 5]);
  assert.deepEqual(squareToPercent(50), [95, 10]);
  assert.deepEqual(squareToPercent(1), [5, 90]);
});

test('getBoardSquaresInGridOrder starts at 41 top-left and ends at 10 bottom-right', () => {
  const order = getBoardSquaresInGridOrder();
  assert.equal(order.length, 50);
  assert.equal(order[0], 41);
  assert.equal(order[9], 50);
  assert.equal(order[40], 1);
  assert.equal(order[49], 10);
});

test('generateBoardElements randomizes boards and avoids adjacent duplicates', () => {
  let seedA = 1;
  const rngA = () => {
    seedA = (seedA * 16807) % 2147483647;
    return seedA / 2147483647;
  };
  let seedB = 99991;
  const rngB = () => {
    seedB = (seedB * 16807) % 2147483647;
    return seedB / 2147483647;
  };

  const boardA = generateBoardElements(2, rngA);
  const boardB = generateBoardElements(2, rngB);
  assert.equal(boardA.length, 50);
  assert.equal(new Set(boardA.map((e) => e.number)).size, 50);
  assert.notDeepEqual(
    boardA.map((e) => e.number),
    boardB.map((e) => e.number)
  );

  // Easy pool repeats across 50 squares without adjacent identical elements
  const easy = generateBoardElements(0, rngA);
  assert.equal(easy.length, 50);
  for (let i = 1; i < easy.length; i++) {
    assert.notEqual(easy[i].number, easy[i - 1].number);
  }
  assert.ok(easy.every((e) => e.number <= 20));
});

test('buildMovePath returns sequential stepped squares', () => {
  assert.deepEqual(buildMovePath(0, 4), [1, 2, 3, 4]);
  assert.deepEqual(buildMovePath(18, 21), [19, 20, 21]);
  assert.deepEqual(buildMovePath(49, 50), [50]);
  assert.deepEqual(buildMovePath(10, 10), []);
});

test('element answer validation accepts case-insensitivity and UK/US alternate spellings', () => {
  const aluminum = ELEMENTS[12];
  const sulfur = ELEMENTS[15];
  const cesium = ELEMENTS[54];

  assert.equal(isCorrectElementAnswer('aluminum', aluminum), true);
  assert.equal(isCorrectElementAnswer('  AlUmInIuM ', aluminum), true);
  assert.equal(isCorrectElementAnswer('sulphur', sulfur), true);
  assert.equal(isCorrectElementAnswer('Sulfur', sulfur), true);
  assert.equal(isCorrectElementAnswer('caesium', cesium), true);
  assert.equal(isCorrectElementAnswer('gold', aluminum), false);
  assert.equal(isCorrectElementAnswer('', aluminum), false);
});

test('close spelling detection flags near-misses without accepting wrong answers', () => {
  const phosphorus = ELEMENTS[14];
  assert.equal(levenshteinDistance('phosporus', 'phosphorus'), 1);
  assert.equal(isCloseSpelling('phosporus', phosphorus), true);
  assert.equal(isCloseSpelling('phosphorus', phosphorus), false);
  assert.equal(isCloseSpelling('iron', phosphorus), false);
});

test('getElementForSquare reads randomized boardElements when supplied', () => {
  const sample = [ELEMENTS[78], ELEMENTS[46]]; // Au, Ag
  assert.equal(getElementForSquare(1, 0, sample).symbol, 'Au');
  assert.equal(getElementForSquare(2, 0, sample).symbol, 'Ag');
});

test('generateChoices always returns 4 unique options containing target', () => {
  const target = ELEMENTS[6];
  const seq = [0.05, 0.25, 0.25, 0.55, 0.85];
  let i = 0;
  const choices = generateChoices(target, 20, () => seq[i++ % seq.length]);
  assert.equal(choices.length, 4);
  assert.equal(new Set(choices).size, 4);
  assert.ok(choices.includes('Nitrogen'));
});

test('resolveRoll bounces back past 50 and buildBouncePath matches step sequence', () => {
  assert.deepEqual(resolveRoll(47, 3), { target: 50, overshoot: false });
  assert.deepEqual(resolveRoll(48, 5), { target: 47, overshoot: true });
  assert.deepEqual(resolveRoll(47, 4), { target: 49, overshoot: true });
  assert.deepEqual(resolveRoll(49, 6), { target: 45, overshoot: true });
  assert.deepEqual(buildBouncePath(48, 5), [49, 50, 49, 48, 47]);
  assert.deepEqual(buildBouncePath(47, 4), [48, 49, 50, 49]);
  assert.deepEqual(buildBouncePath(47, 3), [48, 49, 50]);
  assert.equal(getJumpDestination(3), 18);
  assert.equal(getJumpDestination(49), 32);
  assert.equal(getJumpDestination(12), null);
});

test('calculateTurnPoints rewards speed and streak and penalizes hint', () => {
  const fastNoHint = calculateTurnPoints(1, 12, 12, 3, false);
  const slowNoHint = calculateTurnPoints(1, 1, 12, 1, false);
  const fastWithHint = calculateTurnPoints(1, 12, 12, 3, true);

  assert.ok(fastNoHint > slowNoHint);
  assert.ok(fastNoHint > fastWithHint);
});
