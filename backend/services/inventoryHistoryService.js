const { InventoryTransaction, Product } = require('../models');

async function logTransaction({ productId, quantity, type = 'INBOUND', source = 'system', description = '' }) {
  if (!InventoryTransaction) return null;
  return InventoryTransaction.create({ productId, quantity, type, source, description });
}

async function getProductHistory(productId, { limit = 50, offset = 0 } = {}) {
  if (!InventoryTransaction) return [];
  return InventoryTransaction.findAll({
    where: { productId },
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });
}

async function getSummary(productId) {
  const history = await getProductHistory(productId, { limit: 1000 });
  let inbound = 0, outbound = 0;
  history.forEach(h => {
    if (String(h.type).toUpperCase() === 'INBOUND') inbound += Number(h.quantity || 0);
    else outbound += Number(h.quantity || 0);
  });
  const product = await Product.findByPk(productId);
  return {
    productId,
    inbound,
    outbound,
    currentStock: product ? Number(product.stock || 0) : null,
    count: history.length,
  };
}

module.exports = {
  logTransaction,
  getProductHistory,
  getSummary,
};
