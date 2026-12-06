'use strict';

// Gives the seeded question set its owner: the first host, 2099-0001.
// The owner's id is asked from the database, never typed.

const SET_TITLE = 'Dewey Decimal & Library Basics';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(
      `UPDATE question_sets
          SET host_id = (SELECT user_id FROM users WHERE school_id = '2099-0001')
        WHERE title = :title AND host_id IS NULL`,
      { replacements: { title: SET_TITLE } }
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      'UPDATE question_sets SET host_id = NULL WHERE title = :title',
      { replacements: { title: SET_TITLE } }
    );
  },
};
