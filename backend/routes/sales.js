const express = require('express');
const {
  getSales,
  createSale,
} = require('../controllers/sales');

const router = express.Router();

const { protect } = require('../middleware/auth');

router
  .route('/')
  .get(protect, getSales)
  .post(protect, createSale);

module.exports = router;