const express = require('express')
const router = express.Router()
const { analytics_data } = require('../Controllers/analyticsController')

router.get('/get-analytics-data/:startdate/:enddate/:shift',analytics_data);

module.exports = router