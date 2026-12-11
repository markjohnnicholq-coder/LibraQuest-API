'use strict';

// Week 12: every account gets a password hash. bcrypt always makes 60 characters.
// allowNull true: accounts made before Week 12 have no password until the
// demo-passwords seeder gives them one.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('users', 'password_hash', {
      type: Sequelize.STRING(60),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('users', 'password_hash');
  },
};
