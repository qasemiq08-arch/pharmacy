
const { PurchaseOrder, PurchaseOrderItem, Product, User } = require('../models');
const { sequelize } = require('../config/db');

const getPurchaseOrders = async (req, res) => {
  try {
    const purchaseOrders = await PurchaseOrder.findAll({
      include: [
        { model: User, as: 'createdBy' },
        { model: User, as: 'receivedBy' },
        {
          model: PurchaseOrderItem,
          include: [{ model: Product }],
        },
      ],
    });
    res.json(purchaseOrders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createPurchaseOrder = async (req, res) => {
  const { supplier, notes, items, createdBy } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Purchase order must have at least one item.' });
  }

  const transaction = await sequelize.transaction();

  try {
    const totalCost = items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);

    const purchaseOrder = await PurchaseOrder.create(
      {
        supplier,
        notes,
        totalCost,
        createdBy,
        status: 'ordered',
      },
      { transaction }
    );

    const purchaseOrderItems = items.map((item) => ({
      ...item,
      PurchaseOrderId: purchaseOrder.id,
    }));

    await PurchaseOrderItem.bulkCreate(purchaseOrderItems, { transaction });

    await transaction.commit();

    const result = await PurchaseOrder.findByPk(purchaseOrder.id, {
        include: [
            { model: User, as: 'createdBy' },
            {
                model: PurchaseOrderItem,
                include: [{ model: Product }],
            },
        ],
    });

    res.status(201).json(result);
  } catch (error) {
    await transaction.rollback();
    res.status(400).json({ message: error.message });
  }
};

module.exports = {
  getPurchaseOrders,
  createPurchaseOrder,
};
