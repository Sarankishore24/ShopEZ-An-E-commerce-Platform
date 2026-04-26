const express = require('express');
const router = express.Router();
const {
  getDashboardStats, getAllUsers, toggleBanUser, changeUserRole,
  getAllOrders, updateOrderStatus, approveProduct,
  getSellerApplications, reviewSellerApplication,
  createCategory, updateCategory, deleteCategory,
  getCoupons, createCoupon, updateCoupon, deleteCoupon,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

// Dashboard
router.get('/dashboard/stats', getDashboardStats);

// Users
router.get('/users', getAllUsers);
router.put('/users/:id/ban', toggleBanUser);
router.put('/users/:id/role', changeUserRole);

// Orders
router.get('/orders', getAllOrders);
router.put('/orders/:id/status', updateOrderStatus);

// Products
router.put('/products/:id/approve', approveProduct);

// Seller Applications
router.get('/seller-applications', getSellerApplications);
router.put('/seller-applications/:id', reviewSellerApplication);

// Categories
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Coupons
router.get('/coupons', getCoupons);
router.post('/coupons', createCoupon);
router.put('/coupons/:id', updateCoupon);
router.delete('/coupons/:id', deleteCoupon);

module.exports = router;
