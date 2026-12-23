const express = require('express')
const router = express.Router()
const {get_box_elements, add_box_element, delete_box_element, get_master_copy, getMasterCopyDetails} = require('../Controllers/mastercopyController');

router.get('/get_box_elements/:part_id/:camera_name', get_box_elements);
router.post('/add_box_element', add_box_element);
router.post('/delete_box_element', delete_box_element);
router.get('/get_master_copy',get_master_copy);
router.get('/get_master_copy_details/:variant_id', getMasterCopyDetails);

module.exports = router