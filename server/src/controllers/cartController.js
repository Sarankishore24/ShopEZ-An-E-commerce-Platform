const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const AppError = require('../utils/AppError');

// @desc   Get cart
// @route  GET /api/cart
exports.getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate({
      path: 'items.product',
      select: 'title price discountPrice images stock brand slug status',
    });

    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    res.json({ success: true, data: cart });
  } catch (error) {
    next(error);
  }
};

// @desc   Add item to cart
// @route  POST /api/cart
exports.addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1, selectedVariants = [] } = req.body;

    const product = await Product.findById(productId);
    if (!product || product.status !== 'active') {
      return next(new AppError('Product not available', 404));
    }
    if (product.stock < quantity) {
      return next(new AppError(`Only ${product.stock} items in stock`, 400));
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const price = product.discountPrice || product.price;

    // Check if same product+variant combo already in cart
    const existingIndex = cart.items.findIndex(
      (item) =>
        item.product.toString() === productId &&
        JSON.stringify(item.selectedVariants) === JSON.stringify(selectedVariants)
    );

    if (existingIndex > -1) {
      const newQty = cart.items[existingIndex].quantity + quantity;
      if (newQty > product.stock) {
        return next(new AppError(`Only ${product.stock} items available`, 400));
      }
      cart.items[existingIndex].quantity = newQty;
    } else {
      cart.items.push({ product: productId, quantity, selectedVariants, price });
    }

    await cart.save();
    await cart.populate({ path: 'items.product', select: 'title price discountPrice images stock brand slug' });

    res.json({ success: true, message: 'Added to cart', data: cart });
  } catch (error) {
    next(error);
  }
};

// @desc   Update cart item quantity
// @route  PUT /api/cart/:itemId
exports.updateCartItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart) return next(new AppError('Cart not found', 404));

    const item = cart.items.id(req.params.itemId);
    if (!item) return next(new AppError('Item not found in cart', 404));

    const product = await Product.findById(item.product);
    if (quantity > product.stock) {
      return next(new AppError(`Only ${product.stock} items available`, 400));
    }

    item.quantity = quantity;
    await cart.save();
    await cart.populate({ path: 'items.product', select: 'title price discountPrice images stock brand slug' });

    res.json({ success: true, data: cart });
  } catch (error) {
    next(error);
  }
};

// @desc   Remove item from cart
// @route  DELETE /api/cart/:itemId
exports.removeCartItem = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return next(new AppError('Cart not found', 404));

    cart.items = cart.items.filter((item) => item._id.toString() !== req.params.itemId);
    await cart.save();

    res.json({ success: true, message: 'Item removed', data: cart });
  } catch (error) {
    next(error);
  }
};

// @desc   Apply coupon to cart
// @route  POST /api/cart/coupon
exports.applyCoupon = async (req, res, next) => {
  try {
    const { code } = req.body;
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');

    if (!cart || cart.items.length === 0) {
      return next(new AppError('Cart is empty', 400));
    }

    const coupon = await Coupon.findOne({ code: code.toUpperCase() });
    if (!coupon || !coupon.isValid) {
      return next(new AppError('Invalid or expired coupon', 400));
    }

    // Check usage limit per user
    const userUsage = coupon.usedBy.filter((u) => u.user.toString() === req.user._id.toString()).length;
    if (userUsage >= coupon.userUsageLimit) {
      return next(new AppError('You have already used this coupon the maximum number of times', 400));
    }

    const subtotal = cart.subtotal;
    if (subtotal < coupon.minOrderAmount) {
      return next(new AppError(`Minimum order amount of ₹${coupon.minOrderAmount} required`, 400));
    }

    let discount = 0;
    if (coupon.type === 'percentage') {
      discount = (subtotal * coupon.value) / 100;
      if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
    } else {
      discount = coupon.value;
    }

    cart.coupon = coupon._id;
    cart.couponDiscount = discount;
    await cart.save();

    res.json({
      success: true,
      message: `Coupon applied! You saved ₹${discount.toFixed(2)}`,
      data: { discount, subtotal, total: subtotal - discount },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Remove coupon from cart
// @route  DELETE /api/cart/coupon
exports.removeCoupon = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return next(new AppError('Cart not found', 404));

    cart.coupon = null;
    cart.couponDiscount = 0;
    await cart.save();

    res.json({ success: true, message: 'Coupon removed', data: cart });
  } catch (error) {
    next(error);
  }
};

// @desc   Merge guest cart with user cart (call on login)
// @route  POST /api/cart/merge
exports.mergeCart = async (req, res, next) => {
  try {
    const { items } = req.body; // items from localStorage

    if (!items || items.length === 0) {
      return res.json({ success: true, message: 'Nothing to merge' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    for (const guestItem of items) {
      const product = await Product.findById(guestItem.productId);
      if (!product || product.status !== 'active') continue;

      const price = product.discountPrice || product.price;
      const existingIndex = cart.items.findIndex(
        (item) => item.product.toString() === guestItem.productId
      );

      if (existingIndex > -1) {
        // Prefer larger quantity
        const mergedQty = Math.max(cart.items[existingIndex].quantity, guestItem.quantity);
        cart.items[existingIndex].quantity = Math.min(mergedQty, product.stock);
      } else {
        cart.items.push({
          product: guestItem.productId,
          quantity: Math.min(guestItem.quantity, product.stock),
          selectedVariants: guestItem.selectedVariants || [],
          price,
        });
      }
    }

    await cart.save();
    await cart.populate({ path: 'items.product', select: 'title price discountPrice images stock brand slug' });

    res.json({ success: true, message: 'Cart merged successfully', data: cart });
  } catch (error) {
    next(error);
  }
};
