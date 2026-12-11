'use strict';

// Week 13 (M2):
//   question_sets.cover_url : the picture uploaded with PUT /question-sets/:id/cover (may be empty)
//   questions.position      : the order of a question in its set, 1..n, always set by the server.
//                             May be empty only because the Week 10 seeder inserts questions after
//                             this migration; the question-positions seeder numbers them.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('question_sets', 'cover_url', {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
    await queryInterface.addColumn('questions', 'position', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('questions', 'position');
    await queryInterface.removeColumn('question_sets', 'cover_url');
  },
};
