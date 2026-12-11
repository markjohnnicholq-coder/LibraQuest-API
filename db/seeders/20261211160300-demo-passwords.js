'use strict';

// Week 12: every demo account gets the same demo password (see "Demo accounts"
// in the README). Only accounts that have no password yet are changed.
const password = require('../../src/security/password');

const DEMO_PASSWORD = 'LibraQuest-2026';
const DEMO_IDS = ['2099-0001', '2099-0002', '2099-0003', '2099-0004', '2099-0005', '2099-0006', '2099-0007', '2099-0008'];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const hash = await password.hash(DEMO_PASSWORD);
    await queryInterface.bulkUpdate('users', { password_hash: hash }, { password_hash: null });
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate('users', { password_hash: null }, { school_id: DEMO_IDS });
  },
};
