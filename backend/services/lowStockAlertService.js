const { Product } = require('../models');

/**
 * Returns products with stock less than or equal to threshold.
 * If threshold is not provided, uses each product's `lowStock` value.
 */
async function getLowStockProducts(threshold = 0) {
  const products = await Product.findAll();
  return products.filter(p => {
    const limit = threshold > 0 ? threshold : Number(p.lowStock || 0);
    return Number(p.stock || 0) <= limit;
  });
}

module.exports = {
  getLowStockProducts,
};
