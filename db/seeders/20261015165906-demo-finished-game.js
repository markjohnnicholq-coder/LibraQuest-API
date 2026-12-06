'use strict';

// One LibraQuest game that has ended, so GET /results has something to report.
//
// Awkward cases, on purpose:
//   - a tie: BeaBookworm and CarloSmart both finish with 120 stars, by different paths
//   - a wrong answer that still completes: Bea misses question 3 but answered every
//     question, so she completed (README: incorrect answers still count)
//   - a player who left early: DianaRacer answers question 1, then drops out
//   - an account that never joined a game: Evan Cruz (2099-0006)
//
// Stars: each player's total_stars is the sum of their answers' stars_earned.

const JOIN_CODE = '482913';
const SET_TITLE = 'Dewey Decimal & Library Basics';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;

    // Already seeded? Then do nothing, so db:seed can run twice safely.
    const [existing] = await sequelize.query(
      'SELECT session_id FROM game_sessions WHERE join_code = :code',
      { replacements: { code: JOIN_CODE } }
    );
    if (existing.length > 0) return;

    // 1. Find the parents that earlier seeders created. Never type an ID.
    const [users] = await sequelize.query(
      `SELECT user_id, school_id FROM users
        WHERE school_id IN ('2099-0001', '2099-0002', '2099-0003', '2099-0004', '2099-0005')`
    );
    const userId = Object.fromEntries(users.map((u) => [u.school_id, u.user_id]));

    const [[set]] = await sequelize.query(
      'SELECT set_id FROM question_sets WHERE title = :title',
      { replacements: { title: SET_TITLE } }
    );
    const [questions] = await sequelize.query(
      'SELECT question_id FROM questions WHERE set_id = :setId ORDER BY question_id',
      { replacements: { setId: set.set_id } }
    );
    const [q1, q2, q3] = questions.map((q) => q.question_id);

    // 2. A game that has ended: CLOSED, with ended_at filled in.
    await queryInterface.bulkInsert('game_sessions', [
      {
        host_id: userId['2099-0001'],
        question_set_id: set.set_id,
        join_code: JOIN_CODE,
        status: 'CLOSED',
        started_at: new Date('2026-10-15T08:00:00Z'),
        ended_at: new Date('2026-10-15T08:25:00Z'),
        created_at: new Date(),
      },
    ]);
    const [[session]] = await sequelize.query(
      'SELECT session_id FROM game_sessions WHERE join_code = :code',
      { replacements: { code: JOIN_CODE } }
    );

    // 3. The players. finished_at set = completed; DianaRacer left, so hers is null.
    await queryInterface.bulkInsert('players', [
      { session_id: session.session_id, user_id: userId['2099-0002'], nickname: 'AlexSpeed',   total_stars: 150, finished_at: new Date('2026-10-15T08:24:10Z'), joined_at: new Date('2026-10-15T08:00:05Z') },
      { session_id: session.session_id, user_id: userId['2099-0003'], nickname: 'BeaBookworm', total_stars: 120, finished_at: new Date('2026-10-15T08:24:40Z'), joined_at: new Date('2026-10-15T08:00:10Z') },
      { session_id: session.session_id, user_id: userId['2099-0004'], nickname: 'CarloSmart',  total_stars: 120, finished_at: new Date('2026-10-15T08:24:55Z'), joined_at: new Date('2026-10-15T08:00:15Z') },
      { session_id: session.session_id, user_id: userId['2099-0005'], nickname: 'DianaRacer',  total_stars: 30,  finished_at: null,                              joined_at: new Date('2026-10-15T08:01:00Z') },
    ]);
    const [players] = await sequelize.query(
      'SELECT player_id, nickname FROM players WHERE session_id = :sessionId',
      { replacements: { sessionId: session.session_id } }
    );
    const playerId = Object.fromEntries(players.map((p) => [p.nickname, p.player_id]));

    // 4. Their answers. Faster correct answers earn more stars; wrong answers earn none.
    const answer = (nickname, questionId, choiceIndex, timeTaken, correct, stars) => ({
      player_id: playerId[nickname],
      question_id: questionId,
      choice_index: choiceIndex,
      time_taken: timeTaken,
      correct,
      stars_earned: stars,
      created_at: new Date(),
    });

    await queryInterface.bulkInsert('answers', [
      // AlexSpeed: all correct and fast, 50 + 50 + 50 = 150
      answer('AlexSpeed', q1, 0, 4.5, true, 50),
      answer('AlexSpeed', q2, 0, 5.1, true, 50),
      answer('AlexSpeed', q3, 0, 4.8, true, 50),
      // BeaBookworm: two quick correct answers, misses question 3: 60 + 60 + 0 = 120
      answer('BeaBookworm', q1, 0, 3.2, true, 60),
      answer('BeaBookworm', q2, 0, 3.9, true, 60),
      answer('BeaBookworm', q3, 2, 12.4, false, 0),
      // CarloSmart: all correct but slower, 40 + 40 + 40 = 120 (ties Bea)
      answer('CarloSmart', q1, 0, 6.2, true, 40),
      answer('CarloSmart', q2, 0, 7.0, true, 40),
      answer('CarloSmart', q3, 0, 6.8, true, 40),
      // DianaRacer: answers question 1, then leaves the game: 30
      answer('DianaRacer', q1, 0, 9.5, true, 30),
    ]);
  },

  async down(queryInterface) {
    // Deleting the game also deletes its players and their answers (ON DELETE CASCADE).
    await queryInterface.bulkDelete('game_sessions', { join_code: JOIN_CODE }, {});
  },
};
