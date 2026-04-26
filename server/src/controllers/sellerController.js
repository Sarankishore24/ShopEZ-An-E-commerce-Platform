const Product = require('../models/Product');
const Order = require('../models/Order');
const SellerApplication = require('../models/SellerApplication');
const AppError = require('../utils/AppError');

// @desc   Seller analytics
// @route  GET /api/seller/analytics
exports.getSellerAnalytics = async (req, res, next) => {
  try {
    const sellerId = req.user._id;

    // Total revenue for this seller
    const revenueAgg = await Order.aggregate([
      {
        $match: {
          paymentStatus: 'paid',
          'items.seller': sellerId,
        },
      },
      { $unwind: '$items' },
      { $match: { 'items.seller': sellerId } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          totalOrders: { $addToSet: '$_id' },
        },
      },
    ]);

    // Monthly revenue chart (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyRevenue = await Order.aggregate([
      {
        $match: {
          paymentStatus: 'paid',
          'items.seller': sellerId,
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      { $unwind: '$items' },
      { $match: { 'items.seller': sellerId } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          orders: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Top products
    const topProducts = await Product.find({ seller: sellerId, status: 'active' })
      .select('title salesCount price discountPrice images ratings')
      .sort({ salesCount: -1 })
      .limit(5);

    const totalProducts = await Product.countDocuments({ seller: sellerId });
    const activeProducts = await Product.countDocuments({ seller: sellerId, status: 'active' });

    res.json({
      success: true,
      data: {
        totalRevenue: revenueAgg[0]?.totalRevenue || 0,
        totalOrders: revenueAgg[0]?.totalOrders?.length || 0,
        totalProducts,
        activeProducts,
        monthlyRevenue,
        topProducts,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Get seller's orders
// @route  GET /api/seller/orders
exports.getSellerOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;

    const matchQuery = { 'items.seller': req.user._id };

    const skip = (Number(page) - 1) * Number(limit);

    let ordersQuery = Order.find(matchQuery)
      .populate('user', 'name email')
      .populate('items.product', 'title images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const [orders, total] = await Promise.all([
      ordersQuery.lean(),
      Order.countDocuments(matchQuery),
    ]);

    // Filter items to only this seller's items
    const filteredOrders = orders.map((order) => ({
      ...order,
      items: order.items.filter(
        (item) => item.seller?.toString() === req.user._id.toString()
      ),
    }));

    res.json({
      success: true,
      data: {
        orders: filteredOrders,
        pagination: { total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Update item status in order (seller)
// @route  PUT /api/seller/orders/:orderId/items/:itemId/status
exports.updateItemStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.orderId);

    if (!order) return next(new AppError('Order not found', 404));

    const item = order.items.id(req.params.itemId);
    if (!item) return next(new AppError('Item not found', 404));

    if (item.seller?.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized to update this item', 403));
    }

    item.status = status;
    await order.save();

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

// @desc   Apply as seller
// @route  POST /api/seller/apply
exports.applyAsSeller = async (req, res, next) => {
  try {
    const existing = await SellerApplication.findOne({ user: req.user._id });
    if (existing) {
      return next(new AppError(`Application already ${existing.status}`, 400));
    }

    const application = await SellerApplication.create({
      user: req.user._id,
      ...req.body,
    });

    res.status(201).json({ success: true, data: application });
  } catch (error) {
    next(error);
  }
};

// @desc   Get seller's application status
// @route  GET /api/seller/application
exports.getApplicationStatus = async (req, res, next) => {
  try {
    const application = await SellerApplication.findOne({ user: req.user._id });
    res.json({ success: true, data: application });
  } catch (error) {
    next(error);
  }
};
