const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const AppError = require('../utils/AppError');

// @desc Get all categories (with subcategories)
router.get('/', async (req, res, next) => {
  try {
    const categories = await Category.find({ parent: null, isActive: true })
      .populate({ path: 'subcategories', match: { isActive: true }, select: 'name slug image icon' })
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
});

// @desc Get single category by slug
router.get('/:slug', async (req, res, next) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug })
      .populate({ path: 'subcategories', match: { isActive: true }, select: 'name slug image icon' });

    if (!category) return next(new AppError('Category not found', 404));
    res.json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
