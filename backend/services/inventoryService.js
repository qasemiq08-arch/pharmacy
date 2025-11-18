const { sequelize, Product, InventoryTransaction, JournalEntry } = require('../models');

const createMovement = async ({ productId, type, quantity, reason, refCartId, refOrderId, saleId, returnId, expiryDate, batchNumber, performedById }) => {
  const t = await sequelize.transaction();
  try {
    const product = await Product.findByPk(productId, { transaction: t });
    if (!product) {
      await t.rollback();
      return { ok: false, error: 'محصول یافت نشد' };
    }

    const oldStock = Number(product.stock) || 0;
    const qty = Number(quantity) || 0;
    let newStock = oldStock;

    if (type === 'in' || type === 'return') {
      if (qty <= 0) { await t.rollback(); return { ok: false, error: 'مقدار ورودی نامعتبر' }; }
      newStock = oldStock + qty;
    } else if (type === 'out' || type === 'sale') {
      if (qty <= 0) { await t.rollback(); return { ok: false, error: 'مقدار خروجی نامعتبر' }; }
      newStock = oldStock - qty;
    } else if (type === 'adjust') {
      newStock = qty;
      if (newStock < 0) { await t.rollback(); return { ok: false, error: 'موجودی جدید نامعتبر' }; }
    } else if (type === 'reserve') {
      product.reservedStock = Number(product.reservedStock || 0) + qty;
      await product.save({ transaction: t });
    } else if (type === 'release') {
      product.reservedStock = Math.max(Number(product.reservedStock || 0) - qty, 0);
      await product.save({ transaction: t });
    }

    if (['in', 'out', 'adjust', 'sale', 'return'].includes(type)) {
      if (newStock < 0) { await t.rollback(); return { ok: false, error: 'موجودی نمی‌تواند منفی شود' }; }
      if (type === 'sale') {
        product.reservedStock = Math.max(Number(product.reservedStock || 0) - qty, 0);
      }
      product.stock = newStock;
      await product.save({ transaction: t });
    }

    const tx = await InventoryTransaction.create({
      ProductId: productId,
      type,
      quantity: type === 'adjust' ? Math.abs(newStock - oldStock) : qty,
      oldStock,
      newStock: ['in', 'out', 'adjust'].includes(type) ? newStock : oldStock,
      reason,
      refCartId,
      refOrderId,
      SaleId: saleId || null,
      ReturnId: returnId || null,
      expiryDate,
      batchNumber,
      performedById: performedById || null,
    }, { transaction: t });

    await JournalEntry.create({
      eventType: 'inventory',
      referenceType: 'InventoryTransaction',
      referenceId: tx.id,
      amount: null,
      meta: { productId, type, quantity: qty },
    }, { transaction: t });

    await t.commit();
    return { ok: true, tx };
  } catch (error) {
    await t.rollback();
    return { ok: false, error: error.message };
  }
};

module.exports = { createMovement };