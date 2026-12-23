const express = require('express')
const router = express.Router()
// const { dashboard, vehicle_detection } = require('../Controllers/homeController')

router.get('/',dashboard);
router.get('/vehicle_detection',vehicle_detection);

module.exports = router