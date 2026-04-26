import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Zap, TrendingUp, Star, ArrowRight, Clock } from 'lucide-react';
import { productAPI, categoryAPI } from '../api';
import ProductCard, { ProductCardSkeleton } from '../components/product/ProductCard';
import { formatPrice } from '../utils';

// Hero slides
const heroSlides = [
  {
    id: 1,
    title: 'Next-Gen Tech\nAt Your Fingertips',
    subtitle: 'Shop the latest smartphones, laptops & gadgets',
    cta: 'Shop Electronics',
    href: '/products?category=electronics',
    gradient: 'from-navy-900 via-slate-800 to-slate-700',
    accent: 'text-orange-400',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80',
    badge: '🔥 Up to 40% Off',
  },
  {
    id: 2,
    title: 'Fashion Forward.\nBe Unstoppable.',
    subtitle: 'Discover trending styles from top brands',
    cta: 'Explore Fashion',
    href: '/products?category=fashion',
    gradient: 'from-purple-900 via-purple-800 to-pink-900',
    accent: 'text-pink-400',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=600&q=80',
    badge: '✨ New Arrivals',
  },
  {
    id: 3,
    title: 'Transform Your\nLiving Space',
    subtitle: 'Premium home essentials & decor',
    cta: 'Shop Home',
    href: '/products?category=home-kitchen',
    gradient: 'from-teal-900 via-teal-800 to-emerald-900',
    accent: 'text-teal-400',
    image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600&q=80',
    badge: '🏠 Free Shipping',
  },
];

const categoryIcons = {
  electronics: '💻', fashion: '👗', 'home-kitchen': '🏠', 'sports-fitness': '🏋️',
  books: '📚', beauty: '💄', 'toys-games': '🎮', automotive: '🚗',
};

export default function HomePage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [countdown, setCountdown] = useState({ hours: 3, mins: 45, secs: 22 });

  // Auto-advance hero
  useEffect(() => {
    const timer = setInterval(() => setActiveSlide((p) => (p + 1) % heroSlides.length), 5000);
    return () => clearInterval(timer);
  }, []);

  // Deal countdown timer
  useEffect(() => {
    const t = setInterval(() => {
      setCountdown((prev) => {
        let { hours, mins, secs } = prev;
        secs--;
        if (secs < 0) { secs = 59; mins--; }
        if (mins < 0) { mins = 59; hours--; }
        if (hours < 0) { hours = 23; mins = 59; secs = 59; }
        return { hours, mins, secs };
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const { data: featured, isLoading: featLoading } = useQuery({
    queryKey: ['featured-products'],
    queryFn: () => productAPI.getFeatured().then((r) => r.data.data),
    staleTime: 5 * 60 * 1000,
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoryAPI.getAll().then((r) => r.data.data),
    staleTime: 10 * 60 * 1000,
  });

  const slide = heroSlides[activeSlide];

  return (
    <div className="min-h-screen">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden">
        <motion.div
          key={slide.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
          className={`bg-gradient-to-r ${slide.gradient} min-h-[480px] md:min-h-[560px] flex items-center`}
        >
          <div className="container-app py-12 flex flex-col md:flex-row items-center gap-8">
            {/* Text */}
            <div className="flex-1 text-white">
              <motion.span
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className={`inline-block px-3 py-1 rounded-full text-xs font-bold bg-white/10 backdrop-blur-sm border border-white/20 mb-4 ${slide.accent}`}
              >
                {slide.badge}
              </motion.span>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="font-display text-3xl md:text-5xl font-bold leading-tight text-white whitespace-pre-line mb-4"
              >
                {slide.title}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-white/70 text-lg mb-8"
              >
                {slide.subtitle}
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="flex gap-3 flex-wrap"
              >
                <Link to={slide.href} className="btn bg-orange-500 text-white hover:bg-orange-400 btn-lg gap-2 shadow-glow">
                  {slide.cta} <ArrowRight size={18} />
                </Link>
                <Link to="/products" className="btn border-2 border-white/30 text-white hover:bg-white/10 btn-lg">
                  View All Products
                </Link>
              </motion.div>
            </div>

            {/* Image */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="flex-1 hidden md:block"
            >
              <img
                src={slide.image}
                alt={slide.title}
                className="w-full max-w-md mx-auto object-cover rounded-2xl shadow-2xl"
              />
            </motion.div>
          </div>

          {/* Slide indicators */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2">
            {heroSlides.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveSlide(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === activeSlide ? 'w-8 bg-orange-500' : 'w-2 bg-white/40'}`}
              />
            ))}
          </div>
        </motion.div>
      </section>

      {/* CATEGORY GRID */}
      {categories && categories.length > 0 && (
        <section className="container-app py-10">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="section-title">Shop by Category</h2>
              <p className="section-subtitle">Explore our wide range of categories</p>
            </div>
            <Link to="/categories" className="text-orange-500 text-sm font-medium flex items-center gap-1 hover:gap-2 transition-all">
              View all <ChevronRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-8 gap-3">
            {categories.slice(0, 8).map((cat, i) => (
              <motion.div
                key={cat._id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  to={`/products?category=${cat._id}`}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 hover:border-orange-200 dark:hover:border-orange-800 hover:shadow-md transition-all duration-200 group text-center"
                >
                  <div className="w-12 h-12 flex items-center justify-center text-2xl bg-orange-50 dark:bg-orange-950/30 rounded-xl group-hover:bg-orange-100 transition-colors">
                    {categoryIcons[cat.slug] || cat.icon || '🛍️'}
                  </div>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300 group-hover:text-orange-500 transition-colors leading-tight">
                    {cat.name}
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* FLASH DEALS */}
      {featured?.flashDeals?.length > 0 && (
        <section className="container-app py-10">
          <div className="bg-gradient-to-r from-red-600 to-orange-500 rounded-3xl p-6 md:p-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Zap size={20} className="text-white" fill="white" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Flash Deals</h2>
                  <p className="text-white/80 text-sm">Limited time offers — don't miss out!</p>
                </div>
              </div>

              {/* Countdown */}
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-white/80" />
                <span className="text-white/80 text-sm">Ends in:</span>
                {[countdown.hours, countdown.mins, countdown.secs].map((val, i) => (
                  <div key={i} className="flex items-center gap-1">
                    <div className="bg-white/20 text-white font-mono font-bold text-sm rounded-lg w-10 text-center py-1.5">
                      {String(val).padStart(2, '0')}
                    </div>
                    {i < 2 && <span className="text-white font-bold">:</span>}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {featured.flashDeals.slice(0, 4).map((product, i) => (
                <Link key={product._id} to={`/products/${product.slug}`}>
                  <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 hover:shadow-lg transition-all duration-200 hover:-translate-y-1">
                    <img
                      src={product.images?.[0]?.url || 'https://placehold.co/200x200/f1f5f9/94a3b8?text=P'}
                      alt={product.title}
                      className="w-full aspect-square object-contain mb-2"
                    />
                    <p className="text-xs font-medium text-slate-700 line-clamp-2 leading-snug mb-1">{product.title}</p>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-orange-500 font-bold text-sm">{formatPrice(product.discountPrice || product.price)}</span>
                      {product.discountPrice && (
                        <span className="text-slate-400 line-through text-xs">{formatPrice(product.price)}</span>
                      )}
                    </div>
                    {product.discountPrice && (
                      <span className="price-discount-badge text-xs">
                        {Math.round(((product.price - product.discountPrice) / product.price) * 100)}% OFF
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FEATURED PRODUCTS */}
      <section className="container-app py-10">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="section-title flex items-center gap-2">
              <TrendingUp size={24} className="text-orange-500" />
              Featured Products
            </h2>
            <p className="section-subtitle">Hand-picked best sellers</p>
          </div>
          <Link to="/products?isFeatured=true" className="text-orange-500 text-sm font-medium flex items-center gap-1 hover:gap-2 transition-all">
            See all <ChevronRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          {featLoading
            ? [...Array(8)].map((_, i) => <ProductCardSkeleton key={i} />)
            : featured?.featured?.slice(0, 8).map((p, i) => <ProductCard key={p._id} product={p} index={i} />)
          }
        </div>
      </section>

      {/* PROMO BANNERS */}
      <section className="container-app py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: 'Electronics Sale', sub: 'Up to 40% off', color: 'from-blue-600 to-indigo-700', icon: '💻', href: '/products?category=electronics' },
            { title: 'Fashion Week', sub: 'New arrivals daily', color: 'from-pink-500 to-rose-600', icon: '👗', href: '/products?category=fashion' },
            { title: 'Home Makeover', sub: 'Free shipping on ₹999+', color: 'from-teal-500 to-emerald-600', icon: '🏠', href: '/products?category=home-kitchen' },
          ].map((banner) => (
            <Link
              key={banner.title}
              to={banner.href}
              className={`bg-gradient-to-r ${banner.color} rounded-2xl p-6 flex items-center justify-between text-white hover:shadow-lg hover:-translate-y-1 transition-all duration-300`}
            >
              <div>
                <p className="font-bold text-lg">{banner.title}</p>
                <p className="text-white/80 text-sm mt-0.5">{banner.sub}</p>
                <span className="inline-flex items-center gap-1 text-xs font-medium mt-2 text-white/90">
                  Shop Now <ArrowRight size={12} />
                </span>
              </div>
              <span className="text-5xl">{banner.icon}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* TOP RATED */}
      {featured?.topRated?.length > 0 && (
        <section className="container-app py-10">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="section-title flex items-center gap-2">
                <Star size={22} className="text-amber-400" fill="currentColor" />
                Top Rated
              </h2>
              <p className="section-subtitle">Loved by thousands of shoppers</p>
            </div>
            <Link to="/products?sort=best_rated" className="text-orange-500 text-sm font-medium flex items-center gap-1 hover:gap-2 transition-all">
              See all <ChevronRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
            {featured.topRated.slice(0, 8).map((p, i) => <ProductCard key={p._id} product={p} index={i} />)}
          </div>
        </section>
      )}

      {/* BRANDS STRIP */}
      <section className="container-app py-8 mb-4">
        <p className="text-center text-sm text-slate-400 mb-6 font-medium uppercase tracking-widest">Trusted Brands</p>
        <div className="flex flex-wrap items-center justify-center gap-6 md:gap-10">
          {['Apple', 'Samsung', 'Nike', 'Sony', "Levi's", 'Instant Pot', 'Boldfit', 'Penguin'].map((brand) => (
            <Link
              key={brand}
              to={`/products?brand=${brand}`}
              className="text-slate-400 hover:text-orange-500 font-display font-bold text-lg transition-colors"
            >
              {brand}
            </Link>
          ))}
        </div>
      </section>

      {/* WHY SHOPEZ */}
      <section className="bg-white dark:bg-navy-900 py-12 border-t border-slate-100 dark:border-slate-800">
        <div className="container-app">
          <h2 className="section-title text-center mb-8">Why Shop with ShopEZ?</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: '🚚', title: 'Fast Delivery', desc: 'Free shipping above ₹499' },
              { icon: '🔒', title: 'Secure Payments', desc: 'Multiple payment options' },
              { icon: '↩️', title: 'Easy Returns', desc: '7-day hassle-free returns' },
              { icon: '⭐', title: 'Best Quality', desc: 'Verified sellers only' },
            ].map((item) => (
              <div key={item.title} className="flex flex-col items-center text-center p-4">
                <span className="text-4xl mb-3">{item.icon}</span>
                <h3 className="font-semibold text-navy-900 dark:text-white mb-1">{item.title}</h3>
                <p className="text-sm text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
