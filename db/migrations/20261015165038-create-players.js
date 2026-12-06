'use strict';

// A player is one account's seat in one LibraQuest game session.
// Stars are what a player collects for fast, correct answers; total_stars is the
// running sum of answers.stars_earned and is what the leaderboard ranks by.
// A player has completed the game once finished_at is set: the moment they have
// answered every question in the session (see "What completed means" in README).

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('players', {
      player_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      session_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'game_sessions', key: 'session_id' },
        onDelete: 'CASCADE', // a seat means nothing once its game session is gone
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'user_id' },
        onDelete: 'RESTRICT', // keep a student's game history: block deleting their account
      },
      nickname: {
        type: Sequelize.STRING(16), // short enough for one leaderboard row on a phone
        allowNull: false,
      },
      total_stars: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      finished_at: {
        type: Sequelize.DATE,
        allowNull: true, // null while the player still has questions left
      },
      joined_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now'),
      },
    });

    // Rejoin rule: a student who drops out and comes back gets their old seat,
    // so one account can hold only one seat in a game session.
    await queryInterface.addConstraint('players', {
      type: 'unique',
      name: 'uq_players_one_seat_per_account',
      fields: ['session_id', 'user_id'],
    });

    // Two players in the same session cannot show the same name on the leaderboard.
    await queryInterface.addConstraint('players', {
      type: 'unique',
      name: 'uq_players_nickname_per_session',
      fields: ['session_id', 'nickname'],
    });

    await queryInterface.addConstraint('players', {
      type: 'check',
      name: 'ck_players_total_stars_not_negative',
      fields: ['total_stars'],
      where: { total_stars: { [Sequelize.Op.gte]: 0 } },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('players');
  },
};
