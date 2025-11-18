const express = require('express');
const router = express.Router();
const { 
  createShoppingCart, 
  getActiveCart, 
  addCartItem, 
  removeCartItem, 
  updateCartItemQuantity 
} = require('../controllers/shoppingCart');
const { protect } = require('../middleware/auth');

// مسیرهای سبد خرید - محافظت شده با احراز هویت
router.post('/', protect, createShoppingCart); // ایجاد سبد خرید جدید
router.get('/', protect, getActiveCart); // دریافت سبد خرید فعال
router.post('/items', protect, addCartItem); // افزودن آیتم به سبد خرید
router.delete('/items/:itemId', protect, removeCartItem); // حذف آیتم از سبد خرید
router.put('/items/:itemId', protect, updateCartItemQuantity); // بروزرسانی تعداد آیتم

module.exports = router;