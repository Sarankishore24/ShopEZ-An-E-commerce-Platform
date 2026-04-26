import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ShoppingCart, Heart, Share2, Star, Shield, Truck, RotateCcw, ChevronRight, Minus, Plus, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { productAPI, cartAPI, wishlistAPI, reviewAPI } from '../api';
import useAuthStore from '../store/authStore';
import useCartStore from '../store/cartStore';
import { formatPrice, discountPercent, formatDate, starArray, timeAgo } from '../utils';
import { ProductCardSkeleton } from '../components/product/ProductCard';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { isAuthenticated } = useAuthStore();
  const { addGuestItem, setCart, openCart } = useCartStore();
  const queryClient = useQueryClient();

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariants, setSelectedVariants] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);
  const [reviewSort, setReviewSort] = useState('newest');
  const [activeTab, setActiveTab] = useState('reviews');

  const { data: productData, isLoading } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => productAPI.getBySlug(slug).then((r) => r.data.data),
    enabled: !!slug,
  });
  const product = productData;

  const { data: reviewsData } = useQuery({
    queryKey: ['product-reviews', product?._id, reviewSort],
    queryFn: () => reviewAPI.getForProduct(product._id, { sort: reviewSort, limit: 10 }).then((r) => r.data.data),
    enabled: !!product?._id,
  });

  const { data: relatedData } = useQuery({
    queryKey: ['related-products', product?.category?._id],
    queryFn: () => productAPI.getAll({ category: product.category._id, limit: 6, status: 'active' }).then((r) => r.data.data),
    enabled: !!product?.category?._id,
  });

  const addToCartMutation = useMutation({
    mutationFn: (data) => cartAPI.add(data),
    onSuccess: ({ data }) => {
      setCart(data.data);
      toast.success('Added to cart!');
      openCart();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to add to cart'),
  });

  const handleAddToCart = () => {
    const variants = Object.entries(selectedVariants).map(([name, value]) => ({ name, value }));
    if (isAuthenticated) {
      addToCartMutation.mutate({ productId: product._id, quantity, selectedVariants: variants });
    } else {
      addGuestItem(product, quantity, variants);
      toast.success('Added to cart!');
      openCart();
    }
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) { toast.error('Please login'); return; }
    try {
      await wishlistAPI.toggle(product._id);
      setWishlisted(!wishlisted);
      toast.success(wishlisted ? 'Removed from wishlist' : 'Saved to wishlist!');
    } catch { toast.error('Failed'); }
  };

  if (isLoading) {
    return (
      <div className="container-app py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="skeleton aspect-square rounded-2xl" />
          <div className="space-y-4">
            {[...Array(6)].map((_, i) => <div key={i} className="skeleton h-6 rounded" style={{ width: `${80 - i * 10}%` }} />)}
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container-app py-20 text-center">
        <span className="text-6xl mb-4 block">🔍</span>
        <h2 className="section-title mb-2">Product Not Found</h2>
        <Link to="/products" className="btn-primary btn-sm mt-4">Browse Products</Link>
      </div>
    );
  }

  const effectivePrice = product.discountPrice || product.price;
  const discount = product.discountPrice ? discountPercent(product.price, product.discountPrice) : 0;

  return (
    <div className="min-h-screen">
      {/* Breadcrumb */}
      <div className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
        <div className="container-app py-2.5 flex items-center gap-1 text-xs text-slate-400 flex-wrap">
          <Link to="/" className="hover:text-orange-500">Home</Link>
          <ChevronRight size={12} />
          <Link to="/products" className="hover:text-orange-500">Products</Link>
          {product.category && (
            <>
              <ChevronRight size={12} />
              <Link to={`/products?category=${product.category._id}`} className="hover:text-orange-500">{product.category.name}</Link>
            </>
          )}
          <ChevronRight size={12} />
          <span className="text-slate-600 dark:text-slate-300 font-medium">{product.title.substring(0, 40)}…</span>
        </div>
      </div>

      <div className="container-app py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
          {/* IMAGE GALLERY */}
          <div className="space-y-3">
            {/* Main image */}
            <div className="img-zoom-container relative bg-slate-50 dark:bg-slate-800 rounded-2xl overflow-hidden aspect-square border border-slate-100 dark:border-slate-700">
              <img
                src={product.images?.[selectedImage]?.url || 'https://placehold.co/600x600/f1f5f9/94a3b8?text=No+Image'}
                alt={product.title}
                className="w-full h-full object-contain p-6"
              />
              {product.isFlashDeal && (
                <div className="absolute top-4 left-4">
                  <span className="badge bg-red-500 text-white gap-1 text-xs">
                    <Zap size={10} fill="white" /> FLASH DEAL
                  </span>
                </div>
              )}
              {discount > 0 && (
                <div className="absolute top-4 right-4 bg-green-500 text-white text-sm font-bold px-2.5 py-1 rounded-xl">
                  {discount}% OFF
                </div>
              )}
            </div>

            {/* Thumbnails */}
            {product.images?.length > 1 && (
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    className={`w-16 h-16 rounded-xl border-2 overflow-hidden shrink-0 transition-all ${i === selectedImage ? 'border-orange-500 shadow-sm' : 'border-slate-200 dark:border-slate-700 opacity-60 hover:opacity-100'}`}
                  >
                    <img src={img.url} alt={img.alt} className="w-full h-full object-contain p-1" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* PRODUCT INFO */}
          <div className="space-y-5">
            {/* Brand */}
            {product.brand && (
              <Link to={`/products?brand=${product.brand}`} className="inline-block text-sm font-semibold text-orange-500 hover:underline">
                {product.brand}
              </Link>
            )}

            <h1 className="font-display font-bold text-2xl md:text-3xl text-navy-900 dark:text-white leading-tight">
              {product.title}
            </h1>

            {/* Rating summary */}
            {product.ratings?.count > 0 && (
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-1.5 bg-green-50 dark:bg-green-950/30 px-3 py-1.5 rounded-xl">
                  <div className="flex">
                    {starArray(product.ratings.average).map((s, i) => (
                      <Star key={i} size={14} className={s.filled || s.half ? 'text-amber-400' : 'text-slate-300'} fill={s.filled ? 'currentColor' : 'none'} />
                    ))}
                  </div>
                  <span className="font-bold text-green-700 dark:text-green-400 text-sm">{product.ratings.average.toFixed(1)}</span>
                </div>
                <span className="text-sm text-slate-400">{product.ratings.count.toLocaleString()} reviews</span>
                {product.salesCount > 0 && (
                  <span className="text-sm text-slate-400">{product.salesCount.toLocaleString()}+ sold</span>
                )}
              </div>
            )}

            {/* Price */}
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-bold text-navy-900 dark:text-white">{formatPrice(effectivePrice)}</span>
              {product.discountPrice && (
                <>
                  <span className="text-lg text-slate-400 line-through">{formatPrice(product.price)}</span>
                  <span className="price-discount-badge text-sm">{discount}% OFF</span>
                </>
              )}
            </div>

            {/* Variants */}
            {product.variants?.map((variant) => (
              <div key={variant.name}>
                <p className="text-sm font-semibold text-navy-900 dark:text-white mb-2">
                  {variant.name}:
                  {selectedVariants[variant.name] && (
                    <span className="text-orange-500 font-normal ml-1">{selectedVariants[variant.name]}</span>
                  )}
                </p>
                <div className="flex flex-wrap gap-2">
                  {variant.options.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setSelectedVariants((prev) => ({ ...prev, [variant.name]: opt.value }))}
                      disabled={opt.stock === 0}
                      className={`px-3 py-1.5 rounded-xl border-2 text-sm font-medium transition-all ${selectedVariants[variant.name] === opt.value
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30 text-orange-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 disabled:opacity-40 disabled:cursor-not-allowed'
                      }`}
                    >
                      {opt.value}
                      {opt.additionalPrice > 0 && <span className="text-xs ml-1 text-orange-500">+{formatPrice(opt.additionalPrice)}</span>}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {/* Quantity */}
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold text-navy-900 dark:text-white">Quantity:</span>
              <div className="flex items-center gap-3 bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-2">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="text-slate-600 dark:text-slate-400 hover:text-orange-500">
                  <Minus size={16} />
                </button>
                <span className="w-8 text-center font-bold text-navy-900 dark:text-white">{quantity}</span>
                <button onClick={() => setQuantity(Math.min(product.stock, quantity + 1))} className="text-slate-600 dark:text-slate-400 hover:text-orange-500">
                  <Plus size={16} />
                </button>
              </div>
              <span className={`text-sm font-medium ${product.stock > 0 ? 'text-green-600' : 'text-red-500'}`}>
                {product.stock > 10 ? '✓ In Stock' : product.stock > 0 ? `⚠️ Only ${product.stock} left` : '✗ Out of Stock'}
              </span>
            </div>

            {/* CTA Buttons */}
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={handleAddToCart}
                disabled={product.stock === 0 || addToCartMutation.isLoading}
                className="btn-primary btn-lg flex-1 min-w-40"
              >
                <ShoppingCart size={18} />
                {addToCartMutation.isLoading ? 'Adding…' : 'Add to Cart'}
              </button>
              <Link to="/checkout" className="btn-secondary btn-lg flex-1 min-w-40">
                Buy Now
              </Link>
              <button onClick={handleWishlist} className={`btn btn-ghost border-2 border-slate-200 dark:border-slate-700 p-3 rounded-xl ${wishlisted ? 'text-red-500 border-red-200' : ''}`}>
                <Heart size={20} fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
              <button className="btn btn-ghost border-2 border-slate-200 dark:border-slate-700 p-3 rounded-xl" onClick={() => navigator.share?.({ title: product.title, url: window.location.href })}>
                <Share2 size={20} />
              </button>
            </div>

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              {[
                { icon: Truck, label: product.isFreeShipping ? 'Free Delivery' : 'Fast Delivery', sub: 'in 3-5 days' },
                { icon: RotateCcw, label: 'Easy Returns', sub: product.returnPolicy || '7 days' },
                { icon: Shield, label: 'Secure Payment', sub: 'All methods' },
              ].map(({ icon: Icon, label, sub }) => (
                <div key={label} className="flex flex-col items-center text-center p-3 bg-slate-50 dark:bg-slate-800 rounded-xl gap-1">
                  <Icon size={18} className="text-orange-500" />
                  <p className="text-xs font-semibold text-navy-900 dark:text-white">{label}</p>
                  <p className="text-[11px] text-slate-400">{sub}</p>
                </div>
              ))}
            </div>

            {/* Seller info */}
            {product.seller && (
              <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <span>Sold by:</span>
                <span className="font-medium text-navy-900 dark:text-white">{product.seller.name}</span>
              </div>
            )}
          </div>
        </div>

        {/* TABS: Description, Specs, Reviews */}
        <div className="mt-12">
          <div className="flex gap-0 border-b border-slate-200 dark:border-slate-700 overflow-x-auto no-scrollbar">
            {['description', 'specs', 'reviews'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 text-sm font-semibold whitespace-nowrap transition-all ${activeTab === tab
                  ? 'border-b-2 border-orange-500 text-orange-500'
                  : 'text-slate-500 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'}`}
              >
                {tab === 'description' ? 'Description' : tab === 'specs' ? 'Specifications' : `Reviews (${product.ratings?.count || 0})`}
              </button>
            ))}
          </div>

          <div className="pt-6">
            {activeTab === 'description' && (
              <div className="prose prose-slate dark:prose-invert max-w-none">
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{product.description}</p>
              </div>
            )}

            {activeTab === 'specs' && (
              <div className="max-w-2xl">
                {product.specifications?.length > 0 ? (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {product.specifications.map((spec) => (
                      <div key={spec.key} className="grid grid-cols-2 py-3">
                        <span className="text-sm font-medium text-slate-500">{spec.key}</span>
                        <span className="text-sm text-navy-900 dark:text-white">{spec.value}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-sm">No specifications available.</p>
                )}
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="space-y-6">
                {/* Rating summary */}
                {reviewsData && (
                  <div className="flex flex-col sm:flex-row gap-6 p-5 card">
                    <div className="flex flex-col items-center justify-center text-center w-32 shrink-0">
                      <span className="text-5xl font-bold text-navy-900 dark:text-white">{product.ratings?.average?.toFixed(1) || '0'}</span>
                      <div className="flex mt-1">
                        {starArray(product.ratings?.average || 0).map((s, i) => (
                          <Star key={i} size={16} className={s.filled ? 'text-amber-400' : 'text-slate-300'} fill={s.filled ? 'currentColor' : 'none'} />
                        ))}
                      </div>
                      <span className="text-xs text-slate-400 mt-1">{product.ratings?.count || 0} reviews</span>
                    </div>
                    <div className="flex-1 space-y-2">
                      {[5, 4, 3, 2, 1].map((star) => {
                        const count = reviewsData.ratingDistribution?.[star] || 0;
                        const total = product.ratings?.count || 1;
                        const pct = Math.round((count / total) * 100);
                        return (
                          <div key={star} className="flex items-center gap-2 text-sm">
                            <span className="w-3 text-slate-500">{star}</span>
                            <Star size={12} className="text-amber-400" fill="currentColor" />
                            <div className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                              <div className="bg-amber-400 h-full rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="w-8 text-xs text-slate-400">{pct}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Sort */}
                <div className="flex items-center gap-3">
                  <span className="text-sm text-slate-500">Sort by:</span>
                  {['newest', 'highest', 'lowest', 'helpful'].map((s) => (
                    <button
                      key={s}
                      onClick={() => setReviewSort(s)}
                      className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${reviewSort === s ? 'bg-orange-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'}`}
                    >
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </button>
                  ))}
                </div>

                {/* Reviews list */}
                <div className="space-y-4">
                  {reviewsData?.reviews?.length === 0 ? (
                    <p className="text-slate-400 text-sm text-center py-8">No reviews yet. Be the first to review!</p>
                  ) : (
                    reviewsData?.reviews?.map((review) => (
                      <div key={review._id} className="card p-4">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-full bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center font-bold text-orange-500 text-sm shrink-0">
                            {review.user?.name?.[0] || 'U'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm text-navy-900 dark:text-white">{review.user?.name}</span>
                              {review.isVerifiedPurchase && (
                                <span className="badge-green text-[10px]">✓ Verified Purchase</span>
                              )}
                              <span className="text-xs text-slate-400 ml-auto">{timeAgo(review.createdAt)}</span>
                            </div>
                            <div className="flex mt-1 mb-2">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} size={13} className={i < review.rating ? 'text-amber-400' : 'text-slate-300'} fill={i < review.rating ? 'currentColor' : 'none'} />
                              ))}
                            </div>
                            {review.title && <p className="font-medium text-sm text-navy-900 dark:text-white mb-1">{review.title}</p>}
                            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{review.body}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        {relatedData?.products?.length > 0 && (
          <div className="mt-14">
            <h2 className="section-title mb-5">You May Also Like</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4">
              {relatedData.products
                .filter((p) => p._id !== product._id)
                .slice(0, 5)
                .map((p, i) => (
                  <div key={p._id} className="col-span-1">
                    <ProductCardSkeleton />
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
