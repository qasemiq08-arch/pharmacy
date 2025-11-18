const asyncHandler = require('../middleware/async');
const ErrorResponse = require('../utils/errorResponse');
const { ok } = require('../utils/response');
const { sequelize } = require('../config/db');
const ShoppingCart = require('../models/ShoppingCart');
const CartItem = require('../models/CartItem');
const Product = require('../models/Product');
const { createMovement } = require('../services/inventoryService');
const Customer = require('../models/Customer');

const recalcCartTotals = async (cartId) => {
  const items = await CartItem.findAll({ where: { cartId } });
  const sum = items.reduce((acc, it) => acc + Number(it.totalPrice), 0);
  const cart = await ShoppingCart.findByPk(cartId);
  if (!cart) return null;
  cart.totalAmount = sum;
  await cart.save();
  return cart;
};

// ایجاد سبد خرید (یا برگرداندن سبد فعال)
exports.createShoppingCart = asyncHandler(async (req, res, next) => {
  // استفاده از ID کاربر به عنوان customerId (فرض بر اینکه هر کاربر یک مشتری است)
  const customerId = req.user.id;
  
  // بررسی اینکه آیا مشتری وجود دارد یا خیر، اگر نه، ایجاد مشتری جدید
  let customer = await Customer.findByPk(customerId);
  if (!customer) {
    // ایجاد مشتری جدید با اطلاعات کاربر
    customer = await Customer.create({
      name: req.user.name,
      phone: req.user.email || '0000000000', // استفاده از ایمیل به عنوان شماره تلفن موقت
      email: req.user.email,
      isVerified: true
    });
    // بهروزرسانی customerId با ID جدید ایجاد شده
    customerId = customer.id;
  }
  
  let cart = await ShoppingCart.findOne({ where: { customerId, status: 'active' } });
  if (!cart) {
    cart = await ShoppingCart.create({ customerId, status: 'active', totalAmount: 0 });
  }
  const full = await ShoppingCart.findByPk(cart.id, {
    include: [{ model: CartItem, as: 'items', include: [{ model: Product, as: 'product' }] }],
  });
  return ok(res, full);
});

// گرفتن سبد فعال مشتری
exports.getActiveCart = asyncHandler(async (req, res, next) => {
  // استفاده از ID کاربر به عنوان customerId
  const customerId = req.user.id;
  
  const cart = await ShoppingCart.findOne({
    where: { customerId, status: 'active' },
    include: [{ model: CartItem, as: 'items', include: [{ model: Product, as: 'product' }] }],
  });
  if (!cart) {
    return ok(res, null);
  }
  return ok(res, cart);
});

// افزودن آیتم به سبد
exports.addCartItem = asyncHandler(async (req, res, next) => {
  const { cartId, productId } = req.body;
  const quantity = Math.max(Number(req.body.quantity || 1), 1);
  if (!cartId || !productId) {
    return next(new ErrorResponse('cartId و productId لازم است', 400));
  }
  const cart = await ShoppingCart.findByPk(cartId);
  if (!cart || cart.status !== 'active') {
    return next(new ErrorResponse('سبد خرید فعال یافت نشد', 404));
  }
  const product = await Product.findByPk(productId);
  if (!product) {
    return next(new ErrorResponse('محصول یافت نشد', 404));
  }
  const unitPrice = Number(product.onlinePrice || product.sellingPrice || 0);
  const t = await sequelize.transaction();
  try {
    let item = await CartItem.findOne({ where: { cartId, productId }, transaction: t });
    if (item) {
      const newQty = item.quantity + quantity;
      item.quantity = newQty;
      item.unitPrice = unitPrice;
      item.totalPrice = (unitPrice * newQty).toFixed(2);
      await item.save({ transaction: t });
    } else {
      item = await CartItem.create({ cartId, productId, quantity, unitPrice, totalPrice: (unitPrice * quantity).toFixed(2) }, { transaction: t });
    }
    const move = await createMovement({ productId, type: 'reserve', quantity, reason: 'cart-reserve', refCartId: cartId, performedById: req.user?.id });
    if (!move.ok) {
      await t.rollback();
      return next(new ErrorResponse(move.error, 400));
    }
    await t.commit();
  } catch (err) {
    await t.rollback();
    return next(err);
  }
  const updated = await recalcCartTotals(cartId);
  const full = await ShoppingCart.findByPk(cartId, {
    include: [{ model: CartItem, as: 'items', include: [{ model: Product, as: 'product' }] }],
  });
  return ok(res, full);
});

// حذف آیتم از سبد
exports.removeCartItem = asyncHandler(async (req, res, next) => {
  const itemId = Number(req.params.itemId);
  if (!itemId) {
    return next(new ErrorResponse('شناسه آیتم لازم است', 400));
  }
  const item = await CartItem.findByPk(itemId);
  if (!item) {
    return next(new ErrorResponse('آیتم یافت نشد', 404));
  }
  const product = await Product.findByPk(item.productId);
  const cartId = item.cartId;
  const t = await sequelize.transaction();
  try {
    if (product) {
      const move = await createMovement({ productId: product.id, type: 'release', quantity: item.quantity, reason: 'cart-release', refCartId: item.cartId, performedById: req.user?.id });
      if (!move.ok) {
        await t.rollback();
        return next(new ErrorResponse(move.error, 400));
      }
    }
    await item.destroy({ transaction: t });
    await t.commit();
  } catch (err) {
    await t.rollback();
    return next(err);
  }
  await recalcCartTotals(cartId);
  const full = await ShoppingCart.findByPk(cartId, {
    include: [{ model: CartItem, as: 'items', include: [{ model: Product, as: 'product' }] }],
  });
  return ok(res, full);
});

// بروزرسانی تعداد آیتم
exports.updateCartItemQuantity = asyncHandler(async (req, res, next) => {
  const itemId = Number(req.params.itemId);
  const newQuantity = Math.max(Number(req.body.quantity || 1), 1);
  if (!itemId) {
    return next(new ErrorResponse('شناسه آیتم لازم است', 400));
  }
  const item = await CartItem.findByPk(itemId);
  if (!item) {
    return next(new ErrorResponse('آیتم یافت نشد', 404));
  }
  const product = await Product.findByPk(item.productId);
  const diff = newQuantity - item.quantity;
  const unitPrice = Number(product?.onlinePrice || product?.sellingPrice || item.unitPrice || 0);
  const t = await sequelize.transaction();
  try {
    item.quantity = newQuantity;
    item.unitPrice = unitPrice;
    item.totalPrice = (unitPrice * newQuantity).toFixed(2);
    await item.save({ transaction: t });
    if (product && diff !== 0) {
      const move = await createMovement({ productId: product.id, type: diff > 0 ? 'reserve' : 'release', quantity: Math.abs(diff), reason: 'cart-update', refCartId: item.cartId, performedById: req.user?.id });
      if (!move.ok) {
        await t.rollback();
        return next(new ErrorResponse(move.error, 400));
      }
    }
    await t.commit();
  } catch (err) {
    await t.rollback();
    return next(err);
  }
  await recalcCartTotals(item.cartId);
  const full = await ShoppingCart.findByPk(item.cartId, {
    include: [{ model: CartItem, as: 'items', include: [{ model: Product, as: 'product' }] }],
  });
  res.status(200).json({ success: true, data: full });
});
