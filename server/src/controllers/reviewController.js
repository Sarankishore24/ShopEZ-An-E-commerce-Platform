const Review = require('../models/Review');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');

// @desc   Get product reviews
// @route  GET /api/reviews/:productId
exports.getProductReviews = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { sort = 'newest', page = 1, limit = 10 } = req.query;

    let sortObj = {};
    switch (sort) {
      case 'helpful': sortObj = { helpfulVotes: -1 }; break;
      case 'highest': sortObj = { rating: -1 }; break;
      case 'lowest': sortObj = { rating: 1 }; break;
      case 'newest':
      default: sortObj = { createdAt: -1 };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [reviews, total] = await Promise.all([
      Review.find({ product: productId, isApproved: true })
        .populate('user', 'name avatar')
        .sort(sortObj)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Review.countDocuments({ product: productId, isApproved: true }),
    ]);

    // Rating distribution
    const distribution = await Review.aggregate([
      { $match: { product: require('mongoose').Types.ObjectId.createFromHexString(productId) } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);

    const ratingDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    distribution.forEach((d) => (ratingDist[d._id] = d.count));

    res.json({
      success: true,
      data: {
        reviews,
        ratingDistribution: ratingDist,
        pagination: { total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Create review
// @route  POST /api/reviews
exports.createReview = async (req, res, next) => {
  try {
    const { productId, orderId, rating, title, body } = req.body;

    // Verify purchase
    const order = await Order.findById(orderId);
    if (!order || order.user.toString() !== req.user._id.toString()) {
      return next(new AppError('You must purchase this product to review it', 403));
    }

    const hasProduct = order.items.some((item) => item.product.toString() === productId);
    if (!hasProduct) {
      return next(new AppError('Product not found in this order', 400));
    }

    if (order.status !== 'delivered') {
      return next(new AppError('You can only review after delivery', 400));
    }

    // Check existing review
    const existing = await Review.findOne({ product: productId, user: req.user._id, order: orderId });
    if (existing) {
      return next(new AppError('You have already reviewed this product for this order', 400));
    }

    const review = await Review.create({
      product: productId,
      user: req.user._id,
      order: orderId,
      rating,
      title,
      body,
      isVerifiedPurchase: true,
    });

    await review.populate('user', 'name avatar');
    res.status(201).json({ success: true, data: review });
  } catch (error) {
    next(error);
  }
};

// @desc   Update review
// @route  PUT /api/reviews/:id
exports.updateReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return next(new AppError('Review not found', 404));
    if (review.user.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized', 403));
    }

    const { rating, title, body } = req.body;
    if (rating) review.rating = rating;
    if (title !== undefined) review.title = title;
    if (body) review.body = body;

    await review.save();
    await review.populate('user', 'name avatar');

    res.json({ success: true, data: review });
  } catch (error) {
    next(error);
  }
};

// @desc   Delete review
// @route  DELETE /api/reviews/:id
exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return next(new AppError('Review not found', 404));

    if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return next(new AppError('Not authorized', 403));
    }

    await review.deleteOne();
    res.json({ success: true, message: 'Review deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc   Vote review as helpful
// @route  POST /api/reviews/:id/helpful
exports.voteHelpful = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return next(new AppError('Review not found', 404));

    const alreadyVoted = review.helpfulVotes.includes(req.user._id);
    if (alreadyVoted) {
      review.helpfulVotes.pull(req.user._id);
    } else {
      review.helpfulVotes.push(req.user._id);
    }

    await review.save();
    res.json({ success: true, data: { helpfulCount: review.helpfulVotes.length, voted: !alreadyVoted } });
  } catch (error) {
    next(error);
  }
};
