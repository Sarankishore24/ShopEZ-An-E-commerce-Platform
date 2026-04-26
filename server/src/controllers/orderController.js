const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const { sendEmail, emailTemplates } = require('../utils/email');
const PDFDocument = require('pdfkit');

let Razorpay;
try {
  Razorpay = require('razorpay');
} catch (e) {}

// @desc   Create Razorpay order
// @route  POST /api/orders/create-payment
exports.createPaymentOrder = async (req, res, next) => {
  try {
    const { amount, currency = 'INR' } = req.body;

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return next(new AppError('Payment gateway not configured', 503));
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(amount * 100), // in paise
      currency,
      receipt: `receipt_${Date.now()}`,
    });

    res.json({ success: true, data: razorpayOrder });
  } catch (error) {
    next(error);
  }
};

// @desc   Place order
// @route  POST /api/orders
exports.placeOrder = async (req, res, next) => {
  try {
    const {
      items,
      shippingAddress,
      billingAddress,
      paymentMethod,
      paymentDetails,
      couponCode,
    } = req.body;

    if (!items || items.length === 0) {
      return next(new AppError('No items in order', 400));
    }

    // Validate products and calculate totals
    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product || product.status !== 'active') {
        return next(new AppError(`Product ${item.productId} not available`, 400));
      }
      if (product.stock < item.quantity) {
        return next(new AppError(`Insufficient stock for ${product.title}`, 400));
      }

      const price = product.discountPrice || product.price;
      const itemTotal = price * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        product: product._id,
        title: product.title,
        image: product.images[0]?.url,
        price,
        quantity: item.quantity,
        selectedVariants: item.selectedVariants || [],
        seller: product.seller,
      });
    }

    // Apply coupon
    let discountAmount = 0;
    let couponId = null;
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase() });
      if (coupon && coupon.isValid) {
        if (coupon.type === 'percentage') {
          discountAmount = (subtotal * coupon.value) / 100;
          if (coupon.maxDiscount) discountAmount = Math.min(discountAmount, coupon.maxDiscount);
        } else {
          discountAmount = coupon.value;
        }
        couponId = coupon._id;
      }
    }

    const shippingCost = subtotal > 500 ? 0 : 49;
    const taxAmount = Math.round(subtotal * 0.18); // 18% GST
    const total = subtotal - discountAmount + shippingCost + taxAmount;

    // Create order
    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      billingAddress: billingAddress || shippingAddress,
      paymentMethod,
      paymentDetails: paymentDetails || {},
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
      subtotal,
      shippingCost,
      taxAmount,
      discountAmount,
      coupon: couponId,
      total,
      estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days
      statusHistory: [{ status: 'pending', note: 'Order placed' }],
    });

    // Decrement stock
    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity, salesCount: item.quantity },
      });
    }

    // Update coupon usage
    if (couponId) {
      await Coupon.findByIdAndUpdate(couponId, {
        $inc: { usedCount: 1 },
        $push: { usedBy: { user: req.user._id } },
      });
    }

    // Clear cart
    await Cart.findOneAndUpdate(
      { user: req.user._id },
      { items: [], coupon: null, couponDiscount: 0 }
    );

    // Create notification
    await Notification.create({
      user: req.user._id,
      title: 'Order Placed Successfully!',
      message: `Your order #${order.orderNumber} has been placed. Total: ₹${total.toFixed(2)}`,
      type: 'order',
      link: `/orders/${order._id}`,
    });

    // Send confirmation email
    try {
      const { subject, html } = emailTemplates.orderConfirmation(req.user.name, order);
      await sendEmail({ to: req.user.email, subject, html });
    } catch (e) {}

    await order.populate('items.product', 'title images');

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Get user's orders
// @route  GET /api/orders/my
exports.getMyOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { user: req.user._id };
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('items.product', 'title images brand')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Order.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        orders,
        pagination: { total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Get order by ID
// @route  GET /api/orders/:id
exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('items.product', 'title images brand')
      .populate('user', 'name email');

    if (!order) return next(new AppError('Order not found', 404));

    // Allow access to order owner, seller of items, or admin
    const isOwner = order.user._id.toString() === req.user._id.toString();
    const isSeller = order.items.some((item) => item.seller?.toString() === req.user._id.toString());
    if (!isOwner && !isSeller && req.user.role !== 'admin') {
      return next(new AppError('Not authorized', 403));
    }

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

// @desc   Cancel order
// @route  PUT /api/orders/:id/cancel
exports.cancelOrder = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) return next(new AppError('Order not found', 404));
    if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return next(new AppError('Not authorized', 403));
    }

    const cancellableStatuses = ['pending', 'confirmed', 'processing'];
    if (!cancellableStatuses.includes(order.status)) {
      return next(new AppError('Order cannot be cancelled at this stage', 400));
    }

    order.status = 'cancelled';
    order.items.forEach((item) => {
      item.status = 'cancelled';
      item.cancellationReason = reason;
    });
    order.statusHistory.push({ status: 'cancelled', note: reason || 'Cancelled by user' });
    await order.save();

    // Restore stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity, salesCount: -item.quantity },
      });
    }

    // Refund coupon usage
    if (order.coupon) {
      await Coupon.findByIdAndUpdate(order.coupon, {
        $inc: { usedCount: -1 },
        $pull: { usedBy: { user: req.user._id } },
      });
    }

    await Notification.create({
      user: req.user._id,
      title: 'Order Cancelled',
      message: `Your order #${order.orderNumber} has been cancelled.`,
      type: 'order',
    });

    res.json({ success: true, message: 'Order cancelled', data: order });
  } catch (error) {
    next(error);
  }
};

// @desc   Return order item
// @route  PUT /api/orders/:id/return
exports.returnOrder = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) return next(new AppError('Order not found', 404));
    if (order.user.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized', 403));
    }
    if (order.status !== 'delivered') {
      return next(new AppError('Only delivered orders can be returned', 400));
    }

    order.status = 'returned';
    order.items.forEach((item) => {
      item.returnStatus = 'requested';
      item.returnReason = reason;
    });
    order.statusHistory.push({ status: 'returned', note: reason });
    await order.save();

    res.json({ success: true, message: 'Return request submitted', data: order });
  } catch (error) {
    next(error);
  }
};

// @desc   Generate invoice PDF
// @route  GET /api/orders/:id/invoice
exports.generateInvoice = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('items.product', 'title')
      .populate('user', 'name email');

    if (!order) return next(new AppError('Order not found', 404));
    if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return next(new AppError('Not authorized', 403));
    }

    const doc = new PDFDocument({ margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${order.orderNumber}.pdf`);
    doc.pipe(res);

    // Header
    doc.fontSize(24).fillColor('#0F172A').text('ShopEZ', 40, 40);
    doc.fontSize(10).fillColor('#64748b').text('The Future of Shopping', 40, 68);
    doc.fontSize(18).fillColor('#0F172A').text('INVOICE', 400, 40);
    doc.fontSize(10).text(`#${order.orderNumber}`, 400, 62);
    doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString()}`, 400, 75);

    doc.moveTo(40, 95).lineTo(570, 95).stroke('#e2e8f0');

    // Customer info
    doc.fontSize(10).fillColor('#0F172A').text('Bill To:', 40, 110);
    doc.text(order.user.name, 40, 125);
    doc.text(order.user.email, 40, 140);
    const addr = order.shippingAddress;
    doc.text(`${addr.addressLine1}, ${addr.city}, ${addr.state} - ${addr.pincode}`, 40, 155);

    // Items table
    let y = 200;
    doc.fontSize(10).fillColor('#64748b');
    doc.text('Item', 40, y).text('Qty', 350, y).text('Price', 430, y).text('Total', 500, y);
    doc.moveTo(40, y + 15).lineTo(570, y + 15).stroke('#e2e8f0');
    y += 25;

    doc.fillColor('#0F172A');
    for (const item of order.items) {
      const title = item.title || item.product?.title || 'Product';
      doc.text(title.substring(0, 45), 40, y);
      doc.text(item.quantity.toString(), 350, y);
      doc.text(`₹${item.price}`, 430, y);
      doc.text(`₹${(item.price * item.quantity).toFixed(2)}`, 500, y);
      y += 20;
    }

    doc.moveTo(40, y + 5).lineTo(570, y + 5).stroke('#e2e8f0');
    y += 20;

    doc.text('Subtotal:', 430, y).text(`₹${order.subtotal.toFixed(2)}`, 510, y);
    doc.text('Shipping:', 430, y + 15).text(`₹${order.shippingCost.toFixed(2)}`, 510, y + 15);
    doc.text('Tax (18% GST):', 430, y + 30).text(`₹${order.taxAmount.toFixed(2)}`, 510, y + 30);
    if (order.discountAmount > 0) {
      doc.text('Discount:', 430, y + 45).text(`-₹${order.discountAmount.toFixed(2)}`, 510, y + 45);
    }
    doc.fontSize(12).fillColor('#F97316');
    doc.text('TOTAL:', 430, y + 60).text(`₹${order.total.toFixed(2)}`, 510, y + 60);

    doc.end();
  } catch (error) {
    next(error);
  }
};
