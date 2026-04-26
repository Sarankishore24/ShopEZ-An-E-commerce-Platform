const express = require('express');
const router = express.Router();
const {
  getSellerAnalytics, getSellerOrders, updateItemStatus, applyAsSeller, getApplicationStatus,
} = require('../controllers/sellerController');
const { getProducts } = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');

// Seller application (any logged-in user can apply)
router.post('/apply', protect, applyAsSeller);
router.get('/application', protect, getApplicationStatus);

// Seller-only routes
router.use(protect, authorize('seller', 'admin'));
router.get('/analytics', getSellerAnalytics);
router.get('/products', getProducts);
router.get('/orders', getSellerOrders);
router.put('/orders/:orderId/items/:itemId/status', updateItemStatus);

module.exports = router;
