'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('game_sessions', {
      session_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      host_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'user_id' },
        onDelete: 'RESTRICT',
      },
      question_set_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'question_sets', key: 'set_id' },
        onDelete: 'RESTRICT',
      },
      join_code: {
        type: Sequelize.STRING(6),
        allowNull: false,
        unique: true,
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'LOBBY',
      },
      started_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      ended_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now'),
      },
    });

    // Players type the join code on their phones, so it must be exactly 6 digits.
    await queryInterface.addConstraint('game_sessions', {
      type: 'check',
      name: 'ck_game_sessions_join_code_six_digits',
      fields: ['join_code'],
      where: { join_code: { [Sequelize.Op.regexp]: '^[0-9]{6}$' } },
    });

    // Status lifecycle: LOBBY (waiting for players) -> ACTIVE (questions running) -> CLOSED (ended).
    await queryInterface.addConstraint('game_sessions', {
      type: 'check',
      name: 'ck_game_sessions_status_valid',
      fields: ['status'],
      where: { status: { [Sequelize.Op.in]: ['LOBBY', 'ACTIVE', 'CLOSED'] } },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('game_sessions');
  },
};
