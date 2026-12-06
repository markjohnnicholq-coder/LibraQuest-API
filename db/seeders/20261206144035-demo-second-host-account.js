'use strict';

// A second host, to prove that one host cannot change another host's question sets.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert('users', [
      {
        school_id: '2099-0007',
        full_name: 'Prof. Shelfmark Host',
        email: 'host2@school.test',
        role: 'host',
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { school_id: '2099-0007' }, {});
  },
};
