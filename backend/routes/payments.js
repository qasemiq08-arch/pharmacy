const express = require('express');
const router = express.Router();
const { 
  createPayment, 
  getPaymentById, 
  getPayments, 
  refundPayment, 
  getPaymentStats 
} = require('../controllers/payments');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { check } = require('express-validator');

// مسیرهای پرداخت
router.post(
  '/',
  protect,
  validate([
    check('orderId').isInt({ min: 1 }),
    check('amount').isFloat({ min: 0 }),
    check('method').isString(),
  ]),
  createPayment
);
router.get('/', protect, authorize('admin'), getPayments);
router.get('/stats', protect, authorize('admin'), getPaymentStats);
router.get('/:id', protect, authorize('admin'), getPaymentById);
router.post(
  '/:id/refund',
  protect,
  authorize('admin'),
  validate([check('amount').optional().isFloat({ min: 0 })]),
  refundPayment
);

module.exports = router;