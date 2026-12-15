process.env.NODE_ENV = 'test';

const { sequelize } = require('../src/models');

beforeEach(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});
