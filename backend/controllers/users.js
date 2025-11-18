 
const User = require('../models/User');
const { pool } = require('../config/pg');

// @desc    Update user
// @route   PUT /api/v1/users/:id
// @access  Private/Admin
exports.updateUser = async (req, res, next) => {
  try {
    if (process.env.DB_DRIVER === 'postgres') {
      const id = Number(req.params.id);
      const allowed = ['name', 'role'];
      const sets = [];
      const params = [];
      for (const key of allowed) {
        if (req.body[key] !== undefined) {
          params.push(req.body[key]);
          sets.push(`${key} = $${params.length}`);
        }
      }
      if (!sets.length) {
        return res.status(400).json({ success: false, error: 'هیچ فیلدی برای بروزرسانی ارسال نشده است' });
      }
      params.push(id);
      const sql = `UPDATE users SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING id, name, email, role, created_at`;
      const result = await pool.query(sql, params);
      const user = result.rows[0];
      if (!user) {
        return res.status(404).json({ success: false, error: 'کاربر یافت نشد' });
      }
      return res.status(200).json({ success: true, data: user });
    }

    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
