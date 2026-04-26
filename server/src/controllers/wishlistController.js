const Wishlist = require('../models/Wishlist');
const AppError = require('../utils/AppError');

// @desc   Get wishlist
// @route  GET /api/wishlist
exports.getWishlist = async (req, res, next) => {
  try {
    let wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
      path: 'products.product',
      select: 'title price discountPrice images ratings brand slug stock status',
    });

    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user._id, products: [] });
    }

    // Filter out unavailable products
    const validProducts = wishlist.products.filter((p) => p.product && p.product.status === 'active');

    res.json({ success: true, data: { ...wishlist.toObject(), products: validProducts } });
  } catch (error) {
    next(error);
  }
};

// @desc   Toggle product in wishlist
// @route  POST /api/wishlist/:productId
exports.toggleWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;

    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
      wishlist = new Wishlist({ user: req.user._id, products: [] });
    }

    const existingIndex = wishlist.products.findIndex(
      (p) => p.product.toString() === productId
    );

    let message;
    if (existingIndex > -1) {
      wishlist.products.splice(existingIndex, 1);
      message = 'Removed from wishlist';
    } else {
      wishlist.products.push({ product: productId });
      message = 'Added to wishlist';
    }

    await wishlist.save();

    res.json({
      success: true,
      message,
      data: { inWishlist: existingIndex === -1, productId },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Remove product from wishlist
// @route  DELETE /api/wishlist/:productId
exports.removeFromWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;

    const wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) return next(new AppError('Wishlist not found', 404));

    wishlist.products = wishlist.products.filter(
      (p) => p.product.toString() !== productId
    );
    await wishlist.save();

    res.json({ success: true, message: 'Removed from wishlist' });
  } catch (error) {
    next(error);
  }
};

// @desc   Check if product is in wishlist
// @route  GET /api/wishlist/check/:productId
exports.checkWishlist = async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user._id });
    const inWishlist = wishlist
      ? wishlist.products.some((p) => p.product.toString() === req.params.productId)
      : false;

    res.json({ success: true, data: { inWishlist } });
  } catch (error) {
    next(error);
  }
};
