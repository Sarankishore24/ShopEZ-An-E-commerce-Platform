import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingCart, Star, Zap } from 'lucide-react';
import { formatPrice, discountPercent } from '../../utils';
import useAuthStore from '../../store/authStore';
import useCartStore from '../../store/cartStore';
import { cartAPI, wishlistAPI } from '../../api';
import toast from 'react-hot-toast';
import { useState } from 'react';

export default function ProductCard({ product, index = 0 }) {
  const { isAuthenticated } = useAuthStore();
  const { addGuestItem, setCart } = useCartStore();
  const [wishlisted, setWishlisted] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);

  const effectivePrice = product.discountPrice || product.price;
  const discount = product.discountPrice ? discountPercent(product.price, product.discountPrice) : 0;
  const image = product.images?.[0]?.url;

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setAddingToCart(true);
    try {
      if (isAuthenticated) {
        const { data } = await cartAPI.add({ productId: product._id, quantity: 1 });
        setCart(data.data);
      } else {
        addGuestItem(product, 1);
      }
      toast.success('Added to cart!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to add to cart');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.error('Please login to save to wishlist');
      return;
    }
    try {
      await wishlistAPI.toggle(product._id);
      setWishlisted(!wishlisted);
      toast.success(wishlisted ? 'Removed from wishlist' : 'Added to wishlist!');
    } catch {
      toast.error('Failed to update wishlist');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
    >
      <Link to={`/products/${product.slug || product._id}`} className="block group">
        <div className="card-hover overflow-hidden">
          {/* Image area */}
          <div className="relative overflow-hidden bg-slate-50 dark:bg-slate-800 aspect-square">
            <img
              src={image || 'https://placehold.co/400x400/f1f5f9/94a3b8?text=No+Image'}
              alt={product.title}
              className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />

            {/* Badges */}
            <div className="absolute top-2 left-2 flex flex-col gap-1">
              {discount > 0 && (
                <span className="price-discount-badge">{discount}% OFF</span>
              )}
              {product.isFlashDeal && (
                <span className="badge bg-red-500 text-white gap-1">
                  <Zap size={10} />
                  DEAL
                </span>
              )}
              {product.stock === 0 && (
                <span className="badge-gray">Out of Stock</span>
              )}
            </div>

            {/* Wishlist btn */}
            <button
              onClick={handleWishlist}
              className={`absolute top-2 right-2 p-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 shadow-sm opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110 ${wishlisted ? 'text-red-500' : 'text-slate-400'}`}
              aria-label="Wishlist"
            >
              <Heart size={16} fill={wishlisted ? 'currentColor' : 'none'} />
            </button>

            {/* Quick add to cart */}
            <button
              onClick={handleAddToCart}
              disabled={addingToCart || product.stock === 0}
              className="absolute bottom-2 left-2 right-2 btn-primary btn-sm opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0 disabled:opacity-50"
            >
              <ShoppingCart size={14} />
              {addingToCart ? 'Adding…' : 'Add to Cart'}
            </button>
          </div>

          {/* Info */}
          <div className="p-3">
            {product.brand && (
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wide mb-0.5">
                {product.brand}
              </p>
            )}
            <h3 className="text-sm font-semibold text-navy-900 dark:text-white line-clamp-2 leading-snug mb-2 group-hover:text-orange-500 transition-colors">
              {product.title}
            </h3>

            {/* Rating */}
            {product.ratings?.count > 0 && (
              <div className="flex items-center gap-1.5 mb-2">
                <div className="flex items-center gap-0.5 bg-green-500 text-white text-[11px] font-bold px-1.5 py-0.5 rounded">
                  <span>{product.ratings.average.toFixed(1)}</span>
                  <Star size={9} fill="white" />
                </div>
                <span className="text-xs text-slate-400">({product.ratings.count.toLocaleString()})</span>
              </div>
            )}

            {/* Price */}
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="price-discount text-base">{formatPrice(effectivePrice)}</span>
              {product.discountPrice && (
                <span className="price-original">{formatPrice(product.price)}</span>
              )}
            </div>

            {product.isFreeShipping && (
              <p className="text-xs text-green-600 font-medium mt-1">✓ Free Delivery</p>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

// Skeleton loader for product card
export function ProductCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton aspect-square" />
      <div className="p-3 space-y-2">
        <div className="skeleton h-3 w-16 rounded" />
        <div className="skeleton h-4 w-full rounded" />
        <div className="skeleton h-4 w-3/4 rounded" />
        <div className="skeleton h-5 w-24 rounded" />
      </div>
    </div>
  );
}
