const express = require('express');
const router = express.Router();
const { Product, InventoryTransaction } = require('../models');

// Warehouse sync: bulk update stocks
router.post('/warehouse-sync', async (req, res) => {
  try {
    const { items = [], source = 'warehouse' } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'لیست آیتم‌ها خالی است' });
    }

    const results = [];
    for (const it of items) {
      const { productId, barcode, sku, newStock } = it;
      let product = null;
      if (productId) product = await Product.findByPk(productId);
      if (!product && barcode) product = await Product.findOne({ where: { barcode } });
      if (!product && sku) product = await Product.findOne({ where: { sku } });
      if (!product) {
        results.push({ ok: false, reason: 'NOT_FOUND', ref: { productId, barcode, sku } });
        continue;
      }

      const prevStock = product.stock;
      const delta = Number(newStock) - Number(prevStock);
      await product.update({ stock: Number(newStock) });

      // Log inventory transaction if model exists
      if (InventoryTransaction) {
        await InventoryTransaction.create({
          productId: product.id,
          quantity: delta,
          type: delta >= 0 ? 'INBOUND' : 'OUTBOUND',
          source,
          description: 'Warehouse sync update',
        }).catch(() => {});
      }

      results.push({ ok: true, productId: product.id, prevStock, newStock });
    }

    res.status(200).json({ success: true, count: results.length, results });
  } catch (error) {
    console.error('Error in warehouse-sync:', error);
    res.status(500).json({ success: false, message: 'خطا در همگام‌سازی انبار', error: error.message });
  }
});

// Export inventory snapshot
router.get('/export', async (req, res) => {
  try {
    const products = await Product.findAll({
      attributes: ['id', 'name', 'nameFa', 'barcode', 'sku', 'stock', 'reservedStock', 'sellingPrice', 'onlinePrice'],
      order: [['id', 'ASC']],
    });
    res.status(200).json({ success: true, data: products, count: products.length });
  } catch (error) {
    console.error('Error exporting inventory:', error);
    res.status(500).json({ success: false, message: 'خطا در خروجی موجودی', error: error.message });
  }
});

// Low stock alerts (simple query)
router.get('/low-stock-alerts', async (req, res) => {
  try {
    const threshold = Number(req.query.threshold || 0);
    const products = await Product.findAll();
    const low = products.filter(p => {
      const limit = threshold > 0 ? threshold : Number(p.lowStock || 0);
      return Number(p.stock || 0) <= limit;
    });
    res.status(200).json({ success: true, data: low, count: low.length });
  } catch (error) {
    console.error('Error getting low stock alerts:', error);
    res.status(500).json({ success: false, message: 'خطا در هشدار موجودی کم', error: error.message });
  }
});

// Webhook stock update (single item)
router.post('/webhook/stock-update', async (req, res) => {
  try {
    const { productId, barcode, sku, delta = 0, source = 'webhook' } = req.body || {};
    let product = null;
    if (productId) product = await Product.findByPk(productId);
    if (!product && barcode) product = await Product.findOne({ where: { barcode } });
    if (!product && sku) product = await Product.findOne({ where: { sku } });
    if (!product) return res.status(404).json({ success: false, message: 'محصول یافت نشد' });

    const prevStock = product.stock;
    const nextStock = Number(prevStock) + Number(delta);
    await product.update({ stock: nextStock });

    if (InventoryTransaction) {
      await InventoryTransaction.create({
        productId: product.id,
        quantity: Number(delta),
        type: Number(delta) >= 0 ? 'INBOUND' : 'OUTBOUND',
        source,
        description: 'Webhook stock update',
      }).catch(() => {});
    }

    res.status(200).json({ success: true, productId: product.id, prevStock, nextStock });
  } catch (error) {
    console.error('Error in webhook stock update:', error);
    res.status(500).json({ success: false, message: 'خطا در بروزرسانی وبهوک موجودی', error: error.message });
  }
});

// Simple sync status
router.get('/status', async (_req, res) => {
  res.status(200).json({ success: true, status: 'OK' });
});

module.exports = router;
