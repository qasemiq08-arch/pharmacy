const express = require('express');
const { getIranDrugs } = require('../controllers/iranDrugs');

const router = express.Router();

// Public read-only list of IranDrugs
router.get('/', getIranDrugs);

module.exports = router;

