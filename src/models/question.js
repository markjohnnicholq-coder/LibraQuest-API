// Model = the JavaScript view of ONE table. Column rules live in the migration;
// the model only tells Sequelize how to read and write the table.
// choices holds the choice texts in order; correct_index points at the right one.
module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Question',
    {
      question_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      set_id: { type: DataTypes.INTEGER, allowNull: false },
      question_text: { type: DataTypes.TEXT, allowNull: false },
      type: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'multiple_choice' },
      choices: { type: DataTypes.JSON, allowNull: false },
      correct_index: { type: DataTypes.INTEGER, allowNull: false },
      time_limit_sec: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 30 },
      position: { type: DataTypes.INTEGER },
    },
    { tableName: 'questions', timestamps: true, createdAt: 'created_at', updatedAt: false }
  );
