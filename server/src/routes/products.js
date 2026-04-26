const express = require('express');
const router = express.Router();
const {
  getProducts, getProduct, getProductBySlug, createProduct,
  updateProduct, deleteProduct, getSearchSuggestions, getFeaturedProducts,
} = require('../controllers/productController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

router.get('/featured', getFeaturedProducts);
router.get('/suggestions', getSearchSuggestions);
router.get('/slug/:slug', optionalAuth, getProductBySlug);
router.get('/', optionalAuth, getProducts);
router.get('/:id', optionalAuth, getProduct);
router.post('/', protect, authorize('seller', 'admin'), upload.array('images', 10), createProduct);
router.put('/:id', protect, authorize('seller', 'admin'), upload.array('images', 10), updateProduct);
router.delete('/:id', protect, authorize('seller', 'admin'), deleteProduct);

module.exports = router;
