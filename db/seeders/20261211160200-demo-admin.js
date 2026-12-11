'use strict';

// Week 12: one ADMIN account, so the collection can test GET /users and
// PATCH /users/:id/role. Its password comes from the demo-passwords seeder.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert('users', [
      {
        school_id: '2099-0008',
        full_name: 'Library Admin',
        email: 'admin@school.test',
        role: 'ADMIN',
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { school_id: '2099-0008' }, {});
  },
};
