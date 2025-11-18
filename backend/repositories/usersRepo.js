const User = require('../models/User');
const { isDbReady } = require('../config/db');
const bcrypt = require('bcryptjs');

// Helper to mimic the old repo's output structure, including _id
const mapUser = (user) => {
  if (!user) return null;
  const plainUser = user.get({ plain: true });
  return {
    ...plainUser,
    _id: plainUser.id, // mimic Mongo _id for potential frontend expectations
  };
};

exports.findByEmail = async (email) => {
  if (!isDbReady()) return null;
  const user = await User.findOne({ where: { email }, attributes: ['id','name','email','role','password','phone','address','avatarUrl'] });
  return mapUser(user);
};

exports.findById = async (id) => {
  if (!isDbReady()) return null;
  const user = await User.findByPk(id, { attributes: ['id','name','email','role','password','phone','address','avatarUrl'] });
  return mapUser(user);
};

exports.create = async ({ name, email, passwordHash, role = 'user' }) => {
  if (!isDbReady()) return null;
  const newUser = await User.create({
    name,
    email,
    password: passwordHash, // The model will hash this in beforeCreate hook
    role,
  });
  return mapUser(newUser);
};

exports.findAll = async () => {
  if (!isDbReady()) return [];
  const users = await User.findAll({ order: [['name', 'ASC']] });
  return users.map(mapUser);
};

exports.updateRole = async (id, role) => {
  if (!isDbReady()) return null;
  const user = await User.findByPk(id);
  if (!user) return null;
  const updated = await user.update({ role });
  return mapUser(updated);
};

exports.list = async ({ q, page = 1, limit = 20 }) => {
  if (!isDbReady()) return { items: [], total: 0, page: 1, limit: Number(limit) || 20 };
  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(parseInt(limit, 10) || 20, 100);
  const offset = (pageNum - 1) * limitNum;
  const where = {};
  if (q && String(q).trim()) {
    const { Op } = require('sequelize');
    where[Op.or] = [
      { name: { [Op.iLike]: `%${String(q).trim()}%` } },
      { email: { [Op.iLike]: `%${String(q).trim()}%` } },
    ];
  }
  const { count, rows } = await User.findAndCountAll({ where, limit: limitNum, offset, order: [['name', 'ASC']] });
  return { items: rows.map(mapUser), total: count, page: pageNum, limit: limitNum };
};

exports.updateById = async (id, payload) => {
  if (!isDbReady()) return null;
  const user = await User.findByPk(id);
  if (!user) return null;
  const updates = { name: payload.name, email: payload.email, role: payload.role, phone: payload.phone, address: payload.address, avatarUrl: payload.avatarUrl };
  if (payload.password && String(payload.password).trim()) {
    const salt = await bcrypt.genSalt(10);
    updates.password = await bcrypt.hash(payload.password, salt);
  }
  const updated = await user.update(updates);
  return mapUser(updated);
};

exports.deleteById = async (id) => {
  if (!isDbReady()) return false;
  const deleted = await User.destroy({ where: { id } });
  return deleted > 0;
};
