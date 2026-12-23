const express = require('express')
const router = express.Router()
const {getReportsData} = require('../Controllers/reportsController')

router.get('/get-reports-data/:from_date/:to_date/:shift', getReportsData);

module.exports = router