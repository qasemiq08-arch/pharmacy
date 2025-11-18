const express = require('express');
const { getPurchaseOrders, createPurchaseOrder } = require('../controllers/purchaseOrders');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router
  .route('/')
  .get(protect, getPurchaseOrders)
  .post(protect, authorize('admin'), createPurchaseOrder);

module.exports = router;
