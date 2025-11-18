const express = require('express');
const {
  getTransactions,
  createTransaction,
} = require('../controllers/transactions');

const router = express.Router();

const { protect } = require('../middleware/auth');

router
  .route('/')
  .get(protect, getTransactions)
  .post(protect, createTransaction);

module.exports = router;