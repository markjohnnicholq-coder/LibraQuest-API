// Model = the JavaScript view of ONE table. Column rules live in the migration;
// the model only tells Sequelize how to read and write the table.
module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'QuestionSet',
    {
      set_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      host_id: { type: DataTypes.INTEGER },
      title: { type: DataTypes.STRING(80), allowNull: false },
      description: { type: DataTypes.TEXT },
      subject: { type: DataTypes.STRING(50) },
      grade_level: { type: DataTypes.STRING(20) },
      cover_url: { type: DataTypes.STRING(255) }, // Week 13: set by PUT /question-sets/:id/cover
    },
    { tableName: 'question_sets', timestamps: true, createdAt: 'created_at', updatedAt: false }
  );
