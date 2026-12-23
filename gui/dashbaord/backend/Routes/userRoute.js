const express = require('express')
const authenticateToken=require('../Middleware/authenticateToken')
const router = express.Router()
const {
  registerUser,
  loginUser,
  myprofile,
  reset_password,
  get_profiles,
  delete_user
} = require('../Controllers/userController')

router.post('/', registerUser)
router.post('/login', loginUser)
router.get('/myprofile', authenticateToken, myprofile)
router.post('/reset_password', reset_password)
router.get('/get_profiles', get_profiles)
router.post('/reset_password', reset_password)
router.post('/delete_user', delete_user);

module.exports = router