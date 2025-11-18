const { Umzug, SequelizeStorage } = require('umzug');
const { sequelize } = require('./db');

const umzug = new Umzug({
  // Use path relative to backend working directory
  migrations: { glob: 'migrations/*.js' },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
});

module.exports = { umzug };