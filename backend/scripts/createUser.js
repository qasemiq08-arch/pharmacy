
require('dotenv').config({ path: 'c:/Users/salam/Documents/trae_projects/pharmacy/backend/config/config.env' });
const User = require('../models/User');
const { sequelize } = require('../config/db');

const createUser = async () => {
  try {
    await sequelize.sync();
    const user = await User.create({
      name: 'Test User',
      email: 'testuser@example.com',
      password: 'password123',
      role: 'user'
    });
    console.log('Test user created successfully:', user.toJSON());
  } catch (error) {
    console.error('Error creating test user:', error);
  } finally {
    await sequelize.close();
  }
};

createUser();
