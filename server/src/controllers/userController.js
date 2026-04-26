const User = require('../models/User');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const { cloudinary } = require('../config/cloudinary');

// @desc   Update profile
// @route  PUT /api/users/profile
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone, gender, dateOfBirth } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;
    if (gender) updateData.gender = gender;
    if (dateOfBirth) updateData.dateOfBirth = dateOfBirth;

    const user = await User.findByIdAndUpdate(req.user._id, updateData, { new: true, runValidators: true });
    res.json({ success: true, data: user.toSafeObject() });
  } catch (error) {
    next(error);
  }
};

// @desc   Upload avatar
// @route  PUT /api/users/avatar
exports.updateAvatar = async (req, res, next) => {
  try {
    if (!req.file) return next(new AppError('No image uploaded', 400));

    // Delete old avatar
    const user = await User.findById(req.user._id);
    if (user.avatar && user.avatar.includes('cloudinary')) {
      const publicId = user.avatar.split('/').slice(-1)[0].split('.')[0];
      try { await cloudinary.uploader.destroy(`shopez/${publicId}`); } catch (e) {}
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: req.file.path },
      { new: true }
    );

    res.json({ success: true, data: { avatar: updatedUser.avatar } });
  } catch (error) {
    next(error);
  }
};

// @desc   Change password
// @route  PUT /api/users/password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (!user.password) {
      return next(new AppError('Cannot change password for social login accounts', 400));
    }

    if (!(await user.comparePassword(currentPassword))) {
      return next(new AppError('Current password is incorrect', 400));
    }

    user.password = newPassword;
    user.refreshTokens = []; // Invalidate all sessions
    await user.save();

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc   Delete account
// @route  DELETE /api/users/account
exports.deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (user.password && !(await user.comparePassword(password))) {
      return next(new AppError('Incorrect password', 400));
    }

    await User.findByIdAndDelete(req.user._id);
    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc   Get notifications
// @route  GET /api/users/notifications
exports.getNotifications = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Notification.countDocuments({ user: req.user._id }),
      Notification.countDocuments({ user: req.user._id, isRead: false }),
    ]);

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
        pagination: { total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Mark notification as read
// @route  PUT /api/users/notifications/:id/read
exports.markNotificationRead = async (req, res, next) => {
  try {
    if (req.params.id === 'all') {
      await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
      return res.json({ success: true, message: 'All notifications marked as read' });
    }

    await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true }
    );
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    next(error);
  }
};
