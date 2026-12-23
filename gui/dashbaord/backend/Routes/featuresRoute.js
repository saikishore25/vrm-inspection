const express = require('express')
const router = express.Router()
const { get_global_features,post_global_features,get_camera_features, post_camera_features, post_on_all_camera_features } = require('../Controllers/featuresController')

router.get('/global_features',get_global_features);
router.post('/global_features',post_global_features);
router.get('/camera_features',get_camera_features);
router.post('/camera_features',post_camera_features);
router.post('/on_all_camera_features',post_on_all_camera_features);


module.exports = router