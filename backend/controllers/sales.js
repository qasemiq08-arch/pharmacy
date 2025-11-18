const { Op, sequelize } = require('sequelize');
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const SaleItem = require('../models/SaleItem');
const JournalEntry = require('../models/JournalEntry');
const { createMovement } = require('../services/inventoryService');

// @desc      Get all sales
// @route     GET /api/v1/sales
// @access    Private
exports.getSales = async (req, res, next) => {
  try {
    const {
      search,
      fromDate,
      toDate,
      minTotal,
      maxTotal,
      page = 1,
      limit = 20,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 20);
    const offset = (pageNum - 1) * limitNum;

    const where = {};

    if (fromDate) where.createdAt = { ...where.createdAt, [Op.gte]: new Date(fromDate) };
    if (toDate) where.createdAt = { ...where.createdAt, [Op.lte]: new Date(toDate) };
    if (minTotal) where.total = { ...where.total, [Op.gte]: Number(minTotal) };
    if (maxTotal) where.total = { ...where.total, [Op.lte]: Number(maxTotal) };

    if (search && String(search).trim()) {
      const term = String(search).trim();
      const numericId = Number(term);
      if (!isNaN(numericId) && Number.isInteger(numericId)) {
        where.id = numericId;
      } else {
        where.prescriptionId = { [Op.iLike]: `%${term}%` };
      }
    }

    const { count, rows } = await Sale.findAndCountAll({
      where,
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
        {
          model: Product,
          as: 'products',
          attributes: ['id', 'name', 'supplier', 'category'],
          through: { attributes: ['quantity'] },
        },
      ],
      order: [['createdAt', 'DESC']],
      offset,
      limit: limitNum,
      distinct: true, // Necessary for correct count with includes
    });

    // Manual mapping to match the old structure exactly
    const data = rows.map(sale => {
        const plainSale = sale.get({ plain: true });
        return {
            id: plainSale.id,
            _id: plainSale.id, // For frontend compatibility
            total: plainSale.total,
            payments: plainSale.payments,
            insuranceProvider: plainSale.insuranceProvider,
            insuranceShare: plainSale.insuranceShare,
            patientShare: plainSale.patientShare,
            prescriptionId: plainSale.prescriptionId,
            customer: plainSale.customer,
            products: plainSale.products.map(p => ({
                product: {
                    id: p.id,
                    _id: p.id,
                    name: p.name,
                    supplier: p.supplier,
                    category: p.category,
                },
                quantity: p.SaleItem.quantity,
            })),
            createdAt: plainSale.createdAt,
        };
    });

    const { ok } = require('../utils/response');
    return ok(res, data, { total: count, page: pageNum, pages: Math.ceil(count / limitNum) || 1, limit: limitNum });
  } catch (err) {
    res.status(400).json({ success: false, error: err?.message });
  }
};

// @desc      Create new sale
// @route     POST /api/v1/sales
// @access    Private
exports.createSale = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const {
      products,
      total,
      customer,
      payments = {},
      insuranceProvider,
      insuranceShare = 0,
      patientShare,
      prescriptionId,
    } = req.body;

    const normalizedPayments = {
      cash: Number(payments.cash || 0),
      card: Number(payments.card || 0),
      credit: Number(payments.credit || 0),
    };
    const paymentSum = normalizedPayments.cash + normalizedPayments.card + normalizedPayments.credit;

    if (typeof total === 'number' && paymentSum !== Number(total)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'مجموع پرداخت‌ها باید برابر با کل باشد' });
    }

    const normalizedInsuranceShare = Number(insuranceShare || 0);
    const normalizedPatientShare = typeof patientShare === 'number' ? Number(patientShare) : Math.max(0, Number(total) - normalizedInsuranceShare);

    const sale = await Sale.create({
      total: Number(total),
      payments: normalizedPayments,
      insuranceProvider: insuranceProvider || null,
      insuranceShare: normalizedInsuranceShare,
      patientShare: normalizedPatientShare,
      prescriptionId: prescriptionId || null,
      customerId: customer || null,
    }, { transaction: t });

    for (const item of (Array.isArray(products) ? products : [])) {
      const productId = Number(item.product);
      const qty = Number(item.quantity || 0);
      if (!productId || qty <= 0) continue;

      const product = await Product.findByPk(productId, { transaction: t, lock: t.LOCK.UPDATE });
      if (!product) {
        await t.rollback();
        return res.status(404).json({ success: false, message: `محصول با شناسه ${productId} یافت نشد` });
      }

      await SaleItem.create({ saleId: sale.id, productId, quantity: qty }, { transaction: t });

      const move = await createMovement({ productId, type: 'sale', quantity: qty, reason: 'فروش', saleId: sale.id, performedById: req.user?.id || null });
      if (!move.ok) {
        await t.rollback();
        return res.status(400).json({ success: false, error: move.error });
      }
    }

    await t.commit();

    await JournalEntry.create({ eventType: 'sale', referenceType: 'Sale', referenceId: sale.id, amount: Number(total || 0), meta: { payments: normalizedPayments } });

    const finalSale = await Sale.findByPk(sale.id, {
        include: [
            { model: Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
        ]
    });

    const { created } = require('../utils/response');
    return created(res, finalSale);

  } catch (err) {
    await t.rollback();
    res.status(400).json({ success: false, error: err?.message });
  }
};
