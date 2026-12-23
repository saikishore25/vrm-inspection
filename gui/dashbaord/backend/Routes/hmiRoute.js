const express = require('express');
const hmiController = require('../Controllers/hmiController.js');

const router = express.Router();

router.post('/postrecipe', hmiController?.postRecipe);
router.post('/deleterecipe', hmiController?.deleteRecipe);
router.get('/getpartslist', hmiController?.getPartsList);
router.post('/editrecipe', hmiController?.editRecipe);
router.post('/save-faultlogger', hmiController?.saveFaultLogger);
router.get('/get-faultlogger', hmiController?.getFaultLogger);

module.exports = router;