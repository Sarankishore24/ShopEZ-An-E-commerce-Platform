require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');

const categories = [
  { name: 'Electronics', slug: 'electronics', icon: '💻', description: 'Gadgets, phones, laptops and more' },
  { name: 'Fashion', slug: 'fashion', icon: '👗', description: 'Clothing, footwear, accessories' },
  { name: 'Home & Kitchen', slug: 'home-kitchen', icon: '🏠', description: 'Furniture, appliances, decor' },
  { name: 'Sports & Fitness', slug: 'sports-fitness', icon: '🏋️', description: 'Equipment, apparel, nutrition' },
  { name: 'Books', slug: 'books', icon: '📚', description: 'Fiction, non-fiction, educational' },
  { name: 'Beauty & Personal Care', slug: 'beauty', icon: '💄', description: 'Skincare, makeup, haircare' },
  { name: 'Toys & Games', slug: 'toys-games', icon: '🎮', description: 'Kids toys, board games, puzzles' },
  { name: 'Automotive', slug: 'automotive', icon: '🚗', description: 'Car accessories, tools, parts' },
];

const subcategories = [
  { name: 'Smartphones', slug: 'smartphones', parentSlug: 'electronics' },
  { name: 'Laptops', slug: 'laptops', parentSlug: 'electronics' },
  { name: 'Headphones', slug: 'headphones', parentSlug: 'electronics' },
  { name: 'Tablets', slug: 'tablets', parentSlug: 'electronics' },
  { name: "Men's Clothing", slug: 'mens-clothing', parentSlug: 'fashion' },
  { name: "Women's Clothing", slug: 'womens-clothing', parentSlug: 'fashion' },
  { name: 'Footwear', slug: 'footwear', parentSlug: 'fashion' },
  { name: 'Cookware', slug: 'cookware', parentSlug: 'home-kitchen' },
  { name: 'Fitness Equipment', slug: 'fitness-equipment', parentSlug: 'sports-fitness' },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Coupon.deleteMany({}),
    ]);
    console.log('🗑️  Cleared existing data');

    // Create admin user
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@shopez.com',
      password: 'Admin@123',
      role: 'admin',
      isEmailVerified: true,
    });

    // Create seller user
    const seller = await User.create({
      name: 'TechStore India',
      email: 'seller@shopez.com',
      password: 'Seller@123',
      role: 'seller',
      isEmailVerified: true,
    });

    // Create customer users
    await User.create([
      {
        name: 'Rahul Sharma',
        email: 'customer1@shopez.com',
        password: 'Customer@123',
        role: 'customer',
        isEmailVerified: true,
      },
      {
        name: 'Priya Patel',
        email: 'customer2@shopez.com',
        password: 'Customer@123',
        role: 'customer',
        isEmailVerified: true,
      },
    ]);
    console.log('👤 Created users (admin, seller, 2 customers)');

    // Create categories
    const createdCategories = {};
    for (const cat of categories) {
      const c = await Category.create({ ...cat, isActive: true });
      createdCategories[cat.slug] = c;
    }

    // Create subcategories
    const createdSubcategories = {};
    for (const sub of subcategories) {
      const parent = createdCategories[sub.parentSlug];
      if (parent) {
        const s = await Category.create({ ...sub, parent: parent._id, isActive: true });
        createdSubcategories[sub.slug] = s;
      }
    }
    console.log('📂 Created categories and subcategories');

    // Product images (placeholder Unsplash images)
    const sampleProducts = [
      {
        title: 'iPhone 15 Pro Max 256GB - Natural Titanium',
        description: 'The ultimate iPhone with A17 Pro chip, 48MP camera system, titanium design, and Action button. Experience the most powerful iPhone ever made.',
        shortDescription: 'A17 Pro chip, 48MP camera, titanium design',
        price: 159900,
        discountPrice: 149900,
        category: createdCategories['electronics']._id,
        subcategory: createdSubcategories['smartphones']._id,
        brand: 'Apple',
        stock: 50,
        images: [
          { url: 'https://images.unsplash.com/photo-1696446702183-cbd33c83d69c?w=800', publicId: 'iphone15', alt: 'iPhone 15 Pro Max' },
        ],
        seller: seller._id,
        status: 'active',
        isFeatured: true,
        isFlashDeal: true,
        flashDealEnds: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        ratings: { average: 4.8, count: 2847 },
        salesCount: 1247,
        specifications: [
          { key: 'Processor', value: 'A17 Pro Bionic' },
          { key: 'RAM', value: '8 GB' },
          { key: 'Storage', value: '256 GB' },
          { key: 'Display', value: '6.7" Super Retina XDR' },
          { key: 'Battery', value: '4422 mAh' },
        ],
        variants: [
          {
            name: 'Storage',
            options: [
              { value: '256 GB', additionalPrice: 0, stock: 50 },
              { value: '512 GB', additionalPrice: 10000, stock: 30 },
              { value: '1 TB', additionalPrice: 20000, stock: 20 },
            ],
          },
          {
            name: 'Color',
            options: [
              { value: 'Natural Titanium', additionalPrice: 0, stock: 50 },
              { value: 'Black Titanium', additionalPrice: 0, stock: 40 },
              { value: 'White Titanium', additionalPrice: 0, stock: 30 },
            ],
          },
        ],
        tags: ['iphone', 'smartphone', 'apple', '5g', 'flagship'],
        warranty: '1 Year Apple Warranty',
        returnPolicy: '7 days return policy',
        isFreeShipping: true,
      },
      {
        title: 'Samsung Galaxy S24 Ultra 512GB - Titanium Gray',
        description: 'Galaxy AI meets the most powerful Galaxy smartphone. S24 Ultra with 200MP camera, built-in S Pen, and Snapdragon 8 Gen 3.',
        shortDescription: '200MP camera, S Pen, Snapdragon 8 Gen 3',
        price: 134999,
        discountPrice: 119999,
        category: createdCategories['electronics']._id,
        subcategory: createdSubcategories['smartphones']._id,
        brand: 'Samsung',
        stock: 35,
        images: [
          { url: 'https://images.unsplash.com/photo-1706040816805-c1a5da9a4af0?w=800', publicId: 'samsung_s24', alt: 'Samsung S24 Ultra' },
        ],
        seller: seller._id,
        status: 'active',
        isFeatured: true,
        ratings: { average: 4.7, count: 1923 },
        salesCount: 892,
        specifications: [
          { key: 'Processor', value: 'Snapdragon 8 Gen 3' },
          { key: 'RAM', value: '12 GB' },
          { key: 'Camera', value: '200 MP + 50 MP + 12 MP + 10 MP' },
        ],
        tags: ['samsung', 'smartphone', 'android', 's-pen', 'flagship'],
        warranty: '1 Year Samsung Warranty',
        returnPolicy: '7 days return policy',
        isFreeShipping: true,
      },
      {
        title: 'MacBook Air 15" M3 Chip 8GB RAM 256GB SSD',
        description: 'The world\'s best consumer laptop just got better. MacBook Air with M3 chip delivers up to 18 hours of battery life.',
        shortDescription: 'M3 chip, 18hr battery, 15" Liquid Retina display',
        price: 134900,
        discountPrice: 124900,
        category: createdCategories['electronics']._id,
        subcategory: createdSubcategories['laptops']._id,
        brand: 'Apple',
        stock: 25,
        images: [
          { url: 'https://images.unsplash.com/photo-1611186871525-5b2376f0e0c7?w=800', publicId: 'macbook_m3', alt: 'MacBook Air M3' },
        ],
        seller: seller._id,
        status: 'active',
        isFeatured: true,
        ratings: { average: 4.9, count: 1456 },
        salesCount: 678,
        specifications: [
          { key: 'Processor', value: 'Apple M3' },
          { key: 'RAM', value: '8 GB Unified Memory' },
          { key: 'Storage', value: '256 GB SSD' },
          { key: 'Display', value: '15.3" Liquid Retina' },
          { key: 'Battery', value: 'Up to 18 hours' },
        ],
        tags: ['macbook', 'laptop', 'apple', 'm3', 'macos'],
        warranty: '1 Year Apple Warranty',
        isFreeShipping: true,
      },
      {
        title: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
        description: 'Industry-leading noise cancellation with Auto NC Optimizer. 30-hour battery life with quick charging. Crystal-clear hands-free calling.',
        shortDescription: 'Best-in-class noise cancellation, 30hr battery',
        price: 29990,
        discountPrice: 24990,
        category: createdCategories['electronics']._id,
        subcategory: createdSubcategories['headphones']._id,
        brand: 'Sony',
        stock: 80,
        images: [
          { url: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=800', publicId: 'sony_xm5', alt: 'Sony WH-1000XM5' },
        ],
        seller: seller._id,
        status: 'active',
        isFeatured: true,
        isFlashDeal: true,
        flashDealEnds: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        ratings: { average: 4.6, count: 3421 },
        salesCount: 2134,
        specifications: [
          { key: 'Driver Size', value: '30 mm' },
          { key: 'Frequency Response', value: '4 Hz - 40,000 Hz' },
          { key: 'Battery Life', value: '30 hours' },
          { key: 'Charging Time', value: '3.5 hours' },
          { key: 'Connectivity', value: 'Bluetooth 5.2' },
        ],
        variants: [
          {
            name: 'Color',
            options: [
              { value: 'Black', additionalPrice: 0, stock: 40 },
              { value: 'Silver', additionalPrice: 0, stock: 40 },
            ],
          },
        ],
        tags: ['headphones', 'sony', 'wireless', 'noise-cancelling', 'audiophile'],
        isFreeShipping: true,
      },
      {
        title: 'Levi\'s 501 Original Straight Fit Jeans',
        description: 'The original blue jean. Levi\'s 501 jeans in a classic straight leg silhouette. Made with authentic denim for long-lasting comfort.',
        shortDescription: 'Classic straight fit, 100% cotton denim',
        price: 3999,
        discountPrice: 2999,
        category: createdCategories['fashion']._id,
        subcategory: createdSubcategories['mens-clothing']._id,
        brand: "Levi's",
        stock: 200,
        images: [
          { url: 'https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?w=800', publicId: 'levis_501', alt: "Levi's 501 Jeans" },
        ],
        seller: seller._id,
        status: 'active',
        ratings: { average: 4.4, count: 5678 },
        salesCount: 3210,
        variants: [
          {
            name: 'Size',
            options: [
              { value: '30x30', additionalPrice: 0, stock: 40 },
              { value: '32x30', additionalPrice: 0, stock: 50 },
              { value: '34x30', additionalPrice: 0, stock: 40 },
              { value: '36x30', additionalPrice: 0, stock: 30 },
              { value: '38x30', additionalPrice: 0, stock: 20 },
            ],
          },
          {
            name: 'Color',
            options: [
              { value: 'Medium Stonewash', additionalPrice: 0, stock: 100 },
              { value: 'Dark Navy', additionalPrice: 0, stock: 60 },
              { value: 'Light Blue', additionalPrice: 0, stock: 40 },
            ],
          },
        ],
        tags: ['jeans', 'levis', 'denim', 'fashion', 'mens'],
        returnPolicy: '30 days return policy',
      },
      {
        title: 'Nike Air Max 270 Running Shoes',
        description: 'Inspired by two icons of big Air, the Nike Air Max 270 delivers a cushioned, stylish ride. The visible Air unit provides exceptional comfort.',
        shortDescription: 'Max Air 270 unit, Flyknit upper, all-day comfort',
        price: 12995,
        discountPrice: 9995,
        category: createdCategories['fashion']._id,
        subcategory: createdSubcategories['footwear']._id,
        brand: 'Nike',
        stock: 150,
        images: [
          { url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800', publicId: 'nike_am270', alt: 'Nike Air Max 270' },
        ],
        seller: seller._id,
        status: 'active',
        isFeatured: true,
        ratings: { average: 4.5, count: 4231 },
        salesCount: 2876,
        variants: [
          {
            name: 'Size (UK)',
            options: [
              { value: '7', additionalPrice: 0, stock: 20 },
              { value: '8', additionalPrice: 0, stock: 30 },
              { value: '9', additionalPrice: 0, stock: 40 },
              { value: '10', additionalPrice: 0, stock: 30 },
              { value: '11', additionalPrice: 0, stock: 20 },
            ],
          },
          {
            name: 'Color',
            options: [
              { value: 'Black/White', additionalPrice: 0, stock: 80 },
              { value: 'White/Blue', additionalPrice: 0, stock: 70 },
            ],
          },
        ],
        tags: ['nike', 'shoes', 'running', 'sports', 'airmax'],
        returnPolicy: '30 days return policy',
      },
      {
        title: 'Instant Pot Duo 7-in-1 Electric Pressure Cooker 6L',
        description: 'Replace 7 kitchen appliances: pressure cooker, slow cooker, rice cooker, steamer, sauté, yogurt maker & warmer. Cook up to 70% faster.',
        shortDescription: '7-in-1 multi-cooker, 6L capacity, 14 one-touch programs',
        price: 9999,
        discountPrice: 6999,
        category: createdCategories['home-kitchen']._id,
        subcategory: createdSubcategories['cookware']._id,
        brand: 'Instant Pot',
        stock: 60,
        images: [
          { url: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800', publicId: 'instant_pot', alt: 'Instant Pot' },
        ],
        seller: seller._id,
        status: 'active',
        ratings: { average: 4.7, count: 8934 },
        salesCount: 5421,
        specifications: [
          { key: 'Capacity', value: '6 Liters' },
          { key: 'Functions', value: '7-in-1' },
          { key: 'Programs', value: '14 Smart Programs' },
          { key: 'Power', value: '1000 Watts' },
        ],
        tags: ['instantpot', 'pressure-cooker', 'kitchen', 'cooking', 'appliance'],
        warranty: '1 Year Manufacturer Warranty',
        isFreeShipping: true,
      },
      {
        title: 'Yoga Mat Premium Non-Slip Exercise Mat 6mm',
        description: 'Premium TPE yoga mat with alignment lines, non-slip surface, extra thick cushioning for joints. Perfect for yoga, pilates, and home workouts.',
        shortDescription: '6mm thick, non-slip, eco-friendly TPE material',
        price: 1999,
        discountPrice: 1299,
        category: createdCategories['sports-fitness']._id,
        subcategory: createdSubcategories['fitness-equipment']._id,
        brand: 'Boldfit',
        stock: 300,
        images: [
          { url: 'https://images.unsplash.com/photo-1599447421416-3414500d18a5?w=800', publicId: 'yoga_mat', alt: 'Yoga Mat' },
        ],
        seller: seller._id,
        status: 'active',
        ratings: { average: 4.3, count: 12456 },
        salesCount: 8923,
        variants: [
          {
            name: 'Color',
            options: [
              { value: 'Purple', additionalPrice: 0, stock: 100 },
              { value: 'Blue', additionalPrice: 0, stock: 100 },
              { value: 'Black', additionalPrice: 0, stock: 100 },
            ],
          },
        ],
        tags: ['yoga', 'fitness', 'exercise', 'workout', 'mat'],
        returnPolicy: '15 days return policy',
      },
      {
        title: 'Atomic Habits by James Clear - Paperback',
        description: 'The #1 New York Times bestseller. Tiny changes, remarkable results. An easy and proven way to build good habits and break bad ones.',
        shortDescription: 'Bestseller on habits, behavior change, and self-improvement',
        price: 499,
        discountPrice: 299,
        category: createdCategories['books']._id,
        brand: 'Penguin',
        stock: 500,
        images: [
          { url: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800', publicId: 'atomic_habits', alt: 'Atomic Habits Book' },
        ],
        seller: seller._id,
        status: 'active',
        ratings: { average: 4.8, count: 28934 },
        salesCount: 15678,
        specifications: [
          { key: 'Author', value: 'James Clear' },
          { key: 'Pages', value: '320' },
          { key: 'Publisher', value: 'Penguin Random House' },
          { key: 'Language', value: 'English' },
          { key: 'ISBN', value: '978-0735211292' },
        ],
        tags: ['book', 'habits', 'self-help', 'productivity', 'bestseller'],
        isFreeShipping: true,
      },
      {
        title: 'The Psychology of Money by Morgan Housel',
        description: 'Timeless lessons on wealth, greed, and happiness. Doing well with money isn\'t necessarily about what you know. It\'s about how you behave.',
        shortDescription: 'Timeless lessons on wealth and financial behavior',
        price: 399,
        discountPrice: 249,
        category: createdCategories['books']._id,
        brand: 'Jaico Publishing',
        stock: 400,
        images: [
          { url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=800', publicId: 'psych_money', alt: 'The Psychology of Money' },
        ],
        seller: seller._id,
        status: 'active',
        isFeatured: true,
        ratings: { average: 4.7, count: 19234 },
        salesCount: 11234,
        tags: ['book', 'finance', 'money', 'investing', 'bestseller'],
        isFreeShipping: true,
      },
    ];

    for (const productData of sampleProducts) {
      const product = new Product(productData);
      // Manually set slug to avoid duplication issues
      product.slug = productData.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').substring(0, 80) + '-' + Date.now() + Math.random().toString(36).slice(2, 5);
      await product.save();
    }
    console.log(`📦 Created ${sampleProducts.length} sample products`);

    // Create coupons
    await Coupon.create([
      {
        code: 'WELCOME10',
        description: '10% off on first order',
        type: 'percentage',
        value: 10,
        maxDiscount: 500,
        minOrderAmount: 999,
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        isActive: true,
        userUsageLimit: 1,
      },
      {
        code: 'FLAT200',
        description: '₹200 off on orders above ₹1999',
        type: 'flat',
        value: 200,
        minOrderAmount: 1999,
        endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        isActive: true,
      },
      {
        code: 'TECH15',
        description: '15% off on electronics',
        type: 'percentage',
        value: 15,
        maxDiscount: 2000,
        minOrderAmount: 5000,
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        isActive: true,
      },
    ]);
    console.log('🎟️  Created sample coupons');

    console.log('\n🎉 Database seeded successfully!\n');
    console.log('📋 Login Credentials:');
    console.log('   Admin:    admin@shopez.com   / Admin@123');
    console.log('   Seller:   seller@shopez.com  / Seller@123');
    console.log('   Customer: customer1@shopez.com / Customer@123');
    console.log('\n🎟️  Coupon Codes: WELCOME10, FLAT200, TECH15\n');
    return true;
  } catch (error) {
    console.error('❌ Seed error:', error);
    return false;
  }
};

module.exports = seedDatabase;

if (require.main === module) {
  seedDatabase().then((success) => {
    if (success) process.exit(0);
    else process.exit(1);
  });
}
