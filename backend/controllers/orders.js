const asyncHandler = require('../middleware/async');
const ErrorResponse = require('../utils/errorResponse');
const { ok, created, fail } = require('../utils/response');
const { sequelize } = require('../config/db');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const ShoppingCart = require('../models/ShoppingCart');
const CartItem = require('../models/CartItem');
const Payment = require('../models/Payment');
const Shipping = require('../models/Shipping');
const OrderStatusHistory = require('../models/OrderStatusHistory');

// ایجاد سفارش از روی سبد خرید
exports.createOrder = asyncHandler(async (req, res, next) => {
  const cartId = Number(req.body.cartId);
  if (!cartId) {
    return next(new ErrorResponse('cartId لازم است', 400));
  }
  const cart = await ShoppingCart.findByPk(cartId, { include: [{ model: CartItem, as: 'items' }] });
  if (!cart || cart.status !== 'active') {
    return next(new ErrorResponse('سبد خرید فعال یافت نشد', 404));
  }
  const subtotal = cart.items.reduce((acc, it) => acc + Number(it.totalPrice), 0);
  const taxAmount = Number(req.body.taxAmount || 0);
  const shippingCost = Number(req.body.shippingCost || 0);
  const discountAmount = Number(req.body.discountAmount || 0);
  const totalAmount = subtotal + taxAmount + shippingCost - discountAmount;

  const t = await sequelize.transaction();
  try {
    const order = await Order.create({
      customerId: cart.customerId,
      type: 'online',
      subtotal,
      taxAmount,
      shippingCost,
      discountAmount,
      totalAmount,
      paymentMethod: req.body.paymentMethod || 'online',
      paymentStatus: 'pending',
      notes: req.body.notes,
    }, { transaction: t });

    for (const it of cart.items) {
      await OrderItem.create({
        orderId: order.id,
        productId: it.productId,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        totalPrice: it.totalPrice,
        discountAmount: 0,
        prescriptionRequired: false,
      }, { transaction: t });
    }

    // ایجاد شحن در صورت وجود اطلاعات
    if (req.body.shipping) {
      const s = req.body.shipping;
      await Shipping.create({
        orderId: order.id,
        method: s.method || 'local_delivery',
        status: 'pending',
        recipientName: s.recipientName,
        recipientPhone: s.recipientPhone,
        address: s.address,
        postalCode: s.postalCode,
        city: s.city,
        province: s.province,
        deliveryInstructions: s.deliveryInstructions,
        cost: Number(s.cost || 0),
      }, { transaction: t });
    }

    // تغییر وضعیت سبد
    cart.status = 'checked_out';
    await cart.save({ transaction: t });

    await t.commit();

    const full = await Order.findByPk(order.id, {
      include: [
        { model: OrderItem, as: 'items' },
        { model: Payment, as: 'payments' },
        { model: Shipping, as: 'shipping' },
      ],
    });
    return created(res, full);
  } catch (err) {
    await t.rollback();
    return fail(res, 400, err.message);
  }
});

// لیست سفارشات با صفحه‌بندی
exports.getOrders = asyncHandler(async (req, res, next) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const offset = (page - 1) * limit;

  const where = {};
  if (req.query.status) where.status = req.query.status;

  const { rows, count } = await Order.findAndCountAll({
    where,
    include: [{ model: OrderItem, as: 'items' }],
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  return ok(res, rows, { total: count, page, limit });
});

// جزئیات سفارش
exports.getOrderById = asyncHandler(async (req, res, next) => {
  const order = await Order.findByPk(req.params.id, {
    include: [
      { model: OrderItem, as: 'items' },
      { model: Payment, as: 'payments' },
      { model: Shipping, as: 'shipping' },
    ],
  });
  if (!order) {
    return next(new ErrorResponse('سفارش یافت نشد', 404));
  }
  return ok(res, order);
});

// بروزرسانی وضعیت سفارش و ثبت تاریخچه
exports.updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { newStatus, reason } = req.body;
  if (!newStatus) {
    return next(new ErrorResponse('newStatus لازم است', 400));
  }
  const order = await Order.findByPk(req.params.id);
  if (!order) {
    return next(new ErrorResponse('سفارش یافت نشد', 404));
  }
  const prev = order.status;
  order.status = newStatus;
  if (newStatus === 'delivered') {
    order.deliveredAt = new Date();
  }
  await order.save();
  await OrderStatusHistory.create({ orderId: order.id, previousStatus: prev, newStatus, reason });
  return ok(res, order);
});

// آمار سفارشات به تفکیک وضعیت
exports.getOrderStats = asyncHandler(async (req, res, next) => {
  const result = await Order.findAll({
    attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
    group: ['status'],
  });
  const stats = result.map(r => ({ status: r.get('status'), count: Number(r.get('count')) }));
  return ok(res, stats);
});
