const express = require('express');
const router = express.Router();
const {
  updateProfile, updateAvatar, changePassword, deleteAccount,
  getNotifications, markNotificationRead,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

router.use(protect);
router.put('/profile', updateProfile);
router.put('/avatar', upload.single('avatar'), updateAvatar);
router.put('/password', changePassword);
router.delete('/account', deleteAccount);
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markNotificationRead);

module.exports = router;
