const ok = (res, data, meta) => res.status(200).json({ success: true, data, meta });
const created = (res, data, meta) => res.status(201).json({ success: true, data, meta });
const fail = (res, status, error, details) => res.status(status).json({ success: false, error, details });

module.exports = { ok, created, fail };