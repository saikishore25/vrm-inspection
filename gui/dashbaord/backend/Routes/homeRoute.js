const express = require('express')
const router = express.Router()
const { getDashboardData} = require('../Controllers/homeController')

router.get('/get-dashboard-data/:date/:shift',getDashboardData);

module.exports = router
