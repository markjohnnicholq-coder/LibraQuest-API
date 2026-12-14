// Model = the JavaScript view of ONE table. Column rules live in the migration;
// the model only tells Sequelize how to read and write the table.
// One answer of one player to one question. time_taken is in seconds, measured by the server.
module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Answer',
    {
      answer_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      player_id: { type: DataTypes.INTEGER, allowNull: false },
      question_id: { type: DataTypes.INTEGER, allowNull: false },
      choice_index: { type: DataTypes.INTEGER, allowNull: false },
      time_taken: { type: DataTypes.FLOAT },
      correct: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      stars_earned: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    { tableName: 'answers', timestamps: true, createdAt: 'created_at', updatedAt: false }
  );
