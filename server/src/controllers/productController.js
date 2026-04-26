const Product = require('../models/Product');
const Category = require('../models/Category');
const AppError = require('../utils/AppError');
const { cloudinary } = require('../config/cloudinary');

// @desc   Get all products (with filtering, sorting, pagination, search)
// @route  GET /api/products
exports.getProducts = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      category,
      subcategory,
      brand,
      minPrice,
      maxPrice,
      minRating,
      inStock,
      sort = 'newest',
      status,
    } = req.query;

    const query = {};

    // Status filter (public only sees active)
    if (req.user?.role === 'admin') {
      if (status) query.status = status;
    } else if (req.user?.role === 'seller') {
      query.seller = req.user._id;
      if (status) query.status = status;
      else query.status = { $in: ['active', 'inactive', 'pending'] };
    } else {
      query.status = 'active';
    }

    // Search
    if (search) {
      query.$text = { $search: search };
    }

    // Category filter
    if (category) query.category = category;
    if (subcategory) query.subcategory = subcategory;

    // Brand filter
    if (brand) {
      query.brand = { $in: Array.isArray(brand) ? brand : brand.split(',') };
    }

    // Price filter
    if (minPrice || maxPrice) {
      query.$or = [
        {
          discountPrice: {
            ...(minPrice && { $gte: Number(minPrice) }),
            ...(maxPrice && { $lte: Number(maxPrice) }),
          },
        },
        {
          price: {
            ...(minPrice && { $gte: Number(minPrice) }),
            ...(maxPrice && { $lte: Number(maxPrice) }),
          },
          discountPrice: null,
        },
      ];
    }

    // Rating filter
    if (minRating) {
      query['ratings.average'] = { $gte: Number(minRating) };
    }

    // In-stock filter
    if (inStock === 'true') {
      query.stock = { $gt: 0 };
    }

    // Sorting
    let sortObj = {};
    switch (sort) {
      case 'price_asc':
        sortObj = { discountPrice: 1, price: 1 };
        break;
      case 'price_desc':
        sortObj = { discountPrice: -1, price: -1 };
        break;
      case 'best_rated':
        sortObj = { 'ratings.average': -1, 'ratings.count': -1 };
        break;
      case 'popular':
        sortObj = { salesCount: -1 };
        break;
      case 'newest':
      default:
        sortObj = { createdAt: -1 };
        break;
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('category', 'name slug')
        .populate('subcategory', 'name slug')
        .populate('seller', 'name')
        .sort(sortObj)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Product.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        products,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          totalPages: Math.ceil(total / Number(limit)),
          hasNext: skip + Number(limit) < total,
          hasPrev: Number(page) > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Get single product
// @route  GET /api/products/:id
exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .populate('seller', 'name avatar');

    if (!product) {
      return next(new AppError('Product not found', 404));
    }

    // Increment view count
    await Product.findByIdAndUpdate(product._id, { $inc: { viewCount: 1 } });

    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

// @desc   Get product by slug
// @route  GET /api/products/slug/:slug
exports.getProductBySlug = async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug })
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .populate('seller', 'name avatar');

    if (!product) {
      return next(new AppError('Product not found', 404));
    }

    await Product.findByIdAndUpdate(product._id, { $inc: { viewCount: 1 } });
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

// @desc   Create product
// @route  POST /api/products
exports.createProduct = async (req, res, next) => {
  try {
    const productData = { ...req.body, seller: req.user._id };

    // Parse JSON fields if sent as strings (from form-data)
    if (typeof productData.variants === 'string') {
      productData.variants = JSON.parse(productData.variants);
    }
    if (typeof productData.specifications === 'string') {
      productData.specifications = JSON.parse(productData.specifications);
    }
    if (typeof productData.tags === 'string') {
      productData.tags = JSON.parse(productData.tags);
    }

    // Handle uploaded images
    if (req.files && req.files.length > 0) {
      productData.images = req.files.map((file) => ({
        url: file.path,
        publicId: file.filename,
        alt: productData.title,
      }));
    }

    // Admin can directly publish; sellers need approval
    if (req.user.role === 'admin') {
      productData.status = 'active';
    } else {
      productData.status = 'pending';
    }

    const product = await Product.create(productData);
    await product.populate('category', 'name slug');

    res.status(201).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

// @desc   Update product
// @route  PUT /api/products/:id
exports.updateProduct = async (req, res, next) => {
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      return next(new AppError('Product not found', 404));
    }

    // Authorization: only seller who owns it or admin
    if (req.user.role === 'seller' && product.seller.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized to update this product', 403));
    }

    const updateData = { ...req.body };

    // Handle new images
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map((file) => ({
        url: file.path,
        publicId: file.filename,
        alt: updateData.title || product.title,
      }));
      updateData.images = [...(product.images || []), ...newImages];
    }

    product = await Product.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    }).populate('category', 'name slug');

    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

// @desc   Delete product
// @route  DELETE /api/products/:id
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return next(new AppError('Product not found', 404));
    }

    if (req.user.role === 'seller' && product.seller.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized to delete this product', 403));
    }

    // Delete images from Cloudinary
    for (const image of product.images) {
      if (image.publicId) {
        try {
          await cloudinary.uploader.destroy(image.publicId);
        } catch (e) {}
      }
    }

    await product.deleteOne();
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc   Get search suggestions (debounced)
// @route  GET /api/products/suggestions?q=
exports.getSearchSuggestions = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) return res.json({ success: true, data: [] });

    const products = await Product.find({
      status: 'active',
      $or: [
        { title: { $regex: q, $options: 'i' } },
        { brand: { $regex: q, $options: 'i' } },
        { tags: { $regex: q, $options: 'i' } },
      ],
    })
      .select('title brand images slug')
      .limit(8)
      .lean();

    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
};

// @desc   Get featured/flash deal products
// @route  GET /api/products/featured
exports.getFeaturedProducts = async (req, res, next) => {
  try {
    const [featured, flashDeals, topRated, newest] = await Promise.all([
      Product.find({ isFeatured: true, status: 'active' })
        .select('title price discountPrice images ratings brand slug stock')
        .limit(8)
        .lean(),
      Product.find({
        isFlashDeal: true,
        status: 'active',
        flashDealEnds: { $gt: new Date() },
      })
        .select('title price discountPrice images ratings brand slug stock flashDealEnds')
        .limit(8)
        .lean(),
      Product.find({ status: 'active', 'ratings.count': { $gt: 0 } })
        .select('title price discountPrice images ratings brand slug stock')
        .sort({ 'ratings.average': -1 })
        .limit(8)
        .lean(),
      Product.find({ status: 'active' })
        .select('title price discountPrice images ratings brand slug stock')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

    res.json({ success: true, data: { featured, flashDeals, topRated, newest } });
  } catch (error) {
    next(error);
  }
};
