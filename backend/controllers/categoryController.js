const { Category, Product } = require('../models');
const { Op } = require('sequelize');

// Get all categories (flat list) with optional parent filtering
const getAllCategories = async (req, res) => {
  try {
    const { includeInactive = false, parentId } = req.query;

    const where = {};
    if (!includeInactive) where.isActive = true;
    if (typeof parentId !== 'undefined') {
      where.parentId = parentId === 'null' ? null : Number(parentId);
    }

    const categories = await Category.findAll({
      where,
      order: [['sortOrder', 'ASC'], ['nameFa', 'ASC']],
    });

    res.status(200).json({ success: true, data: categories, count: categories.length });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت دسته‌بندی‌ها', error: error.message });
  }
};

// Build tree from flat categories
const buildTree = (categories, parentId = null) => {
  return categories
    .filter((c) => (parentId === null ? c.parentId === null : c.parentId === parentId))
    .map((c) => ({
      ...c.toJSON(),
      children: buildTree(categories, c.id),
    }));
};

// Get categories tree
const getCategoriesTree = async (req, res) => {
  try {
    const { includeInactive = false } = req.query;
    const where = {};
    if (!includeInactive) where.isActive = true;

    const categories = await Category.findAll({ where, order: [['sortOrder', 'ASC'], ['nameFa', 'ASC']] });
    const tree = buildTree(categories, null);
    res.status(200).json({ success: true, data: tree, count: categories.length });
  } catch (error) {
    console.error('Error fetching categories tree:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت ساختار درختی دسته‌بندی‌ها', error: error.message });
  }
};

// Get a single category
const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findByPk(id);
    if (!category) return res.status(404).json({ success: false, message: 'دسته‌بندی یافت نشد' });
    res.status(200).json({ success: true, data: category });
  } catch (error) {
    console.error('Error fetching category:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت دسته‌بندی', error: error.message });
  }
};

// Create category
const createCategory = async (req, res) => {
  try {
    const {
      name,
      nameFa,
      description,
      parentId,
      slug,
      metaTitle,
      metaDescription,
      isActive = true,
      sortOrder = 0,
      imageUrl,
    } = req.body;

    if (!name || !nameFa) {
      return res.status(400).json({ success: false, message: 'نام و نام فارسی الزامی هستند' });
    }

    // unique slug
    const finalSlug = (slug || String(name).toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')).replace(/-+/g, '-');
    const slugExists = await Category.findOne({ where: { slug: finalSlug } });
    if (slugExists) {
      return res.status(400).json({ success: false, message: 'این slug قبلاً استفاده شده است' });
    }

    // compute level and path
    let level = 0;
    let path = finalSlug;
    let parent = null;
    if (parentId) {
      parent = await Category.findByPk(parentId);
      if (!parent) return res.status(400).json({ success: false, message: 'دسته‌بندی والد یافت نشد' });
      level = (parent.level || 0) + 1;
      path = `${parent.path}/${finalSlug}`;
    }

    const created = await Category.create({
      name,
      nameFa,
      description,
      parentId: parentId || null,
      level,
      path,
      slug: finalSlug,
      metaTitle: metaTitle || nameFa,
      metaDescription,
      isActive,
      sortOrder,
      imageUrl,
    });

    res.status(201).json({ success: true, message: 'دسته‌بندی با موفقیت ایجاد شد', data: created });
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ success: false, message: 'خطا در ایجاد دسته‌بندی', error: error.message });
  }
};

// Update category
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      nameFa,
      description,
      parentId,
      slug,
      metaTitle,
      metaDescription,
      isActive,
      sortOrder,
      imageUrl,
    } = req.body;

    const category = await Category.findByPk(id);
    if (!category) return res.status(404).json({ success: false, message: 'دسته‌بندی یافت نشد' });

    let finalSlug = category.slug;
    if (slug && slug !== category.slug) {
      finalSlug = slug.replace(/-+/g, '-');
      const exists = await Category.findOne({ where: { slug: finalSlug, id: { [Op.ne]: id } } });
      if (exists) return res.status(400).json({ success: false, message: 'این slug قبلاً استفاده شده است' });
    }

    // recompute level/path if parent or slug/name changed
    let level = category.level;
    let path = category.path;

    const nameSlugPart = (slug || name || category.slug).toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');

    if (typeof parentId !== 'undefined' && parentId !== category.parentId) {
      if (parentId) {
        const parent = await Category.findByPk(parentId);
        if (!parent) return res.status(400).json({ success: false, message: 'دسته‌بندی والد یافت نشد' });
        level = (parent.level || 0) + 1;
        path = `${parent.path}/${nameSlugPart}`;
      } else {
        level = 0;
        path = nameSlugPart;
      }
    } else if (slug || name) {
      // parent unchanged, but slug/name changed
      if (category.parentId) {
        const parent = await Category.findByPk(category.parentId);
        path = `${parent.path}/${nameSlugPart}`;
      } else {
        path = nameSlugPart;
      }
    }

    await category.update({
      name: typeof name !== 'undefined' ? name : category.name,
      nameFa: typeof nameFa !== 'undefined' ? nameFa : category.nameFa,
      description: typeof description !== 'undefined' ? description : category.description,
      parentId: typeof parentId !== 'undefined' ? parentId : category.parentId,
      level,
      path,
      slug: finalSlug,
      metaTitle: typeof metaTitle !== 'undefined' ? metaTitle : category.metaTitle,
      metaDescription: typeof metaDescription !== 'undefined' ? metaDescription : category.metaDescription,
      isActive: typeof isActive !== 'undefined' ? isActive : category.isActive,
      sortOrder: typeof sortOrder !== 'undefined' ? sortOrder : category.sortOrder,
      imageUrl: typeof imageUrl !== 'undefined' ? imageUrl : category.imageUrl,
    });

    res.status(200).json({ success: true, message: 'دسته‌بندی با موفقیت به‌روزرسانی شد', data: category });
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ success: false, message: 'خطا در به‌روزرسانی دسته‌بندی', error: error.message });
  }
};

// Delete category (only if no children and no products)
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findByPk(id);
    if (!category) return res.status(404).json({ success: false, message: 'دسته‌بندی یافت نشد' });

    const child = await Category.findOne({ where: { parentId: id } });
    if (child) return res.status(400).json({ success: false, message: 'این دسته‌بندی دارای زیردسته است و نمی‌توان آن را حذف کرد' });

    // check product linkage via many-to-many or string category
    const productsViaJoin = await Product.count({
      include: [{ model: Category, where: { id } }],
    }).catch(() => 0);

    const productsViaString = await Product.count({ where: { category: category.name } }).catch(() => 0);

    if ((productsViaJoin || 0) > 0 || (productsViaString || 0) > 0) {
      return res.status(400).json({ success: false, message: 'این دسته‌بندی دارای محصول است و نمی‌توان آن را حذف کرد' });
    }

    await category.destroy();
    res.status(200).json({ success: true, message: 'دسته‌بندی با موفقیت حذف شد' });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ success: false, message: 'خطا در حذف دسته‌بندی', error: error.message });
  }
};

// Get products by category (include subcategories optionally)
const getProductsByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { page = 1, limit = 20, includeSubcategories = 'true' } = req.query;

    const category = await Category.findByPk(categoryId);
    if (!category) return res.status(404).json({ success: false, message: 'دسته‌بندی یافت نشد' });

    let categoryIds = [Number(categoryId)];
    if (String(includeSubcategories) === 'true') {
      const subs = await Category.findAll({
        where: { path: { [Op.like]: `${category.path}%` }, id: { [Op.ne]: categoryId } },
        attributes: ['id'],
      });
      categoryIds = categoryIds.concat(subs.map((s) => s.id));
    }

    const offset = (Number(page) - 1) * Number(limit);
    const products = await Product.findAndCountAll({
      include: [{ model: Category, where: { id: categoryIds } }],
      limit: Number(limit),
      offset,
      order: [['name', 'ASC']],
    }).catch(async () => {
      // fallback if many-to-many not set up; return empty list
      return { rows: [], count: 0 };
    });

    res.status(200).json({
      success: true,
      data: products.rows,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: products.count,
        pages: Math.ceil(products.count / Number(limit) || 1),
      },
    });
  } catch (error) {
    console.error('Error fetching products by category:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت محصولات دسته‌بندی', error: error.message });
  }
};

module.exports = {
  getAllCategories,
  getCategoriesTree,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getProductsByCategory,
};

