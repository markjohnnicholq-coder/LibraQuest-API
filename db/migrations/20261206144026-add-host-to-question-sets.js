'use strict';

// Module 1 owner rule: every question set belongs to the host who made it.
// host_id may be NULL in the table only because the Week 10 seeder (already
// pushed, so it is not edited) inserts a set without an owner. The API always
// fills host_id from the caller, and the demo-question-set-owner seeder gives
// the seeded set its owner.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('question_sets', 'host_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'users', key: 'user_id' },
      onDelete: 'RESTRICT', // deleting a host must not wipe out the sets they wrote
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('question_sets', 'host_id');
  },
};
