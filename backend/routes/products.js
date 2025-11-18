const express = require('express');
const { check } = require('express-validator');
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  bulkImportProducts,
  searchProducts,
} = require('../controllers/products');

const router = express.Router();

const { protect, authorize } = require('../middleware/auth');
const errorHandler = require('../middleware/errorHandler');

/**
 * @swagger
 * /products:
 *   get:
 *     summary: Get all products
 *     description: Retrieve a list of all products
 *     responses:
 *       200:
 *         description: A list of products
 */
router
  .route('/')
  .get(getProducts)
  /**
 * @swagger
 * /products:
 *   post:
 *     summary: Create a new product
 *     tags: [Products]
 *     description: Create a new product. Requires admin privileges.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Product'
 *     responses:
 *       201:
 *         description: Product created successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Not authorized
 */
  .post(
    protect,
    authorize('admin'),
    [
      check('name', 'Name is required').not().isEmpty(),
      check('price', 'Price must be a number greater than 0').isFloat({ gt: 0 }),
      check('stock', 'Stock must be an integer greater than or equal to 0').isInt({ gte: 0 }),
    ],
    createProduct
  );

router
  .route('/bulk')
  /**
   * @swagger
   * /products/bulk:
   *   post:
   *     summary: Bulk import products
   *     tags: [Products]
   *     description: Import multiple products from a JSON array. Requires admin privileges.
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: array
   *             items:
   *               $ref: '#/components/schemas/Product'
   *     responses:
   *       201:
   *         description: Products imported successfully
   *       400:
   *         description: Invalid input
   *       401:
   *         description: Not authorized
   */
  .post(protect, authorize('admin'), bulkImportProducts);

// Async typeahead search endpoint
router.get('/search', searchProducts);

router
  .route('/:id')
  /**
   * @swagger
   * /products/{id}:
   *   get:
   *     summary: Get a single product
   *     tags: [Products]
   *     description: Retrieve a single product by its ID
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: A single product
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Product'
   *       404:
   *         description: Product not found
   */
  .get(getProduct)
  /**
   * @swagger
   * /products/{id}:
   *   put:
   *     summary: Update a product
   *     tags: [Products]
   *     description: Update a product with the provided data. Requires admin privileges.
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/Product'
   *     responses:
   *       200:
   *         description: Product updated successfully
   *       400:
   *         description: Invalid input
   *       401:
   *         description: Not authorized
   *       404:
   *         description: Product not found
   */
  .put(protect, authorize('admin'), updateProduct)
  /**
   * @swagger
   * /products/{id}:
   *   delete:
   *     summary: Delete a product
   *     tags: [Products]
   *     description: Delete a product by its ID. Requires admin privileges.
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: Product deleted successfully
   *       401:
   *         description: Not authorized
   *       404:
   *         description: Product not found
   */
  .delete(protect, authorize('admin'), deleteProduct);

// Removed deprecated details route to avoid undefined handler crashes

module.exports = router;
