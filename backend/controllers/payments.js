const asyncHandler = require('../middleware/async');
const ErrorResponse = require('../utils/errorResponse');
const { sequelize } = require('../config/db');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const { createMovement } = require('../services/inventoryService');
const { ok, created } = require('../utils/response');
const JournalEntry = require('../models/JournalEntry');

// ایجاد پرداخت برای سفارش
exports.createPayment = asyncHandler(async (req, res, next) => {
  const { orderId, amount, method, gateway, status } = req.body;
  if (!orderId || amount == null || !method) {
    return next(new ErrorResponse('orderId, amount و method لازم است', 400));
  }
  const order = await Order.findByPk(orderId);
  if (!order) {
    return next(new ErrorResponse('سفارش یافت نشد', 404));
  }
  const payment = await Payment.create({ orderId, amount, method, gateway, status: status || 'completed', paidAt: new Date() });
  // بروزرسانی وضعیت پرداخت سفارش
  order.paymentStatus = payment.status === 'completed' ? 'paid' : payment.status;
  if (order.paymentStatus === 'paid') {
    const items = await OrderItem.findAll({ where: { orderId } });
    for (const it of items) {
      await createMovement({ productId: it.productId, type: 'sale', quantity: it.quantity, reason: 'order-paid', refOrderId: order.id, performedById: req.user?.id });
    }
    order.status = 'confirmed';
  }
  await order.save();
  await JournalEntry.create({ eventType: 'payment', referenceType: 'Order', referenceId: order.id, amount: Number(amount), meta: { method, gateway, status: payment.status } });
  return created(res, payment);
});

// لیست پرداخت‌ها
exports.getPayments = asyncHandler(async (req, res, next) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const offset = (page - 1) * limit;
  const where = {};
  if (req.query.orderId) where.orderId = Number(req.query.orderId);
  if (req.query.status) where.status = req.query.status;

  const { rows, count } = await Payment.findAndCountAll({ where, order: [['createdAt', 'DESC']], limit, offset });
  return ok(res, rows, { total: count, page, limit });
});

// جزئیات پرداخت
exports.getPaymentById = asyncHandler(async (req, res, next) => {
  const payment = await Payment.findByPk(req.params.id);
  if (!payment) {
    return next(new ErrorResponse('پرداخت یافت نشد', 404));
  }
  return ok(res, payment);
});

// بازپرداخت
exports.refundPayment = asyncHandler(async (req, res, next) => {
  const paymentId = Number(req.params.id);
  const refundAmount = Number(req.body.amount || 0);
  const refundReason = req.body.reason;
  const payment = await Payment.findByPk(paymentId);
  if (!payment) {
    return next(new ErrorResponse('پرداخت یافت نشد', 404));
  }
  payment.status = 'refunded';
  payment.refundedAt = new Date();
  payment.refundAmount = refundAmount;
  payment.refundReason = refundReason;
  await payment.save();
  const order = await Order.findByPk(payment.orderId);
  if (order) {
    order.paymentStatus = 'refunded';
    await order.save();
  }
  await JournalEntry.create({ eventType: 'refund', referenceType: 'Payment', referenceId: payment.id, amount: Number(refundAmount), meta: { reason: refundReason } });
  return ok(res, payment);
});

// آمار پرداخت‌ها به تفکیک وضعیت
exports.getPaymentStats = asyncHandler(async (req, res, next) => {
  const result = await Payment.findAll({
    attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
    group: ['status'],
  });
  const stats = result.map(r => ({ status: r.get('status'), count: Number(r.get('count')) }));
  res.status(200).json({ success: true, data: stats });
});
