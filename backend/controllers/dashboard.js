const { Product, Sale } = require('../models');
const { Op } = require('sequelize');
const { sequelize, isDbReady } = require('../config/db');

// @desc      Get dashboard data
// @route     GET /api/v1/dashboard
// @access    Private
exports.getDashboardData = async (req, res, next) => {
  try {
    if (!isDbReady()) {
      return res.status(200).json({
        success: true,
        data: {
          totalProducts: 0,
          totalSales: 0,
          totalRevenue: 0,
          todaySales: 0,
          todayRevenue: 0,
          lowStockProducts: [],
          recentSales: [],
        },
      });
    }
    // Overall totals
    const totalProducts = await Product.count();
    const totalSales = await Sale.count();
    const totalRevenue = await Sale.sum('total');

    // Today window
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todaySales = await Sale.count({
      where: {
        createdAt: {
          [Op.gte]: today,
          [Op.lt]: tomorrow,
        },
      },
    });

    const todayRevenue = await Sale.sum('total', {
      where: {
        createdAt: {
          [Op.gte]: today,
          [Op.lt]: tomorrow,
        },
      },
    });

    // Products below low-stock threshold
    const lowStockProducts = await Product.findAll({
      where: {
        stock: { [Op.lt]: sequelize.col('lowStock') },
      },
      order: [['stock', 'ASC']],
      limit: 20,
    });

    // Recent sales
    const recentSales = await Sale.findAll({
      order: [['createdAt', 'DESC']],
      limit: 5,
    });

    res.status(200).json({
      success: true,
      data: {
        totalProducts,
        totalSales,
        totalRevenue: totalRevenue || 0,
        todaySales,
        todayRevenue: todayRevenue || 0,
        lowStockProducts,
        recentSales,
      },
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};