const { sequelize } = require('../config/db');
const { Return, ReturnItem } = require('../models/Return');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const Customer = require('../models/Customer');
const JournalEntry = require('../models/JournalEntry');
const { createMovement } = require('../services/inventoryService');
const { ok, created, fail } = require('../utils/response');

// @desc    Create a new return
// @route   POST /api/v1/returns
// @access  Private
exports.createReturn = async (req, res, next) => {
  const { products, totalRefund, saleId, customerId, notes } = req.body;

  // Basic validations
  if (!Array.isArray(products) || products.length === 0) {
    return fail(res, 400, 'هیچ آیتمی برای مرجوعی ارسال نشده است');
  }
  if (typeof totalRefund !== 'number' || totalRefund < 0) {
    return fail(res, 400, 'جمع مرجوعی نامعتبر است');
  }

  const t = await sequelize.transaction();

  try {
    // Validate sale if provided
    if (saleId) {
      const sale = await Sale.findByPk(saleId, { transaction: t });
      if (!sale) {
        throw new Error('فروش یافت نشد');
      }
    }

    const newReturn = await Return.create(
      {
        totalRefund,
        saleId,
        customerId,
        notes,
      },
      { transaction: t }
    );

    for (const item of products) {
      const { product: productId, quantity, unitPrice, reason } = item;
      if (!productId || !quantity || quantity <= 0) {
        continue;
      }

      const product = await Product.findByPk(productId, { transaction: t, lock: true });
      if (!product) {
        continue;
      }

      await ReturnItem.create(
        {
          ReturnId: newReturn.id,
          ProductId: productId,
          quantity,
          unitPrice,
          reason,
        },
        { transaction: t }
      );
      const move = await createMovement({ productId, type: 'return', quantity, reason: reason || 'مرجوعی', returnId: newReturn.id, performedById: req.user?.id });
      if (!move.ok) {
        await t.rollback();
        return fail(res, 400, move.error);
      }
    }

    await t.commit();

    const result = await Return.findByPk(newReturn.id, {
      include: [
        { model: Product, through: { attributes: ['quantity', 'unitPrice', 'reason'] } },
        { model: Sale, attributes: ['id', 'total'] },
        { model: Customer, attributes: ['id', 'name', 'phone'] },
      ],
    });
    await JournalEntry.create({ eventType: 'refund', referenceType: 'Return', referenceId: newReturn.id, amount: Number(totalRefund || 0), meta: {} });
    return created(res, result);
  } catch (err) {
    await t.rollback();
    return fail(res, 400, err.message);
  }
};

// @desc    Get all returns
// @route   GET /api/v1/returns
// @access  Private
exports.getReturns = async (req, res, next) => {
  try {
    const returns = await Return.findAll({
      include: [
        {
          model: Product,
          through: { attributes: ['quantity', 'unitPrice', 'reason'] },
        },
        {
          model: Sale,
          attributes: ['id', 'total'],
        },
        {
          model: Customer,
          attributes: ['id', 'name', 'phone'],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    return ok(res, returns, { total: returns.length });
  } catch (err) {
    return fail(res, 400, err.message);
  }
};
