const express = require('express');
const router = express.Router();
const {
  getAllCategories,
  getCategoriesTree,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getProductsByCategory,
} = require('../controllers/categoryController');

// List categories (flat)
router.get('/', getAllCategories);

// Tree endpoint
router.get('/tree', getCategoriesTree);

// CRUD
router.get('/:id', getCategoryById);
router.post('/', createCategory);
router.put('/:id', updateCategory);
router.delete('/:id', deleteCategory);

// Products by category
router.get('/:categoryId/products', getProductsByCategory);

module.exports = router;

