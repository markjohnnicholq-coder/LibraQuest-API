'use strict';

// Week 13 (M3): the server runs the game, so it must remember where the game is.
//   game_sessions.current_position     : the position (1..n) of the question on screen now.
//                                         Empty while the game is in the lobby.
//   game_sessions.question_started_at  : when that question appeared. The server measures every
//                                         answer from this moment; a client never sends a time.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('game_sessions', 'current_position', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn('game_sessions', 'question_started_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('game_sessions', 'question_started_at');
    await queryInterface.removeColumn('game_sessions', 'current_position');
  },
};
