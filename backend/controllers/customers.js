const { Op } = require('sequelize');
const Customer = require('../models/Customer');

const mapCustomer = (customer) => ({
  ...customer.get({ plain: true }),
  _id: customer.id,
});

// @desc    Get all customers with optional search and pagination
// @route   GET /api/v1/customers?search=...&page=1&limit=20
// @access  Private
exports.getCustomers = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 20);
    const offset = (pageNum - 1) * limitNum;

    const where = {};
    if (search && String(search).trim()) {
      const searchQuery = `%${String(search).trim()}%`;
      where[Op.or] = [
        { name: { [Op.iLike]: searchQuery } },
        { phone: { [Op.iLike]: searchQuery } },
        { email: { [Op.iLike]: searchQuery } },
      ];
    }

    const { count, rows } = await Customer.findAndCountAll({
      where,
      limit: limitNum,
      offset,
      order: [['updatedAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      count: rows.length,
      total: count,
      page: pageNum,
      pages: Math.ceil(count / limitNum) || 1,
      data: rows.map(mapCustomer),
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get single customer by ID
// @route   GET /api/v1/customers/:id
// @access  Private
exports.getCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) {
      return res.status(404).json({ success: false, error: 'مشتری یافت نشد' });
    }
    res.status(200).json({ success: true, data: mapCustomer(customer) });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Create new customer
// @route   POST /api/v1/customers
// @access  Private
exports.createCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.create(req.body);
    res.status(201).json({ success: true, data: mapCustomer(customer) });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Update customer
// @route   PUT /api/v1/customers/:id
// @access  Private
exports.updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) {
      return res.status(404).json({ success: false, error: 'مشتری یافت نشد' });
    }
    const updatedCustomer = await customer.update(req.body);
    res.status(200).json({ success: true, data: mapCustomer(updatedCustomer) });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Delete customer
// @route   DELETE /api/v1/customers/:id
// @access  Private
exports.deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) {
      return res.status(404).json({ success: false, error: 'مشتری یافت نشد' });
    }
    await customer.destroy();
    res.status(200).json({ success: true, data: {} });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
