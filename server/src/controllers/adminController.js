const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Coupon = require('../models/Coupon');
const SellerApplication = require('../models/SellerApplication');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');

// @desc   Admin dashboard stats
// @route  GET /api/admin/dashboard/stats
exports.getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalProducts,
      totalOrders,
      revenueResult,
      pendingOrders,
      pendingProducts,
      pendingSellerApps,
    ] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments({ status: 'active' }),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Order.countDocuments({ status: 'pending' }),
      Product.countDocuments({ status: 'pending' }),
      SellerApplication.countDocuments({ status: 'pending' }),
    ]);

    // Monthly revenue chart (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyRevenue = await Order.aggregate([
      {
        $match: {
          paymentStatus: 'paid',
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Top products by sales
    const topProducts = await Product.find({ status: 'active' })
      .select('title salesCount images price discountPrice')
      .sort({ salesCount: -1 })
      .limit(5)
      .lean();

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalProducts,
          totalOrders,
          totalRevenue: revenueResult[0]?.total || 0,
          pendingOrders,
          pendingProducts,
          pendingSellerApps,
        },
        monthlyRevenue,
        topProducts,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Get all users
// @route  GET /api/admin/users
exports.getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role, search, isBanned } = req.query;
    const query = {};
    if (role) query.role = role;
    if (typeof isBanned !== 'undefined') query.isBanned = isBanned === 'true';
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(query).select('-password -refreshTokens').skip(skip).limit(Number(limit)).lean(),
      User.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: { users, pagination: { total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) } },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Ban/unban user
// @route  PUT /api/admin/users/:id/ban
exports.toggleBanUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return next(new AppError('User not found', 404));
    if (user.role === 'admin') return next(new AppError('Cannot ban admin users', 400));

    user.isBanned = !user.isBanned;
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: `User ${user.isBanned ? 'banned' : 'unbanned'} successfully`,
      data: { isBanned: user.isBanned },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Change user role
// @route  PUT /api/admin/users/:id/role
exports.changeUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['customer', 'seller', 'admin'].includes(role)) {
      return next(new AppError('Invalid role', 400));
    }

    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password');
    if (!user) return next(new AppError('User not found', 404));

    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

// @desc   Get all orders (admin)
// @route  GET /api/admin/orders
exports.getAllOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, paymentStatus } = req.query;
    const query = {};
    if (status) query.status = status;
    if (paymentStatus) query.paymentStatus = paymentStatus;

    const skip = (Number(page) - 1) * Number(limit);
    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Order.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: { orders, pagination: { total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) } },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Update order status (admin)
// @route  PUT /api/admin/orders/:id/status
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const order = await Order.findById(req.params.id).populate('user', 'name email');

    if (!order) return next(new AppError('Order not found', 404));

    order.status = status;
    order.statusHistory.push({ status, note: note || `Status updated to ${status}` });

    if (status === 'delivered') {
      order.deliveredAt = new Date();
      order.paymentStatus = 'paid';
    }

    await order.save();

    // Notify user
    await Notification.create({
      user: order.user._id,
      title: 'Order Status Updated',
      message: `Your order #${order.orderNumber} is now ${status.toUpperCase()}`,
      type: 'shipping',
      link: `/orders/${order._id}`,
    });

    // Email notification
    try {
      const { subject, html } = require('../utils/email').emailTemplates.orderStatusUpdate(
        order.user.name, order, status
      );
      await require('../utils/email').sendEmail({ to: order.user.email, subject, html });
    } catch (e) {}

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

// @desc   Approve/reject product
// @route  PUT /api/admin/products/:id/approve
exports.approveProduct = async (req, res, next) => {
  try {
    const { action, reason } = req.body; // action: 'approve' | 'reject'
    const Product = require('../models/Product');
    const product = await Product.findById(req.params.id);

    if (!product) return next(new AppError('Product not found', 404));

    product.status = action === 'approve' ? 'active' : 'rejected';
    if (reason) product.rejectionReason = reason;
    await product.save();

    // Notify seller
    await Notification.create({
      user: product.seller,
      title: `Product ${action === 'approve' ? 'Approved' : 'Rejected'}`,
      message: `Your product "${product.title}" has been ${action === 'approve' ? 'approved and is now live' : `rejected. Reason: ${reason}`}`,
      type: 'seller',
    });

    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

// @desc   Get seller applications
// @route  GET /api/admin/seller-applications
exports.getSellerApplications = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = status ? { status } : {};

    const applications = await SellerApplication.find(query)
      .populate('user', 'name email avatar')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: applications });
  } catch (error) {
    next(error);
  }
};

// @desc   Approve/reject seller application
// @route  PUT /api/admin/seller-applications/:id
exports.reviewSellerApplication = async (req, res, next) => {
  try {
    const { action, reason } = req.body;
    const application = await SellerApplication.findById(req.params.id);

    if (!application) return next(new AppError('Application not found', 404));

    application.status = action === 'approve' ? 'approved' : 'rejected';
    application.reviewedBy = req.user._id;
    application.reviewedAt = new Date();
    if (reason) application.rejectionReason = reason;
    await application.save();

    if (action === 'approve') {
      await User.findByIdAndUpdate(application.user, { role: 'seller' });
    }

    await Notification.create({
      user: application.user,
      title: `Seller Application ${action === 'approve' ? 'Approved' : 'Rejected'}`,
      message:
        action === 'approve'
          ? 'Congratulations! Your seller application has been approved. You can now start selling!'
          : `Your seller application was rejected. Reason: ${reason}`,
      type: 'seller',
    });

    res.json({ success: true, data: application });
  } catch (error) {
    next(error);
  }
};

// CATEGORY MANAGEMENT
exports.createCategory = async (req, res, next) => {
  try {
    const Category = require('../models/Category');
    const category = await Category.create(req.body);
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const Category = require('../models/Category');
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!category) return next(new AppError('Category not found', 404));
    res.json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const Category = require('../models/Category');
    await Category.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    next(error);
  }
};

// COUPON MANAGEMENT
exports.getCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, data: coupons });
  } catch (error) {
    next(error);
  }
};

exports.createCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.create(req.body);
    res.status(201).json({ success: true, data: coupon });
  } catch (error) {
    next(error);
  }
};

exports.updateCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!coupon) return next(new AppError('Coupon not found', 404));
    res.json({ success: true, data: coupon });
  } catch (error) {
    next(error);
  }
};

exports.deleteCoupon = async (req, res, next) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Coupon deleted' });
  } catch (error) {
    next(error);
  }
};
