const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const usersRepo = require('../repositories/usersRepo');

router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const result = await usersRepo.list({ q, page, limit });
    res.json({ success: true, count: result.items.length, total: result.total, page: result.page, limit: result.limit, data: result.items });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
});

router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { name, email, password, role = 'user' } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, error: 'نام، ایمیل و رمز عبور الزامی است' });
    }
    const existing = await usersRepo.findByEmail(email);
    if (existing) {
      return res.status(400).json({ success: false, error: 'ایمیل قبلاً ثبت شده است' });
    }
    const user = await usersRepo.create({ name, email, passwordHash: password, role });
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
});

router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const updated = await usersRepo.updateById(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
});

router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const ok = await usersRepo.deleteById(req.params.id);
    if (!ok) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, data: {} });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
});

module.exports = router;
