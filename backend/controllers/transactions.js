const Transaction = require('../models/Transaction');
const { pool } = require('../config/pg');

// @desc      Get all transactions
// @route     GET /api/v1/transactions
// @access    Private
exports.getTransactions = async (req, res, next) => {
  try {
    if (process.env.DB_DRIVER === 'postgres') {
      const listRes = await pool.query(
        `SELECT id, type, amount, description, sale_id, created_at
         FROM transactions
         ORDER BY created_at DESC`
      );
      return res.status(200).json({ success: true, count: listRes.rows.length, data: listRes.rows });
    }

    const transactions = await Transaction.find();
    res.status(200).json({ success: true, count: transactions.length, data: transactions });
  } catch (err) {
    res.status(400).json({ success: false });
  }
};

// @desc      Create new transaction
// @route     POST /api/v1/transactions
// @access    Private
exports.createTransaction = async (req, res, next) => {
  try {
    if (process.env.DB_DRIVER === 'postgres') {
      const { type, amount, description, saleId } = req.body;
      const result = await pool.query(
        `INSERT INTO transactions (type, amount, description, sale_id)
         VALUES ($1,$2,$3,$4)
         RETURNING id, type, amount, description, sale_id, created_at`,
        [type, Number(amount), description || null, saleId ? Number(saleId) : null]
      );
      return res.status(201).json({ success: true, data: result.rows[0] });
    }

    const transaction = await Transaction.create(req.body);
    res.status(201).json({
      success: true,
      data: transaction,
    });
  } catch (err) {
    res.status(400).json({ success: false });
  }
};
