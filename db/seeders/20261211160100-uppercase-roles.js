'use strict';

// Week 12: roles are PLAYER, HOST and ADMIN from now on. The Week 10 and Week 11
// seeders wrote them in lower case and are not edited, so this seeder runs after
// them and turns every role into upper case.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query('UPDATE users SET role = UPPER(role);');
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('UPDATE users SET role = LOWER(role);');
  },
};
