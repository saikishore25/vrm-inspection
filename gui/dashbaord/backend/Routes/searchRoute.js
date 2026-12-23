const express = require('express')
const router = express.Router()
const { searchPage } = require('../Controllers/searchController');

router.post('/get-search-data', searchPage);

module.exports = router