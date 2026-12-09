// Model = the JavaScript view of ONE table. Column rules live in the migration;
// the model only tells Sequelize how to read and write the table.
module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Player',
    {
      player_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      session_id: { type: DataTypes.INTEGER, allowNull: false },
      user_id: { type: DataTypes.INTEGER, allowNull: false },
      nickname: { type: DataTypes.STRING(16), allowNull: false },
      total_stars: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      finished_at: { type: DataTypes.DATE },
    },
    { tableName: 'players', timestamps: true, createdAt: 'joined_at', updatedAt: false }
  );
