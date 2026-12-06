'use strict';

// One question set and its questions, for the demo game to use.
// Runs after demo-users and before demo-finished-game: parents first.

const SET_TITLE = 'Dewey Decimal & Library Basics';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;

    // Already seeded? Then do nothing, so db:seed can run twice safely.
    const [existing] = await sequelize.query(
      'SELECT set_id FROM question_sets WHERE title = :title',
      { replacements: { title: SET_TITLE } }
    );
    if (existing.length > 0) return;

    // 1. The question set (the parent).
    await queryInterface.bulkInsert('question_sets', [
      {
        title: SET_TITLE,
        description: 'Foundational library classification questions',
        subject: 'Library Science',
        grade_level: 'College',
        created_at: new Date(),
      },
    ]);

    // 2. Ask the database for its ID: never type an ID.
    const [[set]] = await sequelize.query(
      'SELECT set_id FROM question_sets WHERE title = :title',
      { replacements: { title: SET_TITLE } }
    );

    // 3. Its questions. choices is a JSON column, so send it as JSON text.
    await queryInterface.bulkInsert('questions', [
      {
        set_id: set.set_id,
        question_text: 'Which Dewey Decimal class covers Philosophy and Psychology?',
        type: 'multiple_choice',
        choices: JSON.stringify(['100', '200', '300', '500']),
        correct_index: 0,
        time_limit_sec: 30,
        created_at: new Date(),
      },
      {
        set_id: set.set_id,
        question_text: 'What is the main purpose of the Online Public Access Catalog (OPAC)?',
        type: 'multiple_choice',
        choices: JSON.stringify(['Search library holdings', 'Borrow money', 'Reserve cafeteria food', 'Print ID cards']),
        correct_index: 0,
        time_limit_sec: 30,
        created_at: new Date(),
      },
      {
        set_id: set.set_id,
        question_text: 'Where in the library are Philippine historical documents kept?',
        type: 'multiple_choice',
        choices: JSON.stringify(['Filipiniana Section', 'General Fiction', 'Science Lab', 'Periodicals']),
        correct_index: 0,
        time_limit_sec: 30,
        created_at: new Date(),
      },
    ]);
  },

  async down(queryInterface) {
    // Deleting the set also deletes its questions (questions.set_id is ON DELETE CASCADE).
    await queryInterface.bulkDelete('question_sets', { title: SET_TITLE }, {});
  },
};
