'use strict';

// Week 13 (M2): numbers the seeded questions 1..n inside each set, in the order
// they were inserted. Only questions that have no position yet are changed, so
// running it twice changes nothing.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      UPDATE questions AS q
         SET position = numbered.n
        FROM (SELECT question_id,
                     ROW_NUMBER() OVER (PARTITION BY set_id ORDER BY question_id) AS n
                FROM questions) AS numbered
       WHERE q.question_id = numbered.question_id
         AND q.position IS NULL;
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('UPDATE questions SET position = NULL;');
  },
};
