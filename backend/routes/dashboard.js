const express = require('express');
const {
  getDashboardData,
} = require('../controllers/dashboard');

const router = express.Router();

const { protect, authorize } = require('../middleware/auth');

router
  .route('/')
  .get(protect, authorize('admin', 'user'), getDashboardData);

module.exports = router;
