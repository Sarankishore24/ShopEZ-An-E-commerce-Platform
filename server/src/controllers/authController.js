const crypto = require('crypto');
const User = require('../models/User');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { sendEmail, emailTemplates } = require('../utils/email');
const AppError = require('../utils/AppError');

// Helper: generate 6-digit OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// @desc   Register new user
// @route  POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new AppError('Email already registered', 400));
    }

    const otp = generateOTP();
    const user = await User.create({
      name,
      email,
      password,
      role: role === 'seller' ? 'customer' : (role || 'customer'), // seller requires application
      emailVerificationToken: otp,
      emailVerificationExpires: Date.now() + 10 * 60 * 1000, // 10 min
    });

    // Send verification email
    try {
      const { subject, html } = emailTemplates.verifyEmail(user.firstName, otp);
      await sendEmail({ to: email, subject, html });
    } catch (emailErr) {
      console.error('Verification email failed:', emailErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please verify your email.',
      data: { userId: user._id, email: user.email },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Verify email with OTP
// @route  POST /api/auth/verify-email
exports.verifyEmail = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    const user = await User.findOne({
      email,
      emailVerificationToken: otp,
      emailVerificationExpires: { $gt: Date.now() },
    });

    if (!user) {
      return next(new AppError('Invalid or expired OTP', 400));
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save({ validateBeforeSave: false });

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshTokens.push(refreshToken);
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: 'Email verified successfully',
      data: { accessToken, refreshToken, user: user.toSafeObject() },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Login user
// @route  POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return next(new AppError('Invalid email or password', 401));
    }

    if (user.isBanned) {
      return next(new AppError('Your account has been banned. Contact support.', 403));
    }

    if (!user.isEmailVerified) {
      // Resend OTP
      const otp = generateOTP();
      user.emailVerificationToken = otp;
      user.emailVerificationExpires = Date.now() + 10 * 60 * 1000;
      await user.save({ validateBeforeSave: false });
      try {
        const { subject, html } = emailTemplates.verifyEmail(user.firstName, otp);
        await sendEmail({ to: email, subject, html });
      } catch (e) {}
      return next(new AppError('Please verify your email. A new OTP has been sent.', 403));
    }

    user.lastLogin = Date.now();
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Keep max 5 refresh tokens per user
    if (user.refreshTokens.length >= 5) {
      user.refreshTokens.shift();
    }
    user.refreshTokens.push(refreshToken);
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: 'Login successful',
      data: { accessToken, refreshToken, user: user.toSafeObject() },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Refresh access token
// @route  POST /api/auth/refresh-token
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return next(new AppError('Refresh token required', 400));
    }

    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.id);

    if (!user || !user.refreshTokens.includes(refreshToken)) {
      return next(new AppError('Invalid refresh token', 401));
    }

    // Rotate tokens
    user.refreshTokens = user.refreshTokens.filter((t) => t !== refreshToken);
    const newAccessToken = generateAccessToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);
    user.refreshTokens.push(newRefreshToken);
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      data: { accessToken: newAccessToken, refreshToken: newRefreshToken },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Logout user
// @route  POST /api/auth/logout
exports.logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken && req.user) {
      req.user.refreshTokens = req.user.refreshTokens?.filter((t) => t !== refreshToken);
      await User.findByIdAndUpdate(req.user._id, { refreshTokens: req.user.refreshTokens });
    }
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc   Get current user
// @route  GET /api/auth/me
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ success: true, data: user.toSafeObject() });
  } catch (error) {
    next(error);
  }
};

// @desc   Forgot password - send OTP
// @route  POST /api/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      // Don't reveal user existence
      return res.json({
        success: true,
        message: 'If that email exists, a reset OTP has been sent.',
      });
    }

    const otp = generateOTP();
    user.passwordResetOTP = otp;
    user.passwordResetOTPExpires = Date.now() + 10 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    try {
      const { subject, html } = emailTemplates.passwordReset(user.firstName, otp);
      await sendEmail({ to: email, subject, html });
    } catch (e) {
      user.passwordResetOTP = undefined;
      user.passwordResetOTPExpires = undefined;
      await user.save({ validateBeforeSave: false });
      return next(new AppError('Failed to send email. Try again.', 500));
    }

    res.json({ success: true, message: 'If that email exists, a reset OTP has been sent.' });
  } catch (error) {
    next(error);
  }
};

// @desc   Reset password with OTP
// @route  POST /api/auth/reset-password
exports.resetPassword = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;

    const user = await User.findOne({
      email,
      passwordResetOTP: otp,
      passwordResetOTPExpires: { $gt: Date.now() },
    }).select('+password');

    if (!user) {
      return next(new AppError('Invalid or expired OTP', 400));
    }

    user.password = newPassword;
    user.passwordResetOTP = undefined;
    user.passwordResetOTPExpires = undefined;
    user.refreshTokens = []; // Invalidate all sessions
    await user.save();

    res.json({ success: true, message: 'Password reset successful. Please login.' });
  } catch (error) {
    next(error);
  }
};

// @desc   Google OAuth callback handler
exports.googleCallback = async (req, res) => {
  try {
    const user = req.user;
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    await User.findByIdAndUpdate(user._id, {
      $push: { refreshTokens: refreshToken },
      lastLogin: Date.now(),
    });

    // Redirect to frontend with tokens
    res.redirect(
      `${process.env.CLIENT_URL}/auth/callback?accessToken=${accessToken}&refreshToken=${refreshToken}`
    );
  } catch (error) {
    res.redirect(`${process.env.CLIENT_URL}/login?error=oauth_failed`);
  }
};
