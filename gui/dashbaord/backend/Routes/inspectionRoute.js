const express = require('express')
const router = express.Router()
const { getDailyRecordsData,uploadImages, insertDetectionRecordsData, getDailyShiftRecordsData, getLastInspectionTime, getBoundingBoxesByInspectionID, getLast24HrInspectionByVariant, getInspectionDetailsByID, forceInspectionOk, getPositionCheck} = require('../Controllers/inspectionController')

router.get('/get_daily_records', getDailyRecordsData);
router.get('/get_shift_records', getDailyShiftRecordsData)
router.post('/insert_detections', insertDetectionRecordsData);
router.get('/get_last_inspection_time', getLastInspectionTime);
router.post('/uploadimages', uploadImages);
router.get('/get-bounding-boxes-by-inspection-id/:inspection_id', getBoundingBoxesByInspectionID);
router.get("/get-last-24-hours-inspection-variant_id", getLast24HrInspectionByVariant);
router.get("/get-inspection-details/:id", getInspectionDetailsByID);
router.put("/force-ok", forceInspectionOk);
router.get("/get-position-check/:id",getPositionCheck);

module.exports = router