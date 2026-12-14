// UNIT tests of the scoring rule (src/services/scoring.js). pointsFor is a pure
// function: no database and no clock, so the edges can be tested exactly.
const { pointsFor, BASE_STARS } = require('../../src/services/scoring');

const question = { time_limit_sec: 20 }; // limit = 20 000 ms

test('a correct answer at 0 ms earns the full 100 stars', () => {
  expect(pointsFor(question, true, 0)).toBe(BASE_STARS);
  expect(BASE_STARS).toBe(100);
});

test('a correct answer exactly at the time limit earns half', () => {
  expect(pointsFor(question, true, 20000)).toBe(50);
});

test('a correct answer half-way earns 75 (the README example)', () => {
  expect(pointsFor(question, true, 10000)).toBe(75);
});

test('a wrong answer earns 0, even at once', () => {
  expect(pointsFor(question, false, 0)).toBe(0);
});

test('a correct answer 1 ms after the limit earns 0', () => {
  expect(pointsFor(question, true, 20001)).toBe(0);
});

test('a time that makes no sense earns 0', () => {
  expect(pointsFor(question, true, -1)).toBe(0);
  expect(pointsFor(question, true, Number.NaN)).toBe(0);
});
