const { Op } = require('sequelize');
const IranDrug = require('../models/IranDrug');

// GET /api/v1/iran-drugs
// Query:
//   q: متن جستجو (امکان چند واژه با فاصله)
//   fields: فهرست فیلدها برای جستجو همزمان (CSV) - پیش‌فرض همه فیلدهای متنی
//   dosageForm, administrationRoute, supplier: فیلترهای متنی جداگانه
//   genericCode: فیلتر کد ژنریک
//   idFrom, idTo: محدوده عددی شناسه (برای فیلتر محدوده به‌مثابه تاریخ درج)
//   page, limit: صفحه‌بندی
exports.getIranDrugs = async (req, res, next) => {
  try {
    const q = (req.query.q || '').toString().trim();
    const dosageForm = (req.query.dosageForm || '').toString().trim();
    const administrationRoute = (req.query.administrationRoute || '').toString().trim();
    const supplier = (req.query.supplier || '').toString().trim();
    const genericCodeFilter = (req.query.genericCode || '').toString().trim();
    const idFrom = req.query.idFrom ? parseInt(req.query.idFrom, 10) : undefined;
    const idTo = req.query.idTo ? parseInt(req.query.idTo, 10) : undefined;
    const useMV = ['1', 'true', 'yes'].includes((req.query.useMV || '').toString().toLowerCase());

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const offset = (page - 1) * limit;

    // تعیین فیلدهای هدف برای جستجو
    const allSearchableFields = [
      'genericName',
      'genericNameFa',
      'brandName',
      'brandNameFa',
      'supplier',
      'genericCode',
      'dosageForm',
      'administrationRoute',
    ];
    const fieldsParam = (req.query.fields || '').toString().trim();
    const selectedFields = fieldsParam
      ? fieldsParam
          .split(',')
          .map((f) => f.trim())
          .filter((f) => allSearchableFields.includes(f))
      : allSearchableFields;

    // ساخت شرط جستجوی پیشرفته: هر واژه باید در یکی از فیلدهای انتخاب‌شده یافت شود
    let where = {};
    if (q) {
      const terms = q
        .split(/\s+/)
        .map((t) => t.trim())
        .filter(Boolean);
      if (terms.length > 0) {
        where[Op.and] = terms.map((term) => ({
          [Op.or]: selectedFields.map((field) => ({ [field]: { [Op.iLike]: `%${term}%` } })),
        }));
      }
    }

    if (dosageForm) {
      where = { ...where, dosageForm: { [Op.iLike]: `%${dosageForm}%` } };
    }
    if (administrationRoute) {
      where = { ...where, administrationRoute: { [Op.iLike]: `%${administrationRoute}%` } };
    }
    if (supplier) {
      where = { ...where, supplier: { [Op.iLike]: `%${supplier}%` } };
    }
    if (genericCodeFilter) {
      where = { ...where, genericCode: { [Op.iLike]: `%${genericCodeFilter}%` } };
    }
    if (typeof idFrom === 'number' || typeof idTo === 'number') {
      where = { ...where, id: {} };
      if (typeof idFrom === 'number') where.id[Op.gte] = idFrom;
      if (typeof idTo === 'number') where.id[Op.lte] = idTo;
    }

    if (useMV) {
      try {
        const { sequelize } = require('../config/db');
        const whereClauses = [];
        const replacements = {};

        if (q) {
          const terms = q.split(/\s+/).map((t) => t.trim()).filter(Boolean);
          for (let i = 0; i < terms.length; i++) {
            const key = `term${i}`;
            replacements[key] = `%${terms[i]}%`;
            whereClauses.push(`search_text ILIKE :${key}`);
          }
        }
        if (dosageForm) {
          replacements.dosageForm = `%${dosageForm}%`;
          whereClauses.push(`"dosageForm" ILIKE :dosageForm`);
        }
        if (administrationRoute) {
          replacements.administrationRoute = `%${administrationRoute}%`;
          whereClauses.push(`"administrationRoute" ILIKE :administrationRoute`);
        }
        if (supplier) {
          replacements.supplier = `%${supplier}%`;
          whereClauses.push(`"supplier" ILIKE :supplier`);
        }
        if (genericCodeFilter) {
          replacements.genericCode = `%${genericCodeFilter}%`;
          whereClauses.push(`"genericCode" ILIKE :genericCode`);
        }
        if (typeof idFrom === 'number') {
          replacements.idFrom = idFrom;
          whereClauses.push(`id >= :idFrom`);
        }
        if (typeof idTo === 'number') {
          replacements.idTo = idTo;
          whereClauses.push(`id <= :idTo`);
        }

        const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

        const countSql = `SELECT COUNT(*)::int AS cnt FROM iran_drugs_search_mv ${whereSql};`;
        const dataSql = `
          SELECT id, "genericCode", "genericName", "genericNameFa", "brandName", "brandNameFa", "dosageForm", "administrationRoute", "supplier"
          FROM iran_drugs_search_mv
          ${whereSql}
          ORDER BY id ASC
          LIMIT :limit OFFSET :offset;
        `;
        replacements.limit = limit;
        replacements.offset = offset;

        const [countRows] = await sequelize.query(countSql, { replacements });
        const [rows] = await sequelize.query(dataSql, { replacements });
        const count = (countRows && countRows[0] && countRows[0].cnt) || 0;

        return res.json({
          data: rows,
          pagination: {
            total: count,
            page,
            pages: Math.max(Math.ceil(count / limit), 1),
            limit,
          },
          source: 'materialized_view',
        });
      } catch (e) {
        // Fallback: materialized view not available, continue with ORM query
      }
    }

    const { rows, count } = await IranDrug.findAndCountAll({
      where,
      limit,
      offset,
      order: [['id', 'ASC']],
      attributes: ['id', 'genericCode', 'genericName', 'genericNameFa', 'brandName', 'brandNameFa', 'dosageForm', 'administrationRoute', 'supplier'],
    });

    res.json({
      data: rows,
      pagination: {
        total: count,
        page,
        pages: Math.max(Math.ceil(count / limit), 1),
        limit,
      },
    });
  } catch (err) {
    next(err);
  }
};
