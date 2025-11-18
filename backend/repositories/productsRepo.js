const { Op } = require('sequelize');
const Product = require('../models/Product');
const { isDbReady } = require('../config/db');

// Helper to mimic the old repo's output structure, including _id
const mapProduct = (product) => {
  if (!product) return null;
  const plainProduct = product.get({ plain: true });
  return {
    ...plainProduct,
    _id: plainProduct.id, // mimic Mongo _id for potential frontend expectations
    price: Number(plainProduct.sellingPrice), // Assuming sellingPrice maps to price
  };
};

exports.list = async ({ q, page = 1, limit = 20 }) => {
  if (!isDbReady()) {
    return { items: [], total: 0, page: 1, limit: Number(limit) || 20 };
  }
  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(parseInt(limit, 10) || 20, 100);
  const offset = (pageNum - 1) * limitNum;

  const where = {};
  if (q && String(q).trim()) {
    where.name = { [Op.iLike]: `%${String(q).trim()}%` };
  }
  where.isAvailableOnline = true;

  const { count, rows } = await Product.findAndCountAll({
    where,
    limit: limitNum,
    offset,
    order: [['name', 'ASC']],
  });

  return { items: rows.map(mapProduct), total: count, page: pageNum, limit: limitNum };
};

exports.getById = async (id) => {
  if (!isDbReady()) return null;
  const product = await Product.findByPk(id);
  return mapProduct(product);
};

exports.create = async (payload) => {
  if (!isDbReady()) return null;
  const newProduct = await Product.create({
    ...payload,
    sellingPrice: payload.price, // Map price to sellingPrice
    lowStock: payload.lowStock ?? 10,
  });
  return mapProduct(newProduct);
};

exports.updateById = async (id, payload) => {
  if (!isDbReady()) return null;
  const product = await Product.findByPk(id);
  if (!product) return null;

  const updatedProduct = await product.update({
    ...payload,
    sellingPrice: payload.price, // Map price to sellingPrice
    lowStock: payload.lowStock ?? 10,
  });

  return mapProduct(updatedProduct);
};

exports.deleteById = async (id) => {
  if (!isDbReady()) return false;
  const deletedRows = await Product.destroy({ where: { id } });
  return deletedRows > 0;
};

exports.bulkUpsertByName = async (items) => {
  if (!isDbReady()) return { created: 0, updated: 0, results: [] };
  const results = await Product.bulkCreate(items, {
    updateOnDuplicate: Object.keys(Product.getAttributes()),
    returning: true,
  });

  // This is a simplified mapping. Sequelize bulkCreate with updateOnDuplicate
  // does not easily distinguish between created and updated records in the same way the original code did.
  // We will assume all are upserted.
  const created = results.length; // Approximation
  const updated = 0; // Approximation

  return { created, updated, results: results.map(mapProduct) };
};

exports.search = async ({ q, page = 1, limit = 10 }) => {
  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(parseInt(limit, 10) || 10, 50);
  const offset = (pageNum - 1) * limitNum;

  const where = {};
  if (q && String(q).trim()) {
    where.name = { [Op.iLike]: `${String(q).trim()}%` };
  }

  const { count, rows } = await Product.findAndCountAll({
    where,
    limit: limitNum,
    offset,
    order: [['name', 'ASC']],
    attributes: ['id', 'name', 'englishName', 'generalCategory', 'imageUrl', 'category', 'supplier', 'sellingPrice'],
  });

  return { items: rows.map(mapProduct), total: count, page: pageNum, limit: limitNum };
};