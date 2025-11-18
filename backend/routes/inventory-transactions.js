const express = require('express');
const {
  getInventoryTransactions,
  createInventoryTransaction,
} = require('../controllers/inventoryTransactions');

const router = express.Router();

const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { check } = require('express-validator');

router
  .route('/')
  .get(protect, getInventoryTransactions)
  .post(
    protect,
    authorize('admin'),
    validate([
      check('product').optional().isInt({ min: 1 }),
      check('productId').optional().isInt({ min: 1 }),
      check('type').isIn(['in', 'out', 'adjust', 'sale', 'return', 'reserve', 'release']),
      check('quantity').optional().isFloat({ min: 0 }),
      check('newStock').optional().isFloat({ min: 0 }),
    ]),
    createInventoryTransaction
  );

module.exports = router;
