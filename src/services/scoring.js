// How many stars one answer earns. A pure function: no database, no clock, no req,
// so a unit test can call it with any numbers (M4).
//
//   stars = round(BASE_STARS × (1 − elapsed / (2 × limit)))
//
// A correct answer at once earns 100 stars; a correct answer at the last moment earns 50.
// A wrong answer, or one that arrives after the time limit, earns 0.
// elapsedMs is measured by the server from question_started_at; a client never sends it.
const BASE_STARS = 100;

function pointsFor(question, isCorrect, elapsedMs) {
  const limitMs = question.time_limit_sec * 1000;
  if (!isCorrect) return 0;
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0 || elapsedMs > limitMs) return 0;
  return Math.round(BASE_STARS * (1 - elapsedMs / (2 * limitMs)));
}

module.exports = { BASE_STARS, pointsFor };
