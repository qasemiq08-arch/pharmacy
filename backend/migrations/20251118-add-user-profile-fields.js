module.exports = {
  up: async ({ context: queryInterface }) => {
    const { Sequelize } = queryInterface.sequelize;
    await queryInterface.addColumn('Users', 'phone', { type: Sequelize.STRING, allowNull: true }).catch(() => {});
    await queryInterface.addColumn('Users', 'address', { type: Sequelize.TEXT, allowNull: true }).catch(() => {});
    await queryInterface.addColumn('Users', 'avatarUrl', { type: Sequelize.STRING, allowNull: true }).catch(() => {});
  },
  down: async ({ context: queryInterface }) => {
    await queryInterface.removeColumn('Users', 'phone').catch(() => {});
    await queryInterface.removeColumn('Users', 'address').catch(() => {});
    await queryInterface.removeColumn('Users', 'avatarUrl').catch(() => {});
  },
};