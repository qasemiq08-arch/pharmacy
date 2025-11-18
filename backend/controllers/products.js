const { validationResult } = require('express-validator');
const Product = require('../models/Product');
const productsRepo = require('../repositories/productsRepo');
const asyncHandler = require('../middleware/async');
const ErrorResponse = require('../utils/errorResponse');

// @desc      Get all products
// @route     GET /api/v1/products
// @access    Public
exports.getProducts = asyncHandler(async (req, res, next) => {
  if (process.env.DB_DRIVER === 'postgres') {
    const { q, page = 1, limit = 20 } = req.query;
    const result = await productsRepo.list({ q, page, limit });
    return res.status(200).json({
      success: true,
      count: result.items.length,
      total: result.total,
      page: result.page,
      limit: result.limit,
      data: result.items,
    });
  }
  const { q, page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(parseInt(limit, 10) || 20, 100);
  const skip = (pageNum - 1) * limitNum;

  const query = {};
  if (q) {
    const search = String(q).trim();
    const escapeRegExp = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\\\$&');
    const rx = new RegExp(escapeRegExp(search), 'i');
    query.$or = [{ name: rx }, { englishName: rx }];
  }

  const [items, total] = await Promise.all([
    Product.find(query)
      .select('name englishName generalCategory imageUrl')
      .sort({ name: 1 })
      .limit(limitNum)
      .skip(skip),
    Product.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    count: items.length,
    total,
    page: pageNum,
    limit: limitNum,
    data: items,
  });
});

// @desc      Get single product
// @route     GET /api/v1/products/:id
// @access    Public
exports.getProduct = asyncHandler(async (req, res, next) => {
  if (process.env.DB_DRIVER === 'postgres') {
    const product = await productsRepo.getById(req.params.id);
    if (!product) {
      return next(new ErrorResponse(`Product not found with id of ${req.params.id}`, 404));
    }
    return res.status(200).json({ success: true, data: product });
  }
  const product = await Product.findById(req.params.id);

  if (!product) {
    return next(new ErrorResponse(`Product not found with id of ${req.params.id}`, 404));
  }

  res.status(200).json({ success: true, data: product });
});

// @desc      Create new product
// @route     POST /api/v1/products
// @access    Private
exports.createProduct = asyncHandler(async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  if (process.env.DB_DRIVER === 'postgres') {
    const created = await productsRepo.create(req.body);
    return res.status(201).json({ success: true, data: created });
  }

  const product = await Product.create(req.body);

  res.status(201).json({ success: true, data: product });
});

// @desc      Update product
// @route     PUT /api/v1/products/:id
// @access    Private
exports.updateProduct = asyncHandler(async (req, res, next) => {
  if (process.env.DB_DRIVER === 'postgres') {
    const updated = await productsRepo.updateById(req.params.id, req.body);
    if (!updated) {
      return next(new ErrorResponse(`Product not found with id of ${req.params.id}`, 404));
    }
    return res.status(200).json({ success: true, data: updated });
  }
  let product = await Product.findById(req.params.id);

  if (!product) {
    return next(new ErrorResponse(`Product not found with id of ${req.params.id}`, 404));
  }

  product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({ success: true, data: product });
});

// @desc      Delete product
// @route     DELETE /api/v1/products/:id
// @access    Private
exports.deleteProduct = asyncHandler(async (req, res, next) => {
  if (process.env.DB_DRIVER === 'postgres') {
    const ok = await productsRepo.deleteById(req.params.id);
    if (!ok) {
      return next(new ErrorResponse(`Product not found with id of ${req.params.id}`, 404));
    }
    return res.status(200).json({ success: true, data: {} });
  }
  const product = await Product.findById(req.params.id);

  if (!product) {
    return next(new ErrorResponse(`Product not found with id of ${req.params.id}`, 404));
  }

  await Product.deleteOne({ _id: req.params.id });

  res.status(200).json({ success: true, data: {} });
});

// @desc      Bulk import products (create or update by name)
// @route     POST /api/products/bulk
// @access    Private/Admin
exports.bulkImportProducts = asyncHandler(async (req, res, next) => {
  const items = Array.isArray(req.body) ? req.body : req.body.items;
  if (!Array.isArray(items) || items.length === 0) {
    return next(new ErrorResponse('هیچ آیتمی برای واردسازی ارسال نشده است', 400));
  }

  if (process.env.DB_DRIVER === 'postgres') {
    const { created, updated, results } = await productsRepo.bulkUpsertByName(items);
    return res.status(200).json({ success: true, data: { created, updated, results } });
  }

  let created = 0;
  let updated = 0;
  const results = [];

  for (const raw of items) {
    const payload = {
      name: raw.name,
      description: raw.description,
      price: Number(raw.price),
      stock: Number(raw.stock),
      lowStock: raw.lowStock != null ? Number(raw.lowStock) : 10,
      category: raw.category,
      supplier: raw.supplier,
    };

    // Basic validation for required fields
    const required = ['name', 'description', 'price', 'stock', 'category', 'supplier'];
    const missing = required.filter((k) => !payload[k] && payload[k] !== 0);
    if (missing.length) {
      results.push({ status: 'failed', name: raw.name, reason: `فیلدهای الزامی ناقص: ${missing.join(', ')}` });
      continue;
    }

    // Try to find existing by exact name
    const existing = await Product.findOne({ name: payload.name });
    if (existing) {
      existing.set(payload);
      await existing.save();
      updated += 1;
      results.push({ status: 'updated', id: existing._id, name: existing.name });
    } else {
      const createdDoc = await Product.create(payload);
      created += 1;
      results.push({ status: 'created', id: createdDoc._id, name: createdDoc.name });
    }
  }

  res.status(200).json({ success: true, data: { created, updated, results } });
});

// @desc      Search products by name (async typeahead)
// @route     GET /api/v1/products/search?q=term&limit=10&page=1
// @access    Public
exports.searchProducts = asyncHandler(async (req, res, next) => {
  if (process.env.DB_DRIVER === 'postgres') {
    const q = String(req.query.q || '').trim();
    if (!q) {
      return res.status(200).json({ success: true, count: 0, data: [] });
    }
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const result = await productsRepo.search({ q, page, limit });
    return res.status(200).json({ success: true, count: result.items.length, total: result.total, page: result.page, limit: result.limit, data: result.items });
  }
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.status(200).json({ success: true, count: 0, data: [] });
  }
  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const skip = (page - 1) * limit;

  const escapeRegExp = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rx = new RegExp('^' + escapeRegExp(q), 'i'); // prioritize prefix matches

  const [items, total] = await Promise.all([
    Product.find({ name: { $regex: rx } })
      .select('name category supplier')
      .limit(limit)
      .skip(skip),
    Product.countDocuments({ name: { $regex: rx } }),
  ]);

  res.status(200).json({ success: true, count: items.length, total, page, limit, data: items });
});

