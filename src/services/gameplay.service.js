// Week 13 (M3): the rules of playing a LibraQuest game. The server decides the time and
// the score; a client only says which question and which choice. Never touches req or res.
const { sequelize } = require('../models');
const gameSessionService = require('./game-session.service');
const playerRepository = require('../repositories/player.repository');
const questionRepository = require('../repositories/question.repository');
const answerRepository = require('../repositories/answer.repository');
const { pointsFor } = require('./scoring');
const { badRequest, forbidden, notFound, conflict } = require('../errors/app-error');

function assertRunning(gameSession) {
  if (gameSession.status !== 'ACTIVE') {
    throw conflict('SESSION_NOT_RUNNING', `This game is ${gameSession.status}: questions are answered only while it is ACTIVE.`);
  }
}

async function currentQuestionOf(gameSession) {
  const question = await questionRepository.findAtPosition(gameSession.question_set_id, gameSession.current_position);
  if (!question) {
    throw notFound('QUESTION_NOT_FOUND', `This game's question set has no question ${gameSession.current_position}.`);
  }
  return question;
}

// Rule: the question on screen now. Only its players, its host or an admin may read it,
// and the reply never says which choice is correct.
async function currentQuestion(code, user) {
  const gameSession = await gameSessionService.findOrFail(code);
  assertRunning(gameSession);
  const isHost = gameSession.host_id === user.user_id || user.role === 'ADMIN';
  if (!isHost && !(await playerRepository.findSeat(gameSession.session_id, user.user_id))) {
    throw forbidden('Join this game first: only its players and its host may see its questions.');
  }
  const question = await currentQuestionOf(gameSession);
  const total = await questionRepository.countBySet(gameSession.question_set_id);
  return { gameSession, question, total };
}

// Rule: one answer per player per question, checked in this order:
//   the game is running (409), the caller has a seat (403),
//   it is the current question (409), the choice belongs to it (400).
// The answer and the new score are saved together, in one transaction.
async function answer(code, { question_id: questionId, choice_id: choiceId }, user) {
  const receivedAt = Date.now(); // the server's clock, the moment the answer arrived

  const gameSession = await gameSessionService.findOrFail(code);
  assertRunning(gameSession);

  const player = await playerRepository.findSeat(gameSession.session_id, user.user_id);
  if (!player) throw forbidden('Only a player seated in this game may answer.');

  const question = await currentQuestionOf(gameSession);
  if (question.question_id !== questionId) {
    throw conflict('NOT_CURRENT_QUESTION', `Question ${questionId} is not the question on screen now.`);
  }

  const choices = question.choices || [];
  if (choiceId > choices.length) {
    throw badRequest('INVALID_CHOICE', `This question has ${choices.length} choices: choice_id must be 1 to ${choices.length}.`);
  }

  const choiceIndex = choiceId - 1;
  const elapsedMs = receivedAt - new Date(gameSession.question_started_at).getTime();
  const isCorrect = choiceIndex === question.correct_index;
  const points = pointsFor(question, isCorrect, elapsedMs);
  const total = await questionRepository.countBySet(gameSession.question_set_id);

  // A second answer to the same question breaks uq_answers_one_per_question here:
  // the whole transaction rolls back and the client hears 409 ALREADY_ANSWERED.
  const saved = await sequelize.transaction(async (t) => {
    await answerRepository.create({
      player_id: player.player_id,
      question_id: question.question_id,
      choice_index: choiceIndex,
      time_taken: elapsedMs / 1000,
      correct: isCorrect,
      stars_earned: points,
    }, { transaction: t });
    if (points > 0) await playerRepository.addStars(player.player_id, points, { transaction: t });
    if ((await answerRepository.countByPlayer(player.player_id, { transaction: t })) >= total) {
      await playerRepository.markFinished(player.player_id, { transaction: t });
    }
    return playerRepository.findById(player.player_id, { transaction: t });
  });

  return {
    question_id: question.question_id,
    choice_id: choiceId,
    correct: isCorrect,
    points,
    score: saved.total_stars,
    completed: saved.finished_at !== null,
  };
}

// Rule: most stars first; equal stars share a rank: 1, 2, 2, 4.
function rank(players) {
  let previous = null;
  let currentRank = 0;
  return players.map((player, i) => {
    if (player.total_stars !== previous) currentRank = i + 1;
    previous = player.total_stars;
    return {
      rank: currentRank,
      nickname: player.nickname,
      score: player.total_stars,
      completed: player.finished_at !== null,
    };
  });
}

// Rule: anyone may see a game's leaderboard (nicknames and stars only, like /players).
async function leaderboard(code, limit = 10) {
  const gameSession = await gameSessionService.findOrFail(code);
  const players = await playerRepository.listBySession(gameSession.session_id); // stars desc, then joined first
  return { rows: rank(players).slice(0, limit), total: players.length, limit };
}

module.exports = { currentQuestion, answer, leaderboard, rank };
