module.exports = {
  up: async ({ context: queryInterface }) => {
    const { Sequelize } = queryInterface.sequelize;
    await queryInterface.createTable('JournalEntries', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      eventType: { type: Sequelize.STRING, allowNull: false },
      referenceType: { type: Sequelize.STRING },
      referenceId: { type: Sequelize.INTEGER },
      amount: { type: Sequelize.DECIMAL(10, 2) },
      meta: { type: Sequelize.JSONB },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
  },
  down: async ({ context: queryInterface }) => {
    await queryInterface.dropTable('JournalEntries');
  },
};