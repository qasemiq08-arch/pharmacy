const express = require('express');
const router = express.Router();
const { 
  createOrder, 
  getOrders, 
  getOrderById, 
  updateOrderStatus, 
  getOrderStats 
} = require('../controllers/orders');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { check } = require('express-validator');

// مسیرهای سفارشات
router.post('/', protect, validate([check('cartId').isInt({ min: 1 })]), createOrder);
router.get('/', protect, authorize('admin'), getOrders);
router.get('/stats', protect, authorize('admin'), getOrderStats);
router.get('/:id', protect, getOrderById);
router.put('/:id/status', protect, authorize('admin'), validate([check('newStatus').isString()]), updateOrderStatus);

module.exports = router;