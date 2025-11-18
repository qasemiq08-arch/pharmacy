const express = require('express');
const {
  createReturn,
  getReturns,
} = require('../controllers/returns');

const router = express.Router();

const { protect } = require('../middleware/auth');

router.route('/').get(protect, getReturns).post(protect, createReturn);

module.exports = router;