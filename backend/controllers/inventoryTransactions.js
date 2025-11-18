const { InventoryTransaction, Product, Sale, Return } = require('../models');
const { createMovement } = require('../services/inventoryService');
const { Op } = require('sequelize');

// @desc    Get inventory transactions with optional filters
// @route   GET /api/v1/inventory-transactions
// @access  Private
exports.getInventoryTransactions = async (req, res) => {
  try {
    const { product, type, fromDate, toDate, page = 1, limit = 50 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, parseInt(limit, 10));
    const offset = (pageNum - 1) * limitNum;

    const where = {};
    if (product) {
      where.product_id = product;
    }
    if (type) {
      where.type = type;
    }
    if (fromDate || toDate) {
      where.created_at = {};
      if (fromDate) {
        where.created_at[Op.gte] = new Date(fromDate);
      }
      if (toDate) {
        where.created_at[Op.lte] = new Date(toDate);
      }
    }

    const { count, rows } = await InventoryTransaction.findAndCountAll({
      where,
      include: [
        {
          model: Product,
          attributes: ['name', 'supplier', 'category'],
        },
        {
          model: Sale,
          attributes: ['total'],
        },
        {
          model: Return,
          attributes: ['total_refund'],
        },
      ],
      order: [['createdAt', 'DESC']],
      offset,
      limit: limitNum,
    });

    const { ok } = require('../utils/response');
    return ok(res, rows, { total: count, page: pageNum, limit: limitNum });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Create inventory transaction and update product stock
// @route   POST /api/v1/inventory-transactions
// @access  Private
exports.createInventoryTransaction = async (req, res) => {
  try {
    const { productId, type, quantity, newStock, reason } = {
      productId: req.body.product || req.body.productId,
      type: req.body.type,
      quantity: req.body.quantity,
      newStock: req.body.newStock,
      reason: req.body.reason,
    };

    if (!productId) {
      return res.status(400).json({ success: false, error: 'شناسه محصول نامعتبر است' });
    }
    if (!['in', 'out', 'adjust'].includes(type)) {
      return res.status(400).json({ success: false, error: 'نوع تراکنش نامعتبر است' });
    }

    const result = await createMovement({ productId, type, quantity: type === 'adjust' ? Number(newStock) : quantity, reason, performedById: req.user?.id || null });
    const { fail, created } = require('../utils/response');
    if (!result.ok) {
      return fail(res, 400, result.error);
    }
    return created(res, result.tx);
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};