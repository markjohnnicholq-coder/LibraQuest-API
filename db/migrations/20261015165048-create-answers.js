'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('answers', {
      answer_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      player_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'players', key: 'player_id' },
        onDelete: 'CASCADE',
      },
      question_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'questions', key: 'question_id' },
        onDelete: 'CASCADE',
      },
      choice_index: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      time_taken: {
        type: Sequelize.FLOAT,
        allowNull: true,
      },
      correct: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      stars_earned: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now'),
      },
    });

    // A player gets one try per question: no answering again to farm stars.
    await queryInterface.addConstraint('answers', {
      type: 'unique',
      name: 'uq_answers_one_per_question',
      fields: ['player_id', 'question_id'],
    });

    await queryInterface.addConstraint('answers', {
      type: 'check',
      name: 'ck_answers_stars_earned_not_negative',
      fields: ['stars_earned'],
      where: { stars_earned: { [Sequelize.Op.gte]: 0 } },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('answers');
  },
};
