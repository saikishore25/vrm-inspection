const express = require('express')
const router = express.Router()
const {get_shift_timing, update_shift_timing, get_camera_name_list, update_camera_name_list, getActivityLogs, postActivityLog} = require('../Controllers/configController');

router.get('/get_shift_details', get_shift_timing);
router.post('/update_shift_timing', update_shift_timing);
router.get('/get_cameraname_list',get_camera_name_list);
router.post('/update_cameraname_list',update_camera_name_list);
router.post('/post-activity-log',postActivityLog);
router.get("/get-activity-logs", getActivityLogs);

module.exports = router